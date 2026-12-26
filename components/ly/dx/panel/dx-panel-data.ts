/*
 * Doctorio – what the specialist panel reads out of Selldone's vendor orders (1.2.0).
 *
 * Everything here is derived from the Vendor API's own answers; nothing is invented:
 *  - a booking is a vendor order of type SERVICE (orders.list / orders.get);
 *  - its time is the line's preferences.appointment { date, hour, minute, timezone } (what the patient picked;
 *    minute only on a visit shorter than an hour), its length the line's service_reservation (orders.get) or the
 *    visit's slot_minutes;
 *  - the patient's answers are the line's message, labelled by the product's inputs;
 *  - its step is the vendor order's delivery_state (CheckQueue → OrderConfirm → PreparingOrder → SentOrder →
 *    ToCustomer), its money state the order's status (Reserved, Payed, COD, Canceled), a decline its reject reason;
 *  - how a visit ended is service_outcome { state: ToCustomer | CustomerNoShow, outcome_id, undo_until,
 *    deposit_policy }: Selldone keeps it for "Visit done" and for "Did not come", with five minutes to undo;
 *  - who comes: the buyer when the patient was signed in, guest_contact { name, email, phone } for a guest (the
 *    marketplace allows it), and customer_label is the number the patient was given (SS-…);
 *  - the week's open hours, the length of a visit, the notice, how far ahead and the places per time are the
 *    product's outputs (type APPOINTMENT).
 */
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxDayLabel, dxHourLabel, dxMoney } from "../dx-data";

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

/** How bookings before 26 Dec 2026 recorded a patient who did not come (a reject reason; Selldone had no
 *  no-show then). Still read, never written: a no-show is the state CustomerNoShow now. */
export const NO_SHOW = "UserNotResponding";

/** The lengths of a visit Selldone offers (outputs.slot_minutes). */
export const SLOT_LENGTHS = [15, 20, 30, 45, 60] as const;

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
  date: string; // YYYY-MM-DD in the clinic's time zone, "" when the line has no time
  hour: number;
  minute: number;
  /** the visit's start in minutes from midnight of its day (-1 when the line has no time) */
  at: number;
  /** how long the visit takes, in minutes */
  length: number;
  timezone: string;
  step: Step;
  status: string;
  rejected: string;
  canceled: boolean;
  /** how the visit ended, as Selldone keeps it (null while it is open, and on bookings closed before 26 Dec 2026) */
  outcome: { state: string; outcome_id: number; undo_until: string; deposit_policy: string | null } | null;
  /** the number the patient was given (SS-…), "" when the order has none */
  label: string;
  /** where it stands for the doctor */
  kind: "new" | "confirmed" | "progress" | "done" | "noShow" | "declined" | "canceled";
};

export function lineOf(order: any): any | null {
  const items: any[] = Array.isArray(order?.items) ? order.items : [];
  return items.find((it) => it?.preferences?.appointment) || items[0] || null;
}

/** The length of a booked visit: the reservation's own start and end when the order carries them (orders.get),
 *  else the visit's slot_minutes (the product on the line, or the page's map of product id → minutes), else 60. */
function lengthOf(line: any, lengths?: Record<string, number>): number {
  const r = line?.service_reservation;
  if (r?.requested_start_at && r?.requested_end_at) {
    const from = Date.parse(String(r.requested_start_at).replace(" ", "T") + "Z");
    const to = Date.parse(String(r.requested_end_at).replace(" ", "T") + "Z");
    const n = Math.round((to - from) / 60000);
    if (n > 0 && n <= 24 * 60) return n;
  }
  /* the Layout's booking box writes the length it booked beside the time (appointment.slot_minutes) */
  const booked = Number(line?.preferences?.appointment?.slot_minutes);
  if (booked > 0 && booked <= 24 * 60) return booked;
  const own = Number(line?.product?.outputs?.slot_minutes);
  if (own > 0) return own;
  const known = Number(lengths?.[String(line?.product_id)]);
  return known > 0 ? known : 60;
}

