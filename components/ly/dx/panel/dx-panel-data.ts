/*
 * Doctorio – what the specialist panel reads out of Selldone's vendor orders (1.2.0).
 *
 * Everything here is derived from the Vendor API's own answers; nothing is invented:
 *  - a booking is a vendor order of type SERVICE (orders.list / orders.get);
 *  - its hour is the line's preferences.appointment { date, hour, timezone } (what the patient picked);
 *  - the patient's answers are the line's message, labelled by the product's inputs;
 *  - its step is the vendor order's delivery_state (CheckQueue → OrderConfirm → PreparingOrder → SentOrder →
 *    ToCustomer), its money state the order's status (Reserved, Payed, COD, Canceled), a decline its reject reason;
 *  - the week's open hours and the places per hour are the product's outputs (type APPOINTMENT).
 * A guest booking carries no buyer: the panel then says "Guest patient" and shows the answers.
 */
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxDayLabel, dxHourLabel, dxHourRange, dxMoney } from "../dx-data";

export const STEPS = ["CheckQueue", "OrderConfirm", "PreparingOrder", "SentOrder", "ToCustomer"] as const;
export type Step = (typeof STEPS)[number];

/** The reasons Selldone accepts for declining a vendor order, in the order the panel offers them. */
export const REJECT_REASONS = [
  "LackOfInventory",
  "UserNotResponding",
  "LocationOutOfService",
  "PricingFault",
  "LegalRestriction",
  "ShopOwnerFault",
  "CantAcceptCOD",
  "PaymentReturned",
  "PaymentFraud",
  "SystemFault",
] as const;

/** The three reasons the panel offers a doctor who cannot take a booking (each is one of Selldone's own). */
export const DECLINE_REASONS = ["LackOfInventory", "LocationOutOfService", "ShopOwnerFault"] as const;

/** Selldone's reason for a patient who did not come (the Vendor API has no other word for a no-show). */
export const NO_SHOW = "UserNotResponding";

export function rejectWord(code: string): string {
  switch (code) {
    case "LackOfInventory":
      return t("dx.vp.rj.noTime2", "I am not free at this hour");
    case "UserNotResponding":
      return t("dx.vp.rj.noShow", "The patient did not come");
    case "LocationOutOfService":
      return t("dx.vp.rj.area", "Outside the area I serve");
    case "PricingFault":
      return t("dx.vp.rj.fee", "The fee on this booking is wrong");
    case "LegalRestriction":
      return t("dx.vp.rj.legal", "I am not allowed to take this visit");
    case "ShopOwnerFault":
      return t("dx.vp.rj.clinic2", "The booking is a mistake on my side");
    case "CantAcceptCOD":
      return t("dx.vp.rj.cod", "I cannot take payment at the clinic");
    case "PaymentReturned":
      return t("dx.vp.rj.returned", "The payment was returned");
    case "PaymentFraud":
      return t("dx.vp.rj.fraud", "The payment looks fraudulent");
    case "SystemFault":
      return t("dx.vp.rj.system", "A system error");
    default:
      return code;
  }
}

export type Booking = {
  id: number;
  raw: any;
  line: any | null;
  date: string; // YYYY-MM-DD in the clinic's time zone, "" when the line has no hour
  hour: number;
  timezone: string;
  step: Step;
  status: string;
  rejected: string;
  canceled: boolean;
  /** where it stands for the doctor: new, confirmed, progress, done, declined, canceled */
  kind: "new" | "confirmed" | "progress" | "done" | "declined" | "canceled";
};

export function lineOf(order: any): any | null {
  const items: any[] = Array.isArray(order?.items) ? order.items : [];
  return items.find((it) => it?.preferences?.appointment) || items[0] || null;
}

export function toBooking(order: any): Booking {
  const line = lineOf(order);
  const ap = line?.preferences?.appointment || null;
  const step = (STEPS as readonly string[]).includes(order?.delivery_state) ? (order.delivery_state as Step) : "CheckQueue";
  const rejected = order?.reject ? String(order.reject) : "";
  const canceled = order?.status === "Canceled";
  let kind: Booking["kind"] = "new";
  if (canceled) kind = "canceled";
  else if (rejected) kind = "declined";
  else if (step === "OrderConfirm") kind = "confirmed";
  else if (step === "PreparingOrder") kind = "progress";
  else if (step === "SentOrder" || step === "ToCustomer") kind = "done";
  return {
    id: Number(order?.id),
    raw: order,
    line,
    date: ap?.date ? String(ap.date) : "",
    hour: ap ? Number(ap.hour) : -1,
    timezone: ap?.timezone ? String(ap.timezone) : "",
    step,
    status: String(order?.status || ""),
    rejected,
    canceled,
    kind,
  };
}

