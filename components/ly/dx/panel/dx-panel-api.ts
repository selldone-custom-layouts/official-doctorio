/*
 * Doctorio – the specialist panel's calls to Selldone's Vendor API (1.2.0).
 *
 * Only endpoints Selldone's vendor panel really has (vapi.vendor_panel.*, https://vapi.selldone.com), with the
 * panel's own Bearer token (dx-panel-auth). The paths and fields are the API's own:
 *
 *   GET    /vendors                                              my vendor profiles
 *   GET    /vendors/{v}                                          the profile, its wallet accounts, 30 days of sales
 *   PUT    /vendors/{v}                                          name, description, email, address, web, tel
 *   POST   /vendors/{v}/icon                                     the profile photo (multipart "photo")
 *   GET    /vendors/{v}/orders-SERVICE                           the bookings (statuses[], items, buyer)
 *   GET    /vendors/{v}/orders/{o}                               one booking, with the product's form and hours
 *   POST   /vendors/{v}/orders/{o}/state                         { state, list: [line ids] }
 *   PUT    /vendors/{v}/orders/{o}/reject                        { reject }      DELETE: undo
 *   GET    /vendors/{v}/timeline/service/{o}                     the booking's history and notes
 *   POST   /vendors/{v}/timeline/service/{o}                     { message }: a private note
 *   GET    /vendors/{v}/inventory                                the doctor's offer: fee, places, the visit's hours
 *   GET    /vendors/{v}/products/{p}/admin                       the visit as the vendor's own product (an error
 *                                                                when the marketplace owns it)
 *   POST   /vendors/{v}/products/{p}/outputs                     { outputs }: the week's hours, the places per hour,
 *                                                                the approval, the days off (a vendor-owned product)
 *   GET    /vendors/{v}/accounts/{a}/transactions                the wallet's ledger
 *   GET    /vendors/{v}/payments                                 payouts from the marketplace
 *
 * Learned on the shop's test bookings (23 Dec 2026): the state call answers 500 without "list" (the ids of the
 * order's lines), so the panel always sends it; a booking that is not paid yet ("Reserved", pay at the clinic) can
 * be confirmed; PreparingOrder goes straight to ToCustomer. What the Vendor API does not have is not drawn: setting
 * the fee on a booking, bills, marking a cash payment, messages to the patient, product reviews, days off.
 *
 * The dev server can open the panel on saved answers of these same calls (?demo=<vendor id>, files in the ignored
 * folder dev-fixtures/panel, copied from the workspace's data/vendor-panel-fixtures): nothing is sent then, and a
 * change is kept only in the page. A production build has no demo.
 */
import { DX_PANEL } from "./dx-panel.config";
import { freshToken, signOut } from "./dx-panel-auth";

export class PanelError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.status = status;
  }
}

/* ――― demo (dev server only) ――― */

let demoVendor = "";

export function demoId(): string {
  return demoVendor;
}

/** Turns the saved-answers mode on when the dev server's address asks for it. Never in a production build. */
export function readDemo(query: Record<string, any>): string {
  if (!import.meta.env.DEV) return "";
  const asked = typeof query.demo === "string" ? query.demo : "";
  try {
    if (asked === "off") window.sessionStorage.removeItem("dx-panel-demo");
    else if (/^\d+$/.test(asked)) window.sessionStorage.setItem("dx-panel-demo", asked);
    demoVendor = window.sessionStorage.getItem("dx-panel-demo") || "";
  } catch (e) {
    demoVendor = /^\d+$/.test(asked) ? asked : "";
  }
  return demoVendor;
}

const demoCache: Record<string, any> = {};

async function demoFile(name: string): Promise<any> {
  if (name in demoCache) return JSON.parse(JSON.stringify(demoCache[name]));
  const res = await fetch(`/dev-fixtures/panel/${name}.json`, { headers: { Accept: "application/json" } });
  const type = res.headers.get("content-type") || "";
  if (!res.ok || !type.includes("json")) throw new PanelError("No saved answer for " + name, 404);
  demoCache[name] = await res.json();
  return JSON.parse(JSON.stringify(demoCache[name]));
}

