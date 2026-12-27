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
 *   POST   /vendors/{v}/orders/{o}/state                         { state } (+ list: [line ids] with OrderConfirm,
 *                                                                outcome_id with Undo); ToCustomer, CustomerNoShow
 *   PUT    /vendors/{v}/orders/{o}/reject                        { reject }      DELETE: undo
 *   PUT    /vendors/{v}/orders/{o}/service/{line}/price          { price, currency }: the fee of a booked visit
 *   POST   /vendors/{v}/orders/{o}/service/bills                 { price, currency }: the bill the patient pays
 *   POST   /vendors/{v}/orders/{o}/service/bills/{b}/cash        { price, currency, cash_collected: true }
 *   POST   /vendors/{v}/orders/{o}/service/messages              { message, request_id }: a line the patient reads
 *   GET    /vendors/{v}/timeline/service/{o}                     the booking's history and notes
 *   POST   /vendors/{v}/timeline/service/{o}                     { message }: a private note
 *   GET    /vendors/{v}/inventory                                the doctor's offer: fee, places, the visit's hours,
 *                                                                schedule_editable (may this vendor set the hours)
 *   POST   /vendors/{v}/products/{p}/outputs                     { outputs }: the week's hours, the length of a visit
 *                                                                (slot_minutes), the notice, how far ahead, the
 *                                                                places per time, the approval, the days off,
 *                                                                the clinic's time zone (timezone)
 *   GET    /vendors/{v}/accounts/{a}/transactions                the wallet's ledger
 *   GET    /vendors/{v}/payments                                 payouts from the marketplace
 *   GET    /vendors/{v}/payout-requests                          the doctor's requests for a payout
 *   POST   /vendors/{v}/payout-requests                          { account_id, currency, amount }
 *
 * Checked on the shop's test bookings, 26 Dec 2026 (Selldone's service marketplace update): OrderConfirm needs
 * "list" (the ids of the order's lines) and no other state takes it; a confirmed booking goes to ToCustomer in one
 * call, a new one is confirmed first (ToCustomer from CheckQueue answers 422); CustomerNoShow is taken only once the
 * visit's time has come and leaves the state where it was; both answer a service_outcome { state, outcome_id,
 * undo_until, deposit_policy } and Undo with that outcome_id takes the step back for five minutes (refused once
 * cash was reported on the booking). The fee, the bill, the cash report and the message need the marketplace's
 * options vendor_service_billing and vendor_service_messages; a guest's contact needs vendor_service_guest_contact.
 *
 * Checked on the shop 27 Dec 2026 (Selldone's next update): a refused step answers 422 with a "reason" beside the
 * general sentence (seen: confirm_first for ToCustomer on a new booking, cash_review_pending for a no-show or an
 * Undo once cash was reported; the contract also lists no_show_too_early, payment_required, parent_completed,
 * order_completed, undo_expired, withdrawn and others), kept on PanelError.reason; OrderConfirm also confirms a
 * reservation that waits for the doctor (capacity.approval "manual": the patient's line went from "pending" to
 * "confirmed"); the time zone of a visit can change while visits are booked ahead (each booking keeps its own zone
 * and moment), the length still cannot; PUT /vendors/{v} takes service_timezone, the zone a doctor's new visits
 * start with.
 *
 * The dev server can open the panel on saved answers of these same calls (?demo=<vendor id>, files in the ignored
 * folder dev-fixtures/panel, copied from the workspace's data/vendor-panel-fixtures): nothing is sent then, and a
 * change is kept only in the page. A production build has no demo.
 */
import { DX_PANEL } from "./dx-panel.config";
import { freshToken, signOut } from "./dx-panel-auth";

export class PanelError extends Error {
  status: number;
  /** Selldone's own word for why a step was refused ("confirm_first", "cash_review_pending", …), "" when none */
  reason: string;
  constructor(message: string, status = 0, reason = "") {
    super(message);
    this.status = status;
    this.reason = reason;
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
  const reason = data && typeof data.reason === "string" ? data.reason : "";
  if (!res.ok) throw new PanelError((data && (data.error_msg || data.message)) || "HTTP " + res.status, res.status, reason);
  if (data && data.error === true) throw new PanelError(data.error_msg || "error", res.status, reason);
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

/** What a step answers once a visit is closed: how it ended and until when it can be taken back. */
export type Outcome = { state: string; outcome_id: number; undo_until: string; deposit_policy: string | null };

const demoBefore: Record<string, string> = {};

/** One step of a booking. Selldone takes the line ids with OrderConfirm only, and the outcome's id with Undo. */
export async function setStep(v: number | string, o: number | string, state: string, lineIds: number[] = [], outcomeId: number | null = null): Promise<any> {
  if (demoVendor) {
    const was = demoChanges[String(o)] || {};
    if (state === "Undo") {
      const back = { delivery_state: demoBefore[String(o)] || "OrderConfirm", delivery_at: null, service_outcome: null };
      demoChange(o, back);
      return { ...back, changed: true };
    }
    if (state === "ToCustomer" || state === "CustomerNoShow") {
      demoBefore[String(o)] = was.delivery_state || "OrderConfirm";
      const service_outcome: Outcome = {
        state,
        outcome_id: Date.now(),
        undo_until: new Date(Date.now() + 5 * 60000).toISOString(),
        deposit_policy: state === "CustomerNoShow" ? "refund_review" : null,
      };
      const next =
        state === "ToCustomer"
          ? { delivery_state: state, delivery_at: new Date().toISOString(), service_outcome }
          : { delivery_state: demoBefore[String(o)], service_outcome };
      demoChange(o, next);
      return { ...next, changed: true };
    }
    demoChange(o, { delivery_state: state });
    return { delivery_state: state, changed: true };
  }
  const body: Record<string, any> = { state };
  if (state === "OrderConfirm") body.list = lineIds;
  if (state === "Undo") body.outcome_id = outcomeId;
  return call("POST", `/vendors/${v}/orders/${o}/state`, { body });
}

/** "Visit done" (ToCustomer) or "Did not come" (CustomerNoShow) in one press. Selldone closes a confirmed
 *  booking in one call; a booking nobody confirmed yet is confirmed first. Answers the outcome, with its Undo. */
export async function closeVisit(v: number | string, o: number | string, how: "ToCustomer" | "CustomerNoShow", fresh: boolean, lineIds: number[]): Promise<Outcome | null> {
  if (fresh) await setStep(v, o, "OrderConfirm", lineIds);
  const data = await setStep(v, o, how);
  return data?.service_outcome || null;
}

/** Takes "Visit done" or "Did not come" back (Selldone allows it for five minutes). */
export async function undoOutcome(v: number | string, o: number | string, outcomeId: number): Promise<any> {
  return setStep(v, o, "Undo", [], outcomeId);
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

/* ――― the visit's money and a line to the patient. The marketplace must allow them; orders.get says what this
   vendor may do on a booking in service_billing.can_price / can_bill / can_cash ――― */

function demoBilling(o: number | string): any {
  const c = demoChanges[String(o)] || (demoChanges[String(o)] = {});
  if (!c.service_billing) c.service_billing = { price: 0, currency: "USD", bill: null, can_price: true, can_bill: false, can_cash: false, cash_status: null };
  return c.service_billing;
}

export async function setVisitPrice(v: number | string, o: number | string, lineId: number | string, price: number, currency: string): Promise<any> {
  if (demoVendor) {
    Object.assign(demoBilling(o), { price, currency, can_bill: true });
    demoChange(o, { price });
    return { success: true, item_price: price, basket_price: price };
  }
  return call("PUT", `/vendors/${v}/orders/${o}/service/${lineId}/price`, { body: { price, currency } });
}

export async function createVisitBill(v: number | string, o: number | string, price: number, currency: string): Promise<any> {
  if (demoVendor) {
    const bill = { id: Date.now(), price, currency, status: "PENDING" };
    Object.assign(demoBilling(o), { bill, can_price: false, can_bill: false, can_cash: true });
    return bill;
  }
  return (await call("POST", `/vendors/${v}/orders/${o}/service/bills`, { body: { price, currency } }))?.bill;
}

export async function reportCash(v: number | string, o: number | string, billId: number | string, price: number, currency: string): Promise<any> {
  if (demoVendor) {
    Object.assign(demoBilling(o), { can_cash: false, cash_status: "pending" });
    return { success: true, cash_receipt: { status: "pending", bill_id: billId, price, currency } };
  }
  return call("POST", `/vendors/${v}/orders/${o}/service/bills/${billId}/cash`, { body: { price, currency, cash_collected: true } });
}

function uuid(): string {
  const c = (window as any).crypto;
  if (c && typeof c.randomUUID === "function") return c.randomUUID();
  const b = new Uint8Array(16);
  if (c && c.getRandomValues) c.getRandomValues(b);
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** A line the patient reads on their booking page (Selldone sends no email or text for it). */
export async function sendPatientMessage(v: number | string, o: number | string, message: string): Promise<any> {
  const request_id = uuid();
  if (demoVendor) {
    const c = demoChanges[String(o)] || (demoChanges[String(o)] = {});
    const row = { request_id, text: message, sent_at: new Date().toISOString() };
    c.customer_messages = [...(c.customer_messages || []), row];
    return row;
  }
  return (await call("POST", `/vendors/${v}/orders/${o}/service/messages`, { body: { message, request_id } }))?.message;
}

/** The doctor's offers. Each row says whether this vendor may set the visit's hours (schedule_editable: the
 *  vendor's own product, or the marketplace's with vendor_service_schedule on) and whose the product is
 *  (product.vendor_id). */
export async function listOffers(v: number | string): Promise<any[]> {
  if (demoVendor) {
    const rows = (await demoFile(`${v}/inventory`)).vendor_products || [];
    for (const r of rows) if (r.schedule_editable == null) r.schedule_editable = String(v) === "6386";
    return rows;
  }
  return (await call("GET", `/vendors/${v}/inventory`, { query: { limit: 50 } }))?.vendor_products || [];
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

/** The zone a doctor's new visits start with (the vendor profile's service_timezone): kept the same as the visit's
 *  own zone, so Selldone's dashboard and a second visit of this doctor start right. Nothing in a demo. */
export async function saveVendorZone(v: number | string, zone: string): Promise<any> {
  if (demoVendor) return { success: true };
  return call("PUT", `/vendors/${v}`, { body: { service_timezone: zone || null } });
}

export async function listTransactions(v: number | string, account: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/transactions-${account}`).catch(() => ({ transactions: [] }))).transactions || [];
  return (await call("GET", `/vendors/${v}/accounts/${account}/transactions`, { query: { limit: 50, sortBy: "created_at", sortDesc: "true" } }))?.transactions || [];
}

export async function listPayouts(v: number | string): Promise<any[]> {
  if (demoVendor) return (await demoFile(`${v}/payments`).catch(() => ({ payments: [] }))).payments || [];
  return (await call("GET", `/vendors/${v}/payments`, { query: { limit: 50 } }))?.payments || [];
}

const demoRequests: any[] = [];

export async function listPayoutRequests(v: number | string): Promise<any[]> {
  if (demoVendor) return demoRequests.filter((r) => String(r.vendor_id) === String(v));
  return (await call("GET", `/vendors/${v}/payout-requests`, { query: { limit: 20 } }))?.requests || [];
}

/** Asks the marketplace for a payout from one wallet (one open request per wallet; no money moves by it). */
export async function askPayout(v: number | string, accountId: number | string, currency: string, amount: number): Promise<any> {
  if (demoVendor) {
    const request = { id: Date.now(), vendor_id: Number(v), account_id: Number(accountId), currency, amount, status: "pending", created_at: new Date().toISOString(), reviewed_at: null };
    demoRequests.unshift(request);
    return request;
  }
  return (await call("POST", `/vendors/${v}/payout-requests`, { body: { account_id: Number(accountId), currency, amount } }))?.request;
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