/** Bookings still ahead of the doctor (not declined, canceled or done). */
export function isOpen(b: Booking): boolean {
  return b.kind === "new" || b.kind === "confirmed" || b.kind === "progress";
}

export function kindWord(b: Booking): string {
  switch (b.kind) {
    case "new":
      return t("dx.vp.st.new", "New booking");
    case "confirmed":
      return t("dx.vp.st.confirmed", "Confirmed");
    case "progress":
      return t("dx.vp.st.progress", "In progress");
    case "done":
      return t("dx.vp.st.done2", "Done");
    case "declined":
      return b.rejected === NO_SHOW ? t("dx.vp.st.noShow", "Did not come") : t("dx.vp.st.declined", "Declined");
    default:
      return t("dx.vp.st.canceled", "Canceled");
  }
}

/** Has the visit's day come (in the clinic's own day)? A booking with no hour counts as come. */
export function dayHasCome(b: Booking): boolean {
  return !b.date || b.date <= todayIn(b.timezone);
}

/** Has the visit's hour begun (in the clinic's own time)? A booking with no hour counts as begun. */
export function hasStarted(b: Booking): boolean {
  if (!b.date) return true;
  const today = todayIn(b.timezone);
  if (b.date !== today) return b.date < today;
  return b.hour <= nowHourIn(b.timezone);
}

/**
 * What a doctor can do on a booking now, as the panel offers it:
 *  - confirm: a new booking whose hour has not begun;
 *  - done: "Visit done", once the visit's day has come (or on a new booking whose hour has begun);
 *  - noShow: "The patient did not come", once the hour has begun (Selldone's reject, which can be undone);
 *  - decline: "I cannot take it", before the hour begins.
 * Selldone takes a vendor order forward only (CheckQueue → OrderConfirm → PreparingOrder → ToCustomer, checked on
 * the shop 24 Dec 2026: it refuses to skip a step and to go back), so "Visit done" is final and stays hidden
 * until the visit's day.
 */
export function actionsOf(b: Booking): { confirm: boolean; done: boolean; noShow: boolean; decline: boolean } {
  const fresh = b.kind === "new";
  const held = b.kind === "confirmed" || b.kind === "progress";
  const begun = hasStarted(b);
  return {
    confirm: fresh && !begun,
    done: (held && dayHasCome(b)) || (fresh && begun),
    noShow: (fresh || b.kind === "confirmed") && begun,
    decline: (fresh || b.kind === "confirmed") && !begun,
  };
}

/** Does this booking wait for the doctor: to confirm it, or to say how a visit whose hour has begun went? */
export function needsDoctor(b: Booking): boolean {
  if (b.kind === "new") return true;
  return (b.kind === "confirmed" || b.kind === "progress") && hasStarted(b);
}

/** The delivery states "Visit done" walks through from where the booking stands (Selldone refuses to skip one). */
export function statesToDone(b: Booking): Step[] {
  if (b.kind === "new") return ["OrderConfirm", "PreparingOrder", "ToCustomer"];
  if (b.kind === "confirmed") return ["PreparingOrder", "ToCustomer"];
  if (b.kind === "progress") return ["ToCustomer"];
  return [];
}

/** "Tue, Dec 29 · 10:00 – 11:00 AM" (the hour's range when the hour is shared), in the clinic's own day. */
export function whenOf(b: Booking, shared = true): string {
  if (!b.date) return t("dx.vp.noHour", "No hour chosen");
  const hours = (shared ? dxHourRange(b.hour) : dxHourLabel(b.hour)).replace(/ /g, "\u00a0").replace(/–/g, "–\u2060");
  return `${dxDayLabel(b.date)} · ${hours}`;
}

export function hourWord(hour: number): string {
  return dxHourLabel(hour).replace(/ /g, "\u00a0");
}