export function toBooking(order: any, lengths?: Record<string, number>): Booking {
  const line = lineOf(order);
  const ap = line?.preferences?.appointment || null;
  const step = (STEPS as readonly string[]).includes(order?.delivery_state) ? (order.delivery_state as Step) : "CheckQueue";
  const rejected = order?.reject ? String(order.reject) : "";
  const canceled = order?.status === "Canceled";
  const outcome = order?.service_outcome && typeof order.service_outcome === "object" && order.service_outcome.state ? order.service_outcome : null;
  let kind: Booking["kind"] = "new";
  if (canceled) kind = "canceled";
  else if (outcome?.state === "CustomerNoShow") kind = "noShow";
  else if (rejected) kind = "declined";
  else if (step === "SentOrder" || step === "ToCustomer") kind = "done";
  else if (step === "OrderConfirm") kind = "confirmed";
  else if (step === "PreparingOrder") kind = "progress";
  const hour = ap ? Number(ap.hour) : -1;
  const minute = ap && Number(ap.minute) > 0 ? Number(ap.minute) : 0;
  return {
    id: Number(order?.id),
    raw: order,
    line,
    date: ap?.date ? String(ap.date) : "",
    hour,
    minute,
    at: ap && hour >= 0 ? (hour % 24) * 60 + minute : -1,
    length: lengthOf(line, lengths),
    timezone: ap?.timezone ? String(ap.timezone) : "",
    step,
    status: String(order?.status || ""),
    rejected,
    canceled,
    outcome,
    label: order?.customer_label ? String(order.customer_label) : "",
    kind,
  };
}

/** Bookings still ahead of the doctor (not declined, canceled, done or a no-show). */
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
    case "noShow":
      return t("dx.vp.st.noShow", "Did not come");
    case "declined":
      return b.rejected === NO_SHOW ? t("dx.vp.st.noShow", "Did not come") : t("dx.vp.st.declined", "Declined");
    default:
      return t("dx.vp.st.canceled", "Canceled");
  }
}

/** Has the visit's day come (in the clinic's own day)? A booking with no time counts as come. */
export function dayHasCome(b: Booking): boolean {
  return !b.date || b.date <= todayIn(b.timezone);
}

/** Has the visit's time begun (in the clinic's own time)? A booking with no time counts as begun. */
export function hasStarted(b: Booking): boolean {
  if (!b.date) return true;
  const today = todayIn(b.timezone);
  if (b.date !== today) return b.date < today;
  return b.at <= nowMinutesIn(b.timezone);
}

/** Can "Visit done" or "Did not come" still be taken back? Selldone gives five minutes (undo_until). */
export function canUndo(b: Booking, now = Date.now()): boolean {
  if (!b.outcome || b.canceled) return false;
  const until = Date.parse(String(b.outcome.undo_until || ""));
  return Number.isFinite(until) && now < until;
}

/**
 * What a doctor can do on a booking now, as the panel offers it:
 *  - confirm: a new booking whose time has not begun;
 *  - done: "Visit done", once the visit's day has come (or on a new booking whose time has begun);
 *  - noShow: "The patient did not come", once the time has begun (Selldone refuses it earlier);
 *  - decline: "I cannot take it", before the time begins;
 *  - undo: taking "Visit done" or "Did not come" back, for five minutes.
 * Selldone closes a confirmed booking in one call (ToCustomer, CustomerNoShow) and a new one after a confirm
 * (checked on the shop 26 Dec 2026).
 */
export function actionsOf(b: Booking): { confirm: boolean; done: boolean; noShow: boolean; decline: boolean; undo: boolean } {
  const fresh = b.kind === "new";
  const held = b.kind === "confirmed" || b.kind === "progress";
  const begun = hasStarted(b);
  return {
    confirm: fresh && !begun,
    done: (held && dayHasCome(b)) || (fresh && begun),
    noShow: (fresh || held) && begun,
    decline: (fresh || b.kind === "confirmed") && !begun,
    undo: (b.kind === "done" || b.kind === "noShow") && canUndo(b),
  };
}

/** Does this booking wait for the doctor: to confirm it, or to say how a visit whose time has begun went? */
export function needsDoctor(b: Booking): boolean {
  if (b.kind === "new") return true;
  return (b.kind === "confirmed" || b.kind === "progress") && hasStarted(b);
}

