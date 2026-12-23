/*
 * The pending payments (owner, 4 Dec 2026, Webino: "Model A" in place of Selldone's orange circle).
 *
 * Source: Selldone's own gateway queue in the store (getPendingTransactions, filled by the shop's info and by a
 * buy response's que). Each item: code (the gateway), issued_at / expire_at (UTC, as the payment dialog reads them),
 * transaction_id, order_id, order_type. The gateway is the shop's own (name, icon, livemode when it says so).
 * Resume = Selldone's TryToPayOrder (the same as the orange circle's click); "Choose another way" = the same with
 * force_reset_payment. Nothing is invented: an amount or an order code is shown only when the queue item has it.
 *
 * One clock for every pill and band (a second each), sessionStorage for what a visitor collapsed or dismissed.
 */
import { reactive } from "vue";
import { DateConverter } from "@selldone/core-js/helper/date/DateConverter";
import { t } from "../../kalio/i18n/kalio-i18n";

export const clock = reactive({ now: Date.now() });
let timer: any = null;
let users = 0;
/* Every second only while some payment has less than an hour left; otherwise every 30 s (owner, 4 Dec 2026). */
const fastFor = new Set<any>();
export function setFast(owner: any, on: boolean): void {
  if (on) fastFor.add(owner);
  else fastFor.delete(owner);
}
function tick() {
  const now = Date.now();
  if (fastFor.size || now - clock.now >= 30000) clock.now = now;
}

/** Start the shared clock (every user stops it again when it goes). */
export function useClock(): () => void {
  users++;
  if (!timer) timer = setInterval(tick, 1000);
  return () => {
    users = Math.max(0, users - 1);
    if (!users && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export interface PayItem {
  id: number;
  code: string;
  gateway: any;
  orderId: number;
  orderType: string;
  issued: number;
  expire: number;
  /** seconds left (0 when over) */
  left: number;
  /** share of the time left, 0..1 */
  ratio: number;
  amount: number | null;
  currency: string | null;
  orderCode: string | null;
  status: string | null;
  test: boolean;
}

function time(v: any): number {
  if (!v) return 0;
  try {
    return DateConverter.convertToLocalTime(v).getTime();
  } catch {
    return new Date(v).getTime();
  }
}

/** The queue as pills and bands read it (every item, expired ones included; the caller decides). */
export function payItems(store: any, shop: any, now: number): PayItem[] {
  const list: any[] = store?.getters?.getPendingTransactions || [];
  const gateways: any[] = shop?.gateways || [];
  const out: PayItem[] = [];
  for (const q of list) {
    if (!q || !q.transaction_id) continue;
    const gateway = gateways.find((g) => g && g.code === q.code);
    if (!gateway) continue;
    const issued = time(q.issued_at);
    const expire = time(q.expire_at);
    if (!expire) continue;
    const total = Math.max(1, expire - (issued || expire - 3600e3));
    const left = Math.max(0, Math.round((expire - now) / 1000));
    const tx = q.transaction || null;
    const order = q.order || null;
    const amount = tx && Number.isFinite(Number(tx.amount)) ? Number(tx.amount) : null;
    const live = tx && typeof tx.livemode === "boolean" ? tx.livemode : typeof gateway.livemode === "boolean" ? gateway.livemode : true;
    out.push({
      id: q.transaction_id,
      code: q.code,
      gateway,
      orderId: q.order_id,
      orderType: q.order_type || "",
      issued,
      expire,
      left,
      ratio: Math.max(0, Math.min(1, (expire - now) / total)),
      amount,
      currency: (tx && tx.currency) || null,
      orderCode: (order && (order.code || order.order_code)) || null,
      status: (tx && tx.status) || null,
      test: live === false,
    });
  }
  return out.sort((a, b) => a.expire - b.expire);
}

/** "23:14" (or "1:02:03" past an hour). */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const two = (n: number) => String(n).padStart(2, "0");
  return h ? `${h}:${two(m)}:${two(r)}` : `${two(m)}:${two(r)}`;
}

/** The time left, by size: "1 d 16 h" (a day or more), "16 h 26 m" (an hour or more), "23:14" (under an hour). */
export function leftText(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  if (s >= 86400) return t("at.pp.dh", "{d} d {h} h", { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600) });
  if (s >= 3600) return t("at.pp.hm", "{h} h {m} m", { h: Math.floor(s / 3600), m: Math.floor((s % 3600) / 60) });
  return mmss(s);
}

/** The same in words, for screen readers: "1 day 16 hours", "16 hours 26 minutes", "23 minutes". */
export function leftWords(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const w = (n: number, one: string, other: string, key: string) => t(key, { one: "{n} " + one, other: "{n} " + other }, { n });
  if (d) return [w(d, "day", "days", "at.pp.wd"), h ? w(h, "hour", "hours", "at.pp.wh") : ""].filter(Boolean).join(" ");
  if (h) return [w(h, "hour", "hours", "at.pp.wh"), m ? w(m, "minute", "minutes", "at.pp.wm") : ""].filter(Boolean).join(" ");
  if (m) return w(m, "minute", "minutes", "at.pp.wm");
  return w(s % 60, "second", "seconds", "at.pp.ws");
}

/** The last two minutes. */
export const WARN_SECONDS = 120;

/* What a visitor collapsed or dismissed, per transaction, for this tab. */
const KEY = "ly-pp-";
export function remember(kind: "min" | "gone", id: number, on: boolean): void {
  try {
    if (on) sessionStorage.setItem(KEY + kind + "-" + id, "1");
    else sessionStorage.removeItem(KEY + kind + "-" + id);
  } catch {
    /* private mode */
  }
}
export function remembered(kind: "min" | "gone", id: number): boolean {
  try {
    return sessionStorage.getItem(KEY + kind + "-" + id) === "1";
  } catch {
    return false;
  }
}

/** Stripe's return to the order page (?redirect_status=failed|processing|succeeded), else "". */
export function redirectStatus(route: any): string {
  const v = String(route?.query?.redirect_status || "").toLowerCase();
  return ["failed", "processing", "succeeded", "requires_payment_method"].includes(v) ? (v === "requires_payment_method" ? "failed" : v) : "";
}

/** The order page of a basket (/orders/<kind>/<code>-<id>): the band shows there, never the pill. */
export function onOrderPage(route: any): boolean {
  return !!route?.params?.basket_id && /\/orders\//.test(route?.path || "");
}

/** The last decline message of a card form in this tab, when Selldone's Stripe form left one on the page. */
export function lastDecline(): string {
  try {
    const el = document.querySelector(".s--payment-stripe .error-message, .u-payment-stripe .error-message, [data-stripe-error]");
    return (el?.textContent || "").trim().slice(0, 140);
  } catch {
    return "";
  }
}

/** The gateway's line icon: a card for card gateways, a bank for transfers, a wallet otherwise. */
export function gatewayKind(g: any): "card" | "bank" | "cash" {
  const c = String(g?.code || "").toLowerCase();
  if (g?.dir || /^dir_/.test(c)) return "bank";
  if (g?.cod || /^cod_/.test(c)) return "cash";
  return "card";
}