export function visitType(b: Booking): string {
  const v = b.line?.message?.["visit-type"];
  return typeof v === "string" ? v : "";
}

/** Who the visit is for: the signed-in buyer's name, else what the patient wrote, else "Guest patient". */
export function patientName(b: Booking): string {
  const buyer = b.raw?.buyer;
  const name = buyer && typeof buyer === "object" ? String(buyer.name || "").trim() : "";
  if (name) return name;
  return t("dx.vp.guest", "Guest patient");
}

export function patientNote(b: Booking): string {
  const m = b.line?.message || {};
  const parts: string[] = [];
  if (typeof m.reason === "string" && m.reason.trim()) parts.push(m.reason.trim());
  if (typeof m.patient === "string" && m.patient.trim()) parts.push(t("dx.vp.for", "for {who}", { who: m.patient.trim() }));
  if (m["first-visit"] === true || m["first-visit"] === "true") parts.push(t("dx.vp.first", "first visit"));
  return parts.join(" · ");
}

/** The patient's answers with the form's own labels (product.inputs), for the booking's page. */
export function answersOf(b: Booking, product: any): { k: string; v: string }[] {
  const m = b.line?.message;
  if (!m || typeof m !== "object") return [];
  const inputs: any[] = Array.isArray(product?.inputs) ? product.inputs : [];
  const rows: { k: string; v: string }[] = [];
  const seen = new Set<string>();
  const say = (input: any, value: any): string => {
    if (value === true || value === "true") return input?.hint_true || t("dx.vp.yes", "Yes");
    if (value === false || value === "false") return input?.hint_false || t("dx.vp.no", "No");
    if (Array.isArray(value)) return value.join(", ");
    return value == null ? "" : String(value);
  };
  for (const input of inputs) {
    if (!input?.name || !(input.name in m)) continue;
    seen.add(input.name);
    const v = say(input, m[input.name]);
    if (v) rows.push({ k: String(input.title || input.name), v });
  }
  for (const key of Object.keys(m)) {
    if (seen.has(key)) continue;
    const v = say(null, m[key]);
    if (v) rows.push({ k: key.replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase()), v });
  }
  return rows;
}

/** The money line of a booking: what Selldone's order says, never a guess. */
export function moneyOf(b: Booking): { word: string; amount: string; tone: "ok" | "wait" | "off" } {
  const o = b.raw || {};
  const expected = Number(b.line?.preferences?.dx_deposit?.fee);
  const price = Number(o.price);
  const currency = o.currency || b.line?.currency || "USD";
  if (b.canceled) return { word: t("dx.vp.pay.canceled", "Canceled"), amount: "", tone: "off" };
  if (o.status === "Payed") return { word: t("dx.vp.pay.paid", "Paid"), amount: dxMoney(price, currency), tone: "ok" };
  if (o.status === "COD") return { word: t("dx.vp.pay.cod", "Pay at the clinic"), amount: dxMoney(price || expected, currency), tone: "wait" };
  const fee = price > 0 ? price : expected;
  return { word: t("dx.vp.pay.atClinic", "Pay at the clinic"), amount: fee > 0 ? dxMoney(fee, currency) : "", tone: "wait" };
}

/** Today's date (YYYY-MM-DD) in a time zone, so "today" is the clinic's day wherever the doctor opens the panel. */
export function todayIn(timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: timezone || undefined, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch (e) {
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  }
}

export function nowHourIn(timezone: string): number {
  try {
    const h = new Intl.DateTimeFormat("en-GB", { timeZone: timezone || undefined, hour: "2-digit", hour12: false }).format(new Date());
    return Number(h) % 24;
  } catch (e) {
    return new Date().getHours();
  }
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function weekdayOf(date: string): string {
  return WEEK[new Date(date + "T12:00:00Z").getUTCDay()];
}

/** "Tuesday, December 29" */
export function longDay(date: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(new Date(date + "T12:00:00Z"));
}

/** "2026-12" → that month's dates in rows of seven, Monday first; "" stands for a cell outside the month. */
export function monthCells(month: string): string[] {
  const first = new Date(month + "-01T12:00:00Z");
  const lead = (first.getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0, 12)).getUTCDate();
  const cells: string[] = Array(lead).fill("");
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push("");
  return cells;
}