function demoPatch(name: string, change: (data: any) => void) {
  if (demoCache[name]) change(demoCache[name]);
}

/* what the page changed on a saved booking (its step, its decline), laid over every later read of it */
const demoChanges: Record<string, Record<string, any>> = {};

function demoChange(o: number | string, fields: Record<string, any>) {
  demoChanges[String(o)] = Object.assign(demoChanges[String(o)] || {}, fields);
}

function demoApply<T extends any>(row: T): T {
  const c = row && demoChanges[String((row as any).id)];
  return c ? Object.assign(row as any, c) : row;
}

/* ――― the real calls ――― */

type Opts = { query?: Record<string, any>; body?: any; form?: FormData };

async function call(method: string, path: string, opts: Opts = {}): Promise<any> {
  const token = await freshToken();
  if (!token) throw new PanelError("signed-out", 401);
  const url = new URL(DX_PANEL.api + path);
  for (const [k, v] of Object.entries(opts.query || {})) {
    if (v == null) continue;
    if (Array.isArray(v)) v.forEach((x) => url.searchParams.append(k + "[]", String(x)));
    else url.searchParams.set(k, String(v));
  }
  const headers: Record<string, string> = { Accept: "application/json", Authorization: "Bearer " + token };
  let body: any = undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  let res: Response;
  try {
    res = await fetch(url.toString(), { method, headers, body });
  } catch (e) {
    throw new PanelError("network", 0);
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401) {
    signOut();
    throw new PanelError("signed-out", 401);
  }
  if (!res.ok) throw new PanelError((data && (data.error_msg || data.message)) || "HTTP " + res.status, res.status);
  if (data && data.error === true) throw new PanelError(data.error_msg || "error", res.status);
  return data;
}

/* ――― the panel's reads and writes ――― */

export async function listVendors(): Promise<any[]> {
  if (demoVendor) {
    const all = await demoFile("vendors-list").catch(() => ({ vendors: [] }));
    const mine = (all.vendors || []).filter((v: any) => ["6385", "6386", "6388", "6395"].includes(String(v.id)));
    return mine.length ? mine : [{ id: Number(demoVendor), name: "" }];
  }
  const data = await call("GET", "/vendors", { query: { limit: 200, active_only: "true" } });
  return Array.isArray(data?.vendors) ? data.vendors : [];
}

export async function getVendor(v: number | string): Promise<any> {
  if (demoVendor) return demoFile(`${v}/vendor`);
  return call("GET", `/vendors/${v}`);
}

export const BOOKING_STATUSES = ["Reserved", "Payed", "COD", "Canceled"];

export async function listBookings(v: number | string): Promise<any[]> {
  if (demoVendor) return ((await demoFile(`${v}/orders`)).orders || []).map(demoApply);
  const out: any[] = [];
  for (let offset = 0; offset < 600; offset += 100) {
    const data = await call("GET", `/vendors/${v}/orders-SERVICE`, {
      query: { statuses: BOOKING_STATUSES, items: "true", buyer: "true", offset, limit: 100, sortBy: "reserved_at", sortDesc: "true" },
    });
    const rows = Array.isArray(data?.orders) ? data.orders : [];
    out.push(...rows);
    if (rows.length < 100 || out.length >= Number(data?.total || 0)) break;
  }
  return out;
}

export async function getBooking(v: number | string, o: number | string): Promise<any> {
  if (demoVendor) return demoApply((await demoFile(`${v}/order-${o}`)).basket);
  return (await call("GET", `/vendors/${v}/orders/${o}`))?.basket;
}

export async function setStep(v: number | string, o: number | string, state: string, lineIds: number[]): Promise<any> {
  if (demoVendor) {
    demoChange(o, state === "ToCustomer" ? { delivery_state: state, delivery_at: new Date().toISOString() } : { delivery_state: state });
    return { delivery_state: state, changed: true };
  }
  return call("POST", `/vendors/${v}/orders/${o}/state`, { body: { state, list: lineIds } });
}

