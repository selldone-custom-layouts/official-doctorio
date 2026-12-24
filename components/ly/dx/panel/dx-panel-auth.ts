/*
 * Doctorio – the specialist panel's sign-in (1.2.0).
 *
 * A specialist is a marketplace vendor. Selldone's Vendor API (https://vapi.selldone.com, scopes vendor-read and
 * vendor-write) takes the vendor's own Selldone account, not the storefront's customer session, so the panel signs
 * in on its own: OAuth 2 Authorization Code with PKCE against Selldone (a public client bound to the shop, no
 * secret; made with Selldone's dashboard-client tool, exact redirect addresses only). The storefront's customer
 * token (window.axios' Authorization header, the "access_token" cookie) is never read or changed here: a doctor can
 * be signed in to the panel and be a guest in the shop.
 *
 * The token is kept in this browser's localStorage under one key and is never logged. Signing out removes it.
 */
import { DX_PANEL } from "./dx-panel.config";

const AUTHORIZE = "https://selldone.com/oauth/authorize";
const TOKEN = "https://selldone.com/oauth/token";
const KEY = "dx-panel-auth";
const FLOW = "dx-panel-flow";

export type PanelSession = { access_token: string; refresh_token?: string | null; expires_at: number };

/** The redirect address registered for this origin (exact: Selldone compares it as written). */
export function redirectUri(): string {
  return window.location.origin + "/panel/callback";
}

export function hasClient(): boolean {
  return !!DX_PANEL.clientId;
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function random(n: number): string {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return b64url(a);
}

async function challengeOf(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(hash));
}

export function readSession(): PanelSession | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    return s && typeof s.access_token === "string" ? s : null;
  } catch (e) {
    return null;
  }
}

function writeSession(s: PanelSession | null) {
  try {
    if (s) window.localStorage.setItem(KEY, JSON.stringify(s));
    else window.localStorage.removeItem(KEY);
  } catch (e) {
    /* private mode: the session lives for this page only */
  }
  memory = s;
}

let memory: PanelSession | null = null;

export function session(): PanelSession | null {
  return memory || (memory = readSession());
}

export function signOut() {
  writeSession(null);
}

/** Leaves for Selldone's sign-in page; comes back to /panel/callback with a code. */
export async function startSignIn(back: string = "/panel") {
  const verifier = random(48);
  const state = random(16);
  try {
    window.sessionStorage.setItem(FLOW, JSON.stringify({ verifier, state, back }));
  } catch (e) {
    throw new Error("storage");
  }
  const q = new URLSearchParams({
    response_type: "code",
    client_id: DX_PANEL.clientId,
    redirect_uri: redirectUri(),
    scope: DX_PANEL.scopes.join(" "),
    state,
    code_challenge: await challengeOf(verifier),
    code_challenge_method: "S256",
  });
  window.location.assign(AUTHORIZE + "?" + q.toString());
}

async function tokenCall(form: Record<string, string>): Promise<PanelSession> {
  const res = await fetch(TOKEN, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(form).toString(),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(data.error_description || data.message || data.error || "sign-in");
  const s: PanelSession = {
    access_token: data.access_token,
    refresh_token: data.refresh_token || null,
    expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };
  writeSession(s);
  return s;
}

/** On /panel/callback: trades the code for a token. Answers the page to go back to. */
export async function finishSignIn(query: Record<string, any>): Promise<string> {
  let flow: any = null;
  try {
    flow = JSON.parse(window.sessionStorage.getItem(FLOW) || "null");
    window.sessionStorage.removeItem(FLOW);
  } catch (e) {
    flow = null;
  }
  if (query.error) throw new Error(String(query.error_description || query.error));
  if (!flow || !query.code || query.state !== flow.state) throw new Error("state");
  await tokenCall({
    grant_type: "authorization_code",
    client_id: DX_PANEL.clientId,
    redirect_uri: redirectUri(),
    code_verifier: flow.verifier,
    code: String(query.code),
  });
  return typeof flow.back === "string" && flow.back.startsWith("/panel") ? flow.back : "/panel";
}

let refreshing: Promise<PanelSession | null> | null = null;

/** A token that is still good, renewed with the refresh token when it is about to run out; null when signed out. */
export async function freshToken(): Promise<string | null> {
  const s = session();
  if (!s) return null;
  if (s.expires_at - Date.now() > 60 * 1000) return s.access_token;
  if (!s.refresh_token) return s.expires_at > Date.now() ? s.access_token : null;
  if (!refreshing) {
    refreshing = tokenCall({ grant_type: "refresh_token", client_id: DX_PANEL.clientId, refresh_token: s.refresh_token })
      .catch(() => {
        writeSession(null);
        return null;
      })
      .finally(() => {
        refreshing = null;
      });
  }
  const next = await refreshing;
  return next ? next.access_token : null;
}