/** Minutes from midnight as a clock time: 630 → "10:30 AM". */
export function timeWord(minutes: number): string {
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m % 60).padStart(2, "0")}\u00a0${h < 12 ? "AM" : "PM"}`;
}

/** "10:30 – 11:00 AM", "11:45 AM – 12:15 PM" */
export function timeRange(from: number, length: number): string {
  const a = timeWord(from);
  const b = timeWord(from + length);
  const start = a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a;
  return `${start}\u00a0–\u2060\u00a0${b}`;
}

/** "Tue, Dec 29 · 10:30 – 11:00 AM": the visit from its start to its end, in the clinic's own day. */
export function whenOf(b: Booking): string {
  if (!b.date || b.at < 0) return t("dx.vp.noHour", "No time chosen");
  return `${dxDayLabel(b.date)} · ${timeRange(b.at, b.length)}`;
}

/** A booking's place in time, for sorting: its day, then its start. */
export function timeKey(b: Booking): string {
  return (b.date || "9999-99-99") + String(Math.max(0, b.at)).padStart(4, "0");
}

export function hourWord(hour: number): string {
  return dxHourLabel(hour).replace(/ /g, "\u00a0");
}

export function visitType(b: Booking): string {
  const v = b.line?.message?.["visit-type"];
  return typeof v === "string" ? v : "";
}

/** Who booked: the signed-in buyer, else the guest's contact as Selldone shares it with the doctor (the checkout's
 *  name, email and phone; the marketplace allows it). Empty fields are left out. */
export function contactOf(order: any): { name: string; email: string; phone: string; guest: boolean } {
  const pick = (o: any, k: string) => (o && typeof o === "object" && o[k] ? String(o[k]).trim() : "");
  const buyer = order?.buyer && typeof order.buyer === "object" ? order.buyer : null;
  const guest = order?.guest_contact && typeof order.guest_contact === "object" ? order.guest_contact : null;
  const from = buyer || guest;
  return { name: pick(from, "name"), email: pick(from, "email"), phone: pick(from, "phone"), guest: !buyer };
}

/** Who the visit is for: the buyer's or the guest's name, else "Guest patient". */
export function patientName(b: Booking): string {
  return contactOf(b.raw).name || t("dx.vp.guest", "Guest patient");
}

/** Does a booking match what the doctor typed: the patient's booking number (SS-61, or just 61), name, phone or
 *  email, or the doctor's own number of it (VND-62). */
export function matches(b: Booking, typed: string): boolean {
  const q = String(typed || "").trim().toLowerCase();
  if (!q) return true;
  const c = contactOf(b.raw);
  const digits = q.replace(/\D/g, "");
  const hay = [b.label, b.raw?.label, c.name, c.email, c.phone, b.line?.message?.patient].map((x) => String(x || "").toLowerCase());
  if (hay.some((x) => x && x.includes(q))) return true;
  if (digits.length >= 2 && digits.length === q.replace(/[\s()+-]/g, "").length) {
    return [b.label, c.phone].some((x) => String(x || "").replace(/\D/g, "").includes(digits));
  }
  return false;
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
  return Math.floor(nowMinutesIn(timezone) / 60);
}

/** The time of day now, in minutes from midnight, in a time zone. */
export function nowMinutesIn(timezone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: timezone || undefined, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value || 0);
    return (get("hour") % 24) * 60 + get("minute");
  } catch (e) {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
}

/* ――― time zones (the visit product's outputs.timezone, an IANA name such as "America/Chicago") ――― */

/* A browser still names some zones the old way ("Asia/Calcutta"); Selldone takes only today's IANA name
   ("Asia/Kolkata") and answers 422 "must be a valid zone" to the old one (seen on the shop, 26 Dec 2026). */
const ZONE_NOW: Record<string, string> = {
  "Africa/Asmera": "Africa/Asmara",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Mendoza": "America/Argentina/Mendoza",
  "America/Coral_Harbour": "America/Atikokan",
  "America/Godthab": "America/Nuuk",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Louisville": "America/Kentucky/Louisville",
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Atlantic/Faeroe": "Atlantic/Faroe",
  "Europe/Kiev": "Europe/Kyiv",
  "Pacific/Enderbury": "Pacific/Kanton",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "Pacific/Truk": "Pacific/Chuuk",
};

/** Today's name of a zone, when this browser can tell the time in it (else the name as it came). */
export function zoneNow(zone: string): string {
  const now = ZONE_NOW[zone];
  if (!now) return zone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: now }).format();
    return now;
  } catch (e) {
    return zone;
  }
}

/** The zone of the device the panel is open on, "" when the browser does not say. */
export function deviceZone(): string {
  try {
    return zoneNow(new Intl.DateTimeFormat().resolvedOptions().timeZone || "");
  } catch (e) {
    return "";
  }
}

/** "America/Argentina/Buenos_Aires" → "Buenos Aires, Argentina"; "America/Chicago" → "Chicago". */
export function zoneCity(zone: string): string {
  const parts = String(zone || "")
    .split("/")
    .slice(1)
    .map((p) => p.replace(/_/g, " "));
  return parts.length ? parts.reverse().join(", ") : String(zone || "");
}

/** The zone's hours from GMT right now, as people write it: "GMT−6", "GMT+3:30", "GMT". "" when unknown. */
export function zoneOffset(zone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date());
    return (parts.find((p) => p.type === "timeZoneName")?.value || "").replace("-", "−");
  } catch (e) {
    return "";
  }
}

/** The zone's everyday name ("Central Time"), "" when the browser only has the offset or repeats the city. */
export function zoneName(zone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "longGeneric" }).formatToParts(new Date());
    const name = parts.find((p) => p.type === "timeZoneName")?.value || "";
    return /^GMT/.test(name) || name === zoneCity(zone) + " Time" ? "" : name;
  } catch (e) {
    return "";
  }
}

/** "Chicago (GMT−6)"; with the everyday name: "Chicago, Central Time (GMT−6)". */
export function zoneWord(zone: string, named = false): string {
  if (!zone) return "";
  const offset = zoneOffset(zone);
  const name = named ? zoneName(zone) : "";
  return (zone === "UTC" ? "UTC" : zoneCity(zone)) + (name ? ", " + name : "") + (offset && zone !== "UTC" ? " (" + offset + ")" : "");
}

/** Every zone the browser knows, as Selldone's own dashboard lists them (plus UTC), each under its part of the
 *  world and in the order of the alphabet. `keep` is a zone that must be in the list (the one the visit has). */
export function zoneList(keep = ""): { region: string; zones: { id: string; word: string }[] }[] {
  let ids: string[] = [];
  try {
    ids = (Intl as any).supportedValuesOf("timeZone");
  } catch (e) {
    ids = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Dubai", "Asia/Tehran", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  }
  const all = [...new Set([...ids.map(zoneNow), "UTC", keep].filter((z) => z && !/^Etc\//.test(z)))];
  const groups: Record<string, { id: string; word: string }[]> = {};
  for (const id of all) {
    const region = id.includes("/") ? id.split("/")[0] : "UTC";
    (groups[region] = groups[region] || []).push({ id, word: zoneWord(id) });
  }
  return Object.keys(groups)
    .sort((a, b) => (a === "UTC" ? 1 : b === "UTC" ? -1 : a.localeCompare(b)))
    .map((region) => ({ region, zones: groups[region].sort((a, b) => a.word.localeCompare(b.word)) }));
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

/** The length of the visit's times, in minutes: outputs.slot_minutes (15, 20, 30, 45 or 60), 60 when unset. */
export function slotLength(outputs: any): number {
  const n = Number(outputs?.slot_minutes);
  return (SLOT_LENGTHS as readonly number[]).includes(n) ? n : 60;
}

/** The times a patient can pick in a day's open hours, in minutes from midnight. Selldone's own rule: the times
 *  follow one another through hours that are open in a row and start again after a closed hour; a time must end
 *  inside the open hours (hour 24 is midnight at the start of the day). */
export function slotStarts(hours: number[], length: number): number[] {
  const open = new Set((hours || []).map((h) => Number(h) % 24));
  const out: number[] = [];
  let next = 0;
  for (let hour = 0; hour < 24; hour++) {
    const end = (hour + 1) * 60;
    if (!open.has(hour)) {
      next = end;
      continue;
    }
    while (next + length <= end) {
      out.push(next);
      next += length;
    }
  }
  return out;
}

/** The product's open hours of one date ([] when the clinic is closed that day or took it off), the times a
 *  patient can pick in them, and how many patients share one time. */
export function openHours(outputs: any, date: string): { hours: number[]; places: number; length: number; times: number[] } {
  const days = outputs && outputs.type === "APPOINTMENT" && outputs.days ? outputs.days : null;
  const off = Array.isArray(outputs?.disabled) && outputs.disabled.some((d: any) => String(d).slice(0, 10) === date);
  const list = days && !off ? days[weekdayOf(date)] : null;
  const hours = Array.isArray(list) ? list.map(Number).filter((h) => h >= 0 && h < 24).sort((a, b) => a - b) : [];
  const places = Math.max(1, Number(outputs?.capacity?.hourly) || 1);
  const length = slotLength(outputs);
  return { hours, places, length, times: slotStarts(hours, length) };
}

/** How many patients can take the time that starts at `at` (minutes from midnight) on a date: the visit's places
 *  per time, or what the capacity calendar set for that hour or that exact time (0 closes it). */
export function placesAt(outputs: any, date: string, at: number): number {
  const base = Math.max(1, Number(outputs?.capacity?.hourly) || 1);
  const over = outputs?.capacity?.overrides;
  if (!over || typeof over !== "object") return base;
  const hh = String(Math.floor(at / 60) || 24).padStart(2, "0");
  const exact = over[`${date}:${hh}:${String(at % 60).padStart(2, "0")}`];
  const hour = over[`${date}:${hh}`];
  const v = exact != null ? exact : hour;
  return v != null && Number.isFinite(Number(v)) ? Math.max(0, Number(v)) : base;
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

/** A stored date-time ("2026-12-23T21:47:19.000000Z", or UTC written "2026-12-26 10:34:35" as the payout
 *  requests have it) in the reader's own time: "Dec 23, 3:47 PM". */
export function stamp(iso: any): string {
  let raw = typeof iso === "object" && iso?.date ? iso.date : iso;
  if (typeof raw === "string" && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(raw)) raw = raw.replace(" ", "T") + "Z";
  const d = new Date(raw);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
}