/** "Visit done": the states from where the booking stands to ToCustomer, one call each, in order (Selldone
 *  refuses to skip a state). A call that fails stops the walk; the booking then shows how far it got. */
export async function finishVisit(v: number | string, o: number | string, states: string[], lineIds: number[]): Promise<void> {
  for (const state of states) await setStep(v, o, state, lineIds);
}

export async function setReject(v: number | string, o: number | string, reject: string | null): Promise<any> {
  if (demoVendor) {
    demoChange(o, { reject });
    return { success: true, reject };
  }
  if (reject) return call("PUT", `/vendors/${v}/orders/${o}/reject`, { body: { reject } });
  return call("DELETE", `/vendors/${v}/orders/${o}/reject`);
}

export async function listTimeline(v: number | string, o: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/timeline-${o}`).catch(() => ({ timelines: [] }))).timelines || [];
  return (await call("GET", `/vendors/${v}/timeline/service/${o}`))?.timelines || [];
}

export async function addNote(v: number | string, o: number | string, message: string): Promise<any> {
  if (demoVendor) return { id: Date.now(), type: "note", data: { message }, created_at: new Date().toISOString(), by: null };
  return (await call("POST", `/vendors/${v}/timeline/service/${o}`, { body: { message } }))?.timeline;
}

export async function listOffers(v: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/inventory`)).vendor_products || [];
  return (await call("GET", `/vendors/${v}/inventory`, { query: { limit: 50 } }))?.vendor_products || [];
}

/** Is this visit the vendor's own product? Selldone lets a vendor set the hours of those only: the product's own
 *  read answers for an owned product and with an error for one the marketplace owns (checked 24 Dec 2026). */
export async function ownsProduct(v: number | string, productId: number | string): Promise<boolean> {
  if (demoVendor) return String(v) === "6386";
  try {
    const data = await call("GET", `/vendors/${v}/products/${productId}/admin`);
    return !!data?.product && String(data.product.vendor_id) === String(v);
  } catch (e) {
    return false;
  }
}

/** The visit's appointment settings, whole (Selldone replaces the product's outputs with what is sent). */
export async function saveHours(v: number | string, productId: number | string, outputs: Record<string, any>): Promise<any> {
  if (demoVendor) {
    demoPatch(`${v}/inventory`, (d) => {
      for (const row of d.vendor_products || []) if (String(row.product?.id || row.product_id) === String(productId)) row.product.outputs = outputs;
    });
    return { success: true };
  }
  return call("POST", `/vendors/${v}/products/${productId}/outputs`, { body: { outputs } });
}

export async function listTransactions(v: number | string, account: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/transactions-${account}`).catch(() => ({ transactions: [] }))).transactions || [];
  return (await call("GET", `/vendors/${v}/accounts/${account}/transactions`, { query: { limit: 50, sortBy: "created_at", sortDesc: "true" } }))?.transactions || [];
}

export async function listPayouts(v: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/payments`).catch(() => ({ payments: [] }))).payments || [];
  return (await call("GET", `/vendors/${v}/payments`, { query: { limit: 50 } }))?.payments || [];
}

export async function saveProfile(v: number | string, fields: Record<string, any>): Promise<any> {
  if (demoVendor) {
    demoPatch(`${v}/vendor`, (d) => Object.assign(d.vendor, fields));
    return { success: true, vendor: fields };
  }
  return call("PUT", `/vendors/${v}`, { body: fields });
}

export async function savePhoto(v: number | string, file: File): Promise<any> {
  if (demoVendor) return { success: true };
  const form = new FormData();
  form.append("photo", file);
  return call("POST", `/vendors/${v}/icon`, { form });
}

/** A stored picture (a shop file key, or already an address) as an address. */
export function pictureOf(path: any, size: number | null = 128): string {
  if (!path || typeof path !== "string") return "";
  if (/^https?:\/\//i.test(path)) return path;
  try {
    return (window as any).CDN.GET_SHOP_IMAGE_PATH(path, size);
  } catch (e) {
    return "";
  }
}