export function addMonths(month: string, n: number): string {
  const d = new Date(month + "-01T12:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

/** "December 2026" */
export function monthWord(month: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(month + "-01T12:00:00Z"));
}

/** The seven column heads of the month, Monday first: "Mon" … "Sun". */
export function weekdayHeads(): string[] {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short" });
  /* 5 January 2026 is a Monday */
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2026, 0, 5 + i, 12))));
}

/** The product's open hours of one date ([] when the clinic is closed that day) and the places per hour. */
export function openHours(outputs: any, date: string): { hours: number[]; places: number } {
  const days = outputs && outputs.type === "APPOINTMENT" && outputs.days ? outputs.days : null;
  const list = days ? days[weekdayOf(date)] : null;
  const hours = Array.isArray(list) ? list.map(Number).filter((h) => h >= 0 && h < 24).sort((a, b) => a - b) : [];
  const places = Math.max(1, Number(outputs?.capacity?.hourly) || 1);
  return { hours, places };
}

/** The week as the product keeps it: one row per weekday with its hours run together ("9:00 AM – 5:00 PM"). */
export function weekRows(outputs: any): { day: string; hours: string; count: number }[] {
  const days = outputs && outputs.type === "APPOINTMENT" && outputs.days ? outputs.days : {};
  const order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  return order.map((day) => {
    const list: number[] = Array.isArray(days[day]) ? days[day].map(Number).sort((a: number, b: number) => a - b) : [];
    if (!list.length) return { day, hours: "", count: 0 };
    const runs: string[] = [];
    let from = list[0];
    let prev = list[0];
    for (let i = 1; i <= list.length; i++) {
      const h = list[i];
      if (h === prev + 1) {
        prev = h;
        continue;
      }
      runs.push(`${dxHourLabel(from)} – ${dxHourLabel((prev + 1) % 24)}`);
      from = h;
      prev = h;
    }
    return { day, hours: runs.join(", "), count: list.length };
  });
}

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** A day's open hours ([9,10,11,14,15]) as stretches from an hour to the end of the last one ([[9,12],[14,16]]).
 *  The gap between two stretches is a break. Selldone keeps whole hours only (1 to 23 are offered here). */
export function hoursToRanges(list: any): [number, number][] {
  const hours: number[] = Array.isArray(list)
    ? Array.from(new Set<number>(list.map(Number).filter((h: number) => Number.isInteger(h) && h >= 1 && h <= 23))).sort((x, y) => x - y)
    : [];
  const out: [number, number][] = [];
  for (const h of hours) {
    const last = out[out.length - 1];
    if (last && last[1] === h) last[1] = h + 1;
    else out.push([h, h + 1]);
  }
  return out;
}

/** The stretches of a day back to Selldone's list of hours (each hour once, in order). */
export function rangesToHours(ranges: [number, number][]): number[] {
  const set = new Set<number>();
  for (const [from, to] of ranges || []) for (let h = Math.max(1, Number(from)); h < Math.min(24, Number(to)); h++) set.add(h);
  return Array.from(set).sort((x, y) => x - y);
}

/** "9:00 AM – 12:00 PM, 2:00 PM – 5:00 PM" */
export function rangesWord(ranges: [number, number][]): string {
  return ranges.map(([from, to]) => `${dxHourLabel(from)} – ${dxHourLabel(to % 24)}`).join(", ");
}

export function dayWord(day: string): string {
  switch (day) {
    case "Monday":
      return t("dx.vp.d.mon", "Monday");
    case "Tuesday":
      return t("dx.vp.d.tue", "Tuesday");
    case "Wednesday":
      return t("dx.vp.d.wed", "Wednesday");
    case "Thursday":
      return t("dx.vp.d.thu", "Thursday");
    case "Friday":
      return t("dx.vp.d.fri", "Friday");
    case "Saturday":
      return t("dx.vp.d.sat", "Saturday");
    default:
      return t("dx.vp.d.sun", "Sunday");
  }
}

export function initials(name: string): string {
  const words = String(name || "")
    .replace(/^(dr|prof)\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean);
  return ((words[0]?.[0] || "") + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}

/** A stored date-time ("2026-12-23T21:47:19.000000Z") in the reader's own time: "Dec 23, 3:47 PM". */
export function stamp(iso: any): string {
  const d = new Date(typeof iso === "object" && iso?.date ? iso.date : iso);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
}
