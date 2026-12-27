/*
 * Doctorio – the directory's data (Selldone's listing module) and the visit's words.
 *
 * A specialist is a listing item; the visit is the SERVICE product named in the item's meta.product_id, with
 * Selldone's native appointment settings. Every call goes through the storefront's own axios instance (it carries
 * the customer token, the guest code and the localization headers) and the official XAPI URL builders
 * (window.XAPI). Nothing about the shop is written here: names, prices, hours and counts are read live.
 */
import { reactive } from "vue";
import {
  getAppointmentDate,
  getServiceClock,
  getServiceTimezone,
} from "@selldone/components-vue/storefront/product/service/service-appointment";
import { t } from "../../kalio/i18n/kalio-i18n";
import { clockIn, sameClock, zoneOffset, zonePlace, zonedInstant } from "./dx-zones";

declare const window: any;

/** Centre points of the "Near" selector (the radius search needs a centre; the list endpoint has no city index). */
export const DX_CITIES = [
  { label: "Austin, TX", lat: 30.2672, lng: -97.7431 },
  { label: "Boston, MA", lat: 42.3601, lng: -71.0589 },
  { label: "Chicago, IL", lat: 41.8781, lng: -87.6298 },
  { label: "Denver, CO", lat: 39.7392, lng: -104.9903 },
  { label: "Houston, TX", lat: 29.7604, lng: -95.3698 },
  { label: "Los Angeles, CA", lat: 34.0522, lng: -118.2437 },
  { label: "Miami, FL", lat: 25.7617, lng: -80.1918 },
  { label: "New York, NY", lat: 40.7128, lng: -74.006 },
  { label: "San Francisco, CA", lat: 37.7749, lng: -122.4194 },
  { label: "Seattle, WA", lat: 47.6062, lng: -122.3321 },
];

const lang = () => (typeof document !== "undefined" && document.documentElement.lang) || undefined;

export function dxMoney(value: any, currency = "USD"): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat(lang(), {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: n % 1 === 0 ? 0 : 2,
    }).format(n);
  } catch {
    return `${n} ${currency || ""}`.trim();
  }
}

export function dxPhoto(item: any, size: number | null = null): string {
  const media = Array.isArray(item?.media) ? item.media.filter((m: any) => m?.type === "image") : [];
  const main = media.find((m: any) => m.is_main) || media[0];
  const path = main?.url || main?.path || "";
  if (!path || /^https?:\/\//i.test(path)) return path;
  // Listing media is stored as a shop file key; the storefront CDN helper turns it into a URL.
  return window.CDN.GET_SHOP_IMAGE_PATH(path, size);
}

/** "Family Medicine Physician · Greenway Family Clinic" → { specialty, clinic } */
export function dxSubtitle(item: any): { specialty: string; clinic: string } {
  const parts = String(item?.subtitle || "")
    .split("·")
    .map((s) => s.trim());
  return {
    specialty: item?.meta?.specialty || parts[0] || "",
    clinic: item?.meta?.clinic || parts[1] || "",
  };
}

/** The description is plain text: a bio paragraph, then a "Services" list. */
export function dxDescription(item: any): { bio: string; services: string[] } {
  const text = String(item?.description || "");
  const [head, ...rest] = text.split(/\n\s*Services\s*\n/i);
  const services = rest
    .join("\n")
    .split("\n")
    .map((l) => l.replace(/^\s*[-•]\s*/, "").trim())
    .filter(Boolean);
  return { bio: head.trim(), services };
}

export function dxItemRoute(item: any) {
  const category = item?.category?.slug || (item?.category_id ? String(item.category_id) : "all");
  const slug = String(item?.slug || "").trim();
  return {
    name: "StorefrontListingItemProfile",
    params: { category, item: slug ? `${slug}-${item.id}` : String(item.id) },
  };
}

export function dxCategoryRoute(category: any) {
  return category ? { name: "StorefrontListing", params: { category: category.slug || String(category.id) } } : { name: "StorefrontListing" };
}

/** The specialist search, optionally with a text query. */
export function dxSearchRoute(q = "") {
  const text = String(q || "").trim();
  return { name: "StorefrontListing", query: text ? { q: text } : {} };
}

export function dxPlace(item: any): string {
  const state = item?.meta?.state || String(item?.address || "").match(/,\s*([A-Z]{2})\s*$/)?.[1];
  return [item?.city, state].filter(Boolean).join(", ");
}

export function dxHours(item: any): { day: string; hours: string }[] {
  const rows = Array.isArray(item?.opening_hours) ? item.opening_hours : [];
  const names: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
  const dayName = (d: string) => {
    const i = names[String(d).toLowerCase().slice(0, 3)];
    if (i == null) return String(d);
    // 4 Jan 1970 was a Sunday
    return new Intl.DateTimeFormat(lang(), { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(1970, 0, 4 + i)));
  };
  return rows
    .filter((r: any) => r?.day)
    .map((r: any) => ({
      day: dayName(r.day),
      hours: r.open && r.close ? `${r.open} – ${r.close}` : t("dx.pf.closed", "Closed"),
    }));
}

//―――――――――――――――――――――― XAPI ――――――――――――――――――――

function unwrap(data: any) {
  if (data?.error) throw new Error(data.error_msg || "Request failed.");
  return data;
}

const cache: Record<string, { ts: number; value: any }> = {};

async function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = cache[key];
  if (hit && Date.now() - hit.ts < ttlMs) return hit.value;
  const value = await load();
  cache[key] = { ts: Date.now(), value };
  return value;
}

export function dxListingInfo(shop: string) {
  return cached(`info:${shop}`, 5 * 60000, async () => {
    const { data } = await window.axios.get(window.XAPI.GET_SHOP_LISTING_INFO(shop));
    return unwrap(data).listing || null;
  });
}

export function dxCategories(shop: string): Promise<any[]> {
  return cached(`cats:${shop}`, 10 * 60000, async () => {
    const { data } = await window.axios.get(window.XAPI.GET_SHOP_LISTING_CATEGORIES(shop), {
      params: { offset: 0, limit: 100 },
    });
    const list = unwrap(data).categories;
    return Array.isArray(list) ? list : [];
  });
}

export function dxBadges(shop: string): Promise<any[]> {
  return cached(`badges:${shop}`, 10 * 60000, async () => {
    const { data } = await window.axios.get(window.XAPI.GET_SHOP_LISTING_ITEM_BADGES(shop));
    const list = unwrap(data).badges;
    return Array.isArray(list) ? list : [];
  });
}

export async function dxItems(shop: string, params: Record<string, any>) {
  const { data } = await window.axios.get(window.XAPI.GET_SHOP_LISTING_ITEMS(shop), { params });
  const body = unwrap(data);
  const items = Array.isArray(body.items) ? body.items : [];
  return { items, total: parseInt(String(body.total ?? items.length), 10) || 0 };
}

/*
  Suggestions and "closest matches" (1.1.12). The directory's text search matches the words as they are typed
  ("tund" finds Tunde Adeyemi, "tunda" finds no one, "carter fam" finds no one although "carter" does), so a slip
  of one letter reads as an empty directory. When the words find no one, shorter spellings are tried, the ones a
  slip usually leaves intact: each word of several (the longest first), then the words without their last letter
  or two, then their first half and their first three letters.
*/
export function dxLooserTerms(q: string): string[] {
  const s = String(q || "").trim().replace(/\s+/g, " ");
  const out: string[] = [];
  const push = (v: string) => {
    const w = v.trim();
    if (w.length < 3 || w.toLowerCase() === s.toLowerCase()) return;
    if (!out.some((o) => o.toLowerCase() === w.toLowerCase())) out.push(w);
  };
  const words = s.split(" ");
  if (words.length > 1) [...words].sort((a, b) => b.length - a.length).forEach(push);
  const base = words.length > 1 ? [...words].sort((a, b) => b.length - a.length)[0] : s;
  push(base.slice(0, -1));
  push(base.slice(0, -2));
  push(base.slice(0, Math.ceil(base.length / 2)));
  push(base.slice(0, 3));
  return out.slice(0, 5);
}

/**
 * The specialists the words find; when they find no one, those of the first looser spelling that finds someone.
 * `term` is the spelling the list is of, `exact` whether it is what was typed. `params` are the search page's
 * own (category, place, filters, sort): they are kept for every spelling tried.
 */
export async function dxSuggest(shop: string, q: string, limit = 6, params: Record<string, any> = {}): Promise<{ items: any[]; total: number; term: string; exact: boolean }> {
  const text = String(q || "").trim();
  const read = (search: string) => dxItems(shop, { offset: 0, limit, media_limit: 1, ...params, search });
  const first = await read(text);
  if (first.items.length || !text) return { ...first, term: text, exact: true };
  const terms = dxLooserTerms(text);
  if (!terms.length) return { ...first, term: text, exact: true };
  /* asked together (a visitor is waiting), read in order: the closest spelling that finds someone wins */
  const tries = await Promise.all(terms.map((w) => read(w).catch(() => ({ items: [] as any[], total: 0 }))));
  const at = tries.findIndex((r) => r.items.length > 0);
  return at < 0 ? { ...first, term: text, exact: true } : { ...tries[at], term: terms[at], exact: false };
}

/**
 * The found specialists with the nearest matches first. The directory answers in its own order and also matches a
 * profile's long description ("dent" finds a physiotherapist whose text says "independent"), so a short list reads
 * better with the name first, then the specialty and the clinic, then the place, then the rest.
 */
export function dxRankHits(items: any[], q: string): any[] {
  const w = String(q || "").trim().toLowerCase();
  if (!w) return items;
  const has = (v: any) => String(v || "").toLowerCase().includes(w);
  const score = (p: any) => (has(p.title) ? 0 : has(p.subtitle) || has(p.category?.title) ? 1 : has(p.address) || has(p.city) ? 2 : 3);
  return items
    .map((p, i) => ({ p, i, s: score(p) }))
    .sort((a, b) => a.s - b.s || a.i - b.i)
    .map((x) => x.p);
}

export async function dxItem(shop: string, id: number | string) {
  const { data } = await window.axios.get(window.XAPI.GET_SHOP_LISTING_ITEM(shop, id));
  return unwrap(data).item || null;
}

export async function dxProduct(shop: string, productId: number | string) {
  const { data } = await window.axios.get(window.XAPI.GET_PRODUCT_INFO(shop, productId));
  return unwrap(data).product || null;
}

/** Live remaining seats per time: { "2026-12-08:09": 2, "2026-12-08:09:30": 2, … } (a time on the hour has no minute) */
export async function dxCapacity(shop: string, productId: number | string, date: string) {
  /* the SDK copy of this Layout (the base's modules) is older than the endpoint: same address as the newer builder */
  const url =
    typeof window.XAPI.GET_PRODUCT_SERVICE_CAPACITY === "function"
      ? window.XAPI.GET_PRODUCT_SERVICE_CAPACITY(shop, productId)
      : window.XAPI.selldone_xapi_url + "/shops/@" + shop + "/products/" + productId + "/service-capacity";
  const { data } = await window.axios.get(url, {
    params: { start: date, end: date },
  });
  return data?.remaining && typeof data.remaining === "object" ? data.remaining : null;
}

/** Key of one time in the service-capacity response: "date:HH" on the hour, "date:HH:MM" otherwise (HH is 01–24). */
export function dxCapacityKey(date: string, slot: number): string {
  const { hour, minute } = dxSlotParts(slot);
  const key = `${date}:${String(hour).padStart(2, "0")}`;
  return minute ? `${key}:${String(minute).padStart(2, "0")}` : key;
}

/** The places the clinic set for one time: the time's own exception, else its hour's, else the default per time. */
export function dxSeats(outputs: any, date: string, slot: number): number {
  const { hour, minute } = dxSlotParts(slot);
  const key = `${date}:${String(hour).padStart(2, "0")}`;
  const over = outputs?.capacity?.overrides;
  return Number(over?.[`${key}:${String(minute).padStart(2, "0")}`] ?? over?.[key] ?? outputs?.capacity?.hourly);
}

//―――――――――――――――――――――― Appointment times (Selldone's slot rule) ――――――――――――――――――――

/*
  A visit can be shorter than an hour (Selldone, 26 Dec 2026). The visit's product says how:

    outputs.slot_minutes         15, 20, 30, 45 or 60 (60 when it is not set)
    outputs.min_notice_minutes   a time closer than this to now cannot be booked
    outputs.max_days_ahead       the last bookable day, counted from today on the clinic's clock (0 = today only)

  outputs.days still holds whole hours per weekday; the times of a day are cut from them: each unbroken run of open
  hours starts a fresh sequence (9, 10, 11 open with 45 minutes gives 9:00, 9:45, 10:30, 11:15; a time never runs
  into a closed hour). The rule below is Selldone's own storefront's (service-appointment.ts: appointmentSlots and
  getAppointmentHours); it is written out here because the base's copy of that helper is from before the slots.

  A time is a decimal hour on the clinic's clock: 10.5 is 10:30, 24 is midnight at the start of the day (the native
  hour 24). A cart or order line keeps it as preferences.appointment = { date, hour, minute } (the minute only for
  a visit shorter than an hour), and the capacity answer names it "date:HH" or "date:HH:MM".
*/
export const DX_SLOT_LENGTHS = [15, 20, 30, 45, 60];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The visit's length in minutes: one of Selldone's five, 60 when the product names none. */
export function dxSlotMinutes(outputs: any): number {
  const n = Number(outputs?.slot_minutes);
  return DX_SLOT_LENGTHS.includes(n) ? n : 60;
}

/** The hour (1–24) and the minute of a time. */
export function dxSlotParts(slot: number): { hour: number; minute: number } {
  const total = Math.round(Number(slot) * 60);
  return { hour: Math.floor(total / 60), minute: ((total % 60) + 60) % 60 };
}

/** The time a line keeps ({ hour, minute }) as a decimal hour. */
export function dxSlotOf(appointment: any): number {
  return Number(appointment?.hour) + (Number(appointment?.minute) || 0) / 60;
}

/** The times cut from a weekday's open hours (1–24), in the day's order from midnight. */
export function dxSlotsOf(hours: any, duration = 60): number[] {
  if (!Array.isArray(hours) || !DX_SLOT_LENGTHS.includes(duration)) return [];
  const open = hours.map(Number);
  const slots: number[] = [];
  let next = 0;
  for (let hour = 0; hour < 24; hour++) {
    const end = (hour + 1) * 60;
    if (!open.includes(hour || 24)) {
      next = end;
      continue;
    }
    while (next + duration <= end) {
      slots.push((Math.floor(next / 60) || 24) + (next % 60) / 60);
      next += duration;
    }
  }
  return slots;
}

/**
 * The times of one day a patient can still book: the weekday's hours cut by the visit's length, without a day off,
 * a day too far ahead, a time that has started or is closer than the notice the clinic asks, and a time the clock
 * change of that day makes missing or double. Whether a place is left is the capacity endpoint's to say.
 */
export function dxDaySlots(outputs: any, day: string, now = Date.now()): number[] {
  const timezone = getServiceTimezone(outputs);
  const date = getAppointmentDate(day);
  if (!timezone || !date) return [];
  if (Array.isArray(outputs.disabled) && outputs.disabled.some((v: any) => getAppointmentDate(typeof v === "string" ? v.slice(0, 10) : v) === date)) return [];
  const clock = getServiceClock(timezone, now);
  if (date < clock.date) return [];
  const ahead = outputs.max_days_ahead;
  if (ahead != null && ahead !== "" && Number.isFinite(Number(ahead)) && Date.parse(date) - Date.parse(clock.date) > Number(ahead) * 86400000) return [];
  const hours = outputs.days?.[WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]];
  if (!Array.isArray(hours)) return [];
  const length = dxSlotMinutes(outputs);
  const notice = Math.max(0, Number(outputs.min_notice_minutes) || 0) * 60000;
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  const local = (instant: number): Record<string, string> => Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, value]));
  const noon = Date.parse(`${date}T12:00:00Z`);
  /* the zone's offsets around this day: one, or two on a day the clocks change */
  const offsets = new Set(
    [-86400000, 0, 86400000].map((delta) => {
      const l = local(noon + delta);
      return Date.UTC(Number(l.year), Number(l.month) - 1, Number(l.day), Number(l.hour), Number(l.minute)) - (noon + delta);
    }),
  );
  const open = (slot: number): boolean => {
    const { hour: h24, minute } = dxSlotParts(slot);
    const hour = h24 % 24;
    const wall = Date.parse(date) + (hour * 60 + minute) * 60000;
    const matches = [...offsets]
      .map((offset) => wall - offset)
      .filter((instant) => {
        const l = local(instant);
        return `${l.year}-${l.month}-${l.day}` === date && Number(l.hour) === hour && Number(l.minute) === minute;
      });
    if (matches.length !== 1 || matches[0] <= now || matches[0] < now + notice) return false;
    if (offsets.size === 1) return true;
    /* a time may end exactly at a clock change, never run across it */
    const last = local(matches[0] + (length - 1) * 60000);
    return Number(last.hour) * 60 + Number(last.minute) === hour * 60 + minute + length - 1;
  };
  return dxSlotsOf(hours, length).filter(open);
}

//―――――――――――――――――――――― The directory, shared by the shell and the pages ――――――――――――――――――――

/** The listing's own title, description and search settings, and its top-level categories (the specialties). */
export const dxDir = reactive({
  shop: "",
  listing: null as any,
  cats: [] as any[],
  ready: false,
  error: "",
});

let dirJob: Promise<void> | null = null;

export function dxLoadDir(shop: string): Promise<void> {
  if (!shop) return Promise.resolve();
  if (dirJob && dxDir.shop === shop) return dirJob;
  dxDir.shop = shop;
  dirJob = Promise.all([dxListingInfo(shop), dxCategories(shop)])
    .then(([listing, cats]) => {
      dxDir.listing = listing;
      dxDir.cats = cats.filter((c: any) => !c.parent_id);
      dxDir.error = "";
    })
    .catch((e: any) => {
      dxDir.error = e?.message || "error";
      dirJob = null;
    })
    .finally(() => {
      dxDir.ready = true;
    });
  return dirJob;
}

/** Three faces of a specialty (the first profiles' portraits), read once per category. */
export function dxFaces(shop: string, categoryId: number | string): Promise<string[]> {
  return cached(`faces:${shop}:${categoryId}`, 10 * 60000, async () => {
    const r = await dxItems(shop, { offset: 0, limit: 3, media_limit: 1, category_id: categoryId, sortBy: "created_at", sortDesc: "false" });
    return r.items.map((i: any) => dxPhoto(i, 128)).filter(Boolean);
  });
}

//―――――――――――――――――――――― Appointment labels ――――――――――――――――――――

/** A time on the clinic's wall clock in words: 10 is "10:00 AM", 10.5 is "10:30 AM" (native hours are 1–24, 24 = midnight). */
export function dxHourLabel(hour: number): string {
  const total = Math.round(Number(hour) * 60);
  const h = ((Math.floor(total / 60) % 24) + 24) % 24;
  const m = ((total % 60) + 60) % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** "10:00 – 11:00 AM", "11:00 AM – 12:00 PM"; with a length in minutes, "10:30 – 11:00 AM" */
export function dxHourRange(hour: number, minutes = 60): string {
  const from = dxHourLabel(hour);
  const to = dxHourLabel(Number(hour) + minutes / 60);
  return from.slice(-2) === to.slice(-2) ? `${from.slice(0, -3)} – ${to}` : `${from} – ${to}`;
}

export function dxDayLabel(date: string): string {
  return new Intl.DateTimeFormat(lang(), {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00Z`));
}

function addDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

//―――――――――――――――――――――― The visit on a cart or order line ――――――――――――――――――――

/** Visit products seen on cart and order lines (a line's own product has no appointment settings). */
export const dxVisits = reactive({ products: {} as Record<string, any> });
const visitJobs: Record<string, boolean> = {};

/** The visit's product with its appointment settings and its form: the line's own, else read once. */
export function dxVisitProduct(line: any, shop?: string): any {
  const own = line?.product;
  if (own?.outputs && Array.isArray(own?.inputs)) return own;
  const id = line?.product_id || own?.id;
  if (!id) return own || null;
  const hit = dxVisits.products[id];
  if (hit) return hit;
  const name = shop || window.$storefront?.name || dxDir.shop;
  if (name && !visitJobs[id]) {
    visitJobs[id] = true;
    dxProduct(name, id)
      .then((p) => {
        if (p) dxVisits.products[id] = p;
      })
      .catch(() => {});
  }
  return own || null;
}

/** True for a line that is a booked visit (a day and an hour). */
export function dxIsVisit(line: any): boolean {
  const ap = line?.preferences?.appointment;
  return !!(ap?.date && Number.isFinite(Number(ap.hour)));
}

/**
 * The booked hour has already started on the clinic's clock. Selldone keeps such a line in the cart and refuses the
 * whole order at submit with a toast that names no line ("Choose a future appointment time."), so the cart says it
 * on the line itself (from Listio's buyer test, 23 Dec 2026).
 */
export function dxVisitPast(line: any, shop?: string): boolean {
  if (!dxIsVisit(line)) return false;
  const ap = line.preferences.appointment;
  try {
    const zone = String(ap.timezone || dxVisitProduct(line, shop)?.outputs?.timezone || "") || undefined;
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (k: string) => parts.find((x) => x.type === k)?.value || "";
    const today = `${get("year")}-${get("month")}-${get("day")}`;
    const day = String(ap.date).slice(0, 10);
    /* the native hour 24 is midnight at the start of the booked day */
    return day < today || (day === today && (Number(ap.hour) % 24) * 60 + (Number(ap.minute) || 0) <= Number(get("hour")) * 60 + Number(get("minute")));
  } catch {
    return false;
  }
}

/**
 * A line's visit shares a whole hour with other patients: it was booked by the hour (the line keeps no minute and
 * the visit is not shorter than an hour) and the clinic takes several patients in that hour. The clinic then
 * confirms the minute, so the patient reads the hour as a window. A visit with a length of its own has its time.
 */
export function dxVisitShared(line: any, shop?: string): boolean {
  const ap = line?.preferences?.appointment;
  if (!ap || ap.minute != null) return false;
  const outputs = dxVisitProduct(line, shop)?.outputs;
  /* Selldone keeps the length the visit was booked with on the line itself (appointment.slot_minutes) */
  const length = DX_SLOT_LENGTHS.includes(Number(ap.slot_minutes)) ? Number(ap.slot_minutes) : dxSlotMinutes(outputs);
  return length === 60 && Number(outputs?.capacity?.hourly) > 1;
}

/**
 * "Tue, Dec 15 · 10:30 AM": the time the patient booked, with its minute. Only an hour that several patients share
 * (dxVisitShared) reads as a window ("10:00 – 11:00 AM").
 */
export function dxVisitWhen(line: any, shop?: string): string {
  if (!dxIsVisit(line)) return "";
  const ap = line.preferences.appointment;
  const hour = dxSlotOf(ap);
  const shared = dxVisitShared(line, shop);
  /* the hours never break inside ("10:00 – 11:00" on one line and "AM" on the next, seen on a 375 px order page):
     a narrow line breaks after the day instead */
  /* a no-break space alone is not enough: a line may still break after a dash, so a word joiner follows it */
  const hours = (shared ? dxHourRange(hour) : dxHourLabel(hour)).replace(/ /g, "\u00a0").replace(/–/g, "–\u2060");
  return `${dxDayLabel(String(ap.date))} · ${hours}`;
}

//―――――――――――――――――――――― The patient's own time (Selldone, 26 Dec 2026) ――――――――――――――――――――
/*
 * A booking can keep the patient's own time zone beside the clinic's: the booking box sends it as
 * preferences.appointment.customer_timezone (when the shop's service_customer_timezone is not off) and the order
 * line returns it on service_reservation.customer_timezone. The visit itself stays on the clinic's clock, which is
 * also what Selldone's own messages name, so every page keeps the clinic's time first and says the patient's own
 * time as a second line when the two clocks differ at that moment.
 */

/** The zone of the clinic's clock for a booked line: the zone the line was booked in, else the visit's own. */
export function dxVisitZone(line: any, shop?: string): string {
  return String(line?.preferences?.appointment?.timezone || line?.service_reservation?.timezone || dxVisitProduct(line, shop)?.outputs?.timezone || "");
}

/**
 * The moment a booked visit starts (epoch ms; NaN when it cannot be told): the reservation's own start when the
 * order line carries it (Selldone writes it in UTC, "2026-12-29 17:00:00"), else the booked clock time in the
 * clinic's zone.
 */
export function dxVisitInstant(line: any, shop?: string): number {
  const raw = line?.service_reservation?.requested_start_at;
  if (raw) {
    const text = String(raw).replace(" ", "T");
    const at = Date.parse(/[zZ]$|[+-]\d\d:?\d\d$/.test(text) ? text : text + "Z");
    if (Number.isFinite(at)) return at;
  }
  if (!dxIsVisit(line)) return NaN;
  const ap = line.preferences.appointment;
  const zone = dxVisitZone(line, shop);
  /* the native hour 24 is midnight at the start of the booked day */
  return zone ? zonedInstant(String(ap.date), (Number(ap.hour) % 24) * 60 + (Number(ap.minute) || 0), zone) : NaN;
}

/** The patient's own zone kept with a booked line; "" when none is kept, or when it reads the clinic's clock at
 *  the visit (then there is nothing to add). */
export function dxVisitYourZone(line: any, shop?: string): string {
  const zone = String(line?.service_reservation?.customer_timezone || line?.preferences?.appointment?.customer_timezone || "");
  if (!zone) return "";
  const at = dxVisitInstant(line, shop);
  const clinic = dxVisitZone(line, shop);
  if (!Number.isFinite(at) || !clinic) return "";
  try {
    return sameClock(zone, clinic, at) ? "" : zone;
  } catch {
    return "";
  }
}

/** A moment on a zone's clock, in the words of dxVisitWhen: "Tue, Dec 29 · 6:00 PM" (a shared hour as a window). */
export function dxWhenIn(at: number, zone: string, shared = false): string {
  if (!Number.isFinite(at) || !zone) return "";
  try {
    const c = clockIn(at, zone);
    const hours = (shared ? dxHourRange(c.minutes / 60) : dxHourLabel(c.minutes / 60)).replace(/ /g, "\u00a0").replace(/–/g, "–\u2060");
    return `${dxDayLabel(c.date)} · ${hours}`;
  } catch {
    return "";
  }
}

/** "Your time: Tue, Dec 29 · 6:00 PM (Berlin, GMT+1)"; "" when the booking keeps no zone of the patient's that
 *  differs from the clinic's. One line for the cart, the checkout, the visit's page and My visits. */
export function dxVisitYourLine(line: any, shop?: string): string {
  const zone = dxVisitYourZone(line, shop);
  if (!zone) return "";
  const at = dxVisitInstant(line, shop);
  const when = dxWhenIn(at, zone, dxVisitShared(line, shop));
  if (!when) return "";
  const offset = zoneOffset(zone, at);
  return t("dx.my.line", "Your time: {when} ({zone})", { when, zone: zonePlace(zone) + (offset ? ", " + offset : "") });
}

/** "Los Angeles (GMT−8)": the clinic's clock of a booked line in words, for the note under a visit's time. */
export function dxVisitZoneWord(line: any, shop?: string): string {
  const zone = dxVisitZone(line, shop);
  if (!zone) return "";
  const at = dxVisitInstant(line, shop);
  const offset = zoneOffset(zone, Number.isFinite(at) ? at : Date.now());
  return zonePlace(zone) + (offset ? " (" + offset + ")" : "");
}

/**
 * A calendar file (.ics) for a booked visit, with its real moment, so the patient's own calendar shows it on their
 * own clock. "" when the moment is not known. The end is the reservation's own end, else the visit's length.
 */
export function dxVisitCalendar(line: any, opts: { shop?: string; title: string; note?: string; url?: string }): string {
  const from = dxVisitInstant(line, opts.shop);
  if (!Number.isFinite(from)) return "";
  const ap = line?.preferences?.appointment || {};
  const rawEnd = line?.service_reservation?.requested_end_at;
  let to = rawEnd ? Date.parse(String(rawEnd).replace(" ", "T") + "Z") : NaN;
  if (!Number.isFinite(to) || to <= from) {
    const length = DX_SLOT_LENGTHS.includes(Number(ap.slot_minutes)) ? Number(ap.slot_minutes) : dxSlotMinutes(dxVisitProduct(line, opts.shop)?.outputs);
    to = from + length * 60000;
  }
  const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (v: string) => String(v || "").replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Doctorio//Visit//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:visit-${line?.id || from}@${typeof location !== "undefined" ? location.hostname : "doctorio"}`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(from)}`,
    `DTEND:${stamp(to)}`,
    `SUMMARY:${esc(opts.title)}`,
    ...(opts.note ? [`DESCRIPTION:${esc(opts.note)}`] : []),
    ...(opts.url ? [`URL:${opts.url}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

//―――――――――――――――――――――― Where a booking stands, from the doctor's own steps ――――――――――――――――――――

/** The doctor's steps Selldone puts on each line of the patient's order (items[].vendor_service_state). */
const DX_VENDOR_STEPS: Record<string, number> = { CheckQueue: 0, OrderConfirm: 1, PreparingOrder: 2, ToCustomer: 3 };
const DX_VENDOR_ENDS: Record<string, "noShow" | "rejected" | "canceled"> = { CustomerNoShow: "noShow", Rejected: "rejected", Canceled: "canceled" };

export type DxStage = {
  /** 0 booked · 1 confirmed · 2 in progress · 3 completed */
  step: number;
  /** the doctor closed it another way: the patient did not come, the doctor could not take it, it was cancelled */
  ended: "" | "noShow" | "rejected" | "canceled";
  /** read from the doctor's own steps (false: only the order's own state was known) */
  fromDoctor: boolean;
};

/**
 * Where a booked visit stands for the patient. In a marketplace the doctor works on the vendor's own order and the
 * patient's order keeps its first state (seen on the shop: delivery_state stays "CheckQueue" whatever the doctor
 * presses); since Selldone's update of 26 Dec 2026 each line of the patient's order carries the doctor's step as
 * vendor_service_state (CheckQueue, OrderConfirm, PreparingOrder, ToCustomer, CustomerNoShow, Rejected, Canceled;
 * read on the shop 27 Dec 2026, also on the rows of the order list). With several visits in one booking the page
 * shows the least advanced one; a booking is "ended" only when every visit ended the same way. Without that field
 * (a shop that is not a marketplace, an order from before the update) the order's own delivery_state is read.
 */
export function dxVisitStage(order: any): DxStage {
  const own = Math.max(0, ["CheckQueue", "OrderConfirm", "PreparingOrder", "ToCustomer"].indexOf(String(order?.delivery_state || "")));
  const states: string[] = (Array.isArray(order?.items) ? order.items : []).map((it: any) => String(it?.vendor_service_state || "")).filter((x: string) => x in DX_VENDOR_STEPS || x in DX_VENDOR_ENDS);
  if (!states.length) return { step: order?.delivery_state === "SentOrder" ? 3 : own, ended: "", fromDoctor: false };
  if (order?.delivery_state === "ToCustomer" || order?.delivery_at) return { step: 3, ended: "", fromDoctor: true };
  const ends = states.map((x) => DX_VENDOR_ENDS[x] || "");
  if (ends.every(Boolean)) return { step: 0, ended: ends.every((e) => e === ends[0]) ? ends[0] : "canceled", fromDoctor: true };
  /* the visits still on: the least advanced of them */
  const steps = states.filter((x) => x in DX_VENDOR_STEPS).map((x) => DX_VENDOR_STEPS[x]);
  return { step: Math.min(...steps), ended: "", fromDoctor: true };
}

/**
 * The time the clinic itself recorded on the line (Selldone's service_item.reserved_at, set by the seller in the
 * order's service panel), in the clinic's time zone: "Sat, Dec 26 · 10:30 AM". "" when none is recorded, or when it
 * is exactly the start of the hour that was booked: Selldone writes the booked hour there itself when the clinic
 * prices a line that holds a capacity reservation, and does not take another time for it (seen on a real order,
 * 23 Dec 2026), so that value is not a time the clinic chose.
 */
export function dxClinicTime(line: any, shop?: string): string {
  if (!dxIsVisit(line)) return "";
  const raw = line?.service_item?.reserved_at;
  if (!raw) return "";
  const at = new Date(typeof raw === "object" && raw.date ? raw.date : raw);
  if (isNaN(at.getTime())) return "";
  const ap = line.preferences.appointment;
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: String(ap.timezone || "") || undefined,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(at);
  } catch {
    return "";
  }
  const part = (k: string) => parts.find((p) => p.type === k)?.value || "";
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  const hour = Number(part("hour")) % 24;
  const minute = Number(part("minute"));
  if (date === String(ap.date) && hour === Number(ap.hour) % 24 && minute === (Number(ap.minute) || 0)) return "";
  return `${dxDayLabel(date)} · ${dxHourLabel(hour + minute / 60)}`;
}

/** The patient's answers saved with the line (the visit's own form): [{ k: "Visit type", v: "Video" }, …]. */
/**
 * Where the checkout's "A note for the clinic" is kept so the doctor can read it: one more answer on the visit's own
 * line (the basket item's message, Selldone's store for a service's answers). Selldone gives a vendor the line's
 * answers, never the order's receiver note (receiver_info.message is the shop owner's alone; checked on the shop,
 * 27 Dec 2026: a note saved there did not appear anywhere in the doctor's order). A visit whose own form already
 * has a field called "note" keeps that field: the checkout's note is then not written over it.
 */
export const DX_NOTE_KEY = "note";

/** Does the visit's own form ask a question stored under the note's key? */
export function dxNoteIsField(product: any): boolean {
  return (Array.isArray(product?.inputs) ? product.inputs : []).some((i: any) => String(i?.name || "") === DX_NOTE_KEY);
}

/** The patient's checkout note kept on a visit's line ("" when there is none, or when the key is the form's own). */
export function dxVisitNote(line: any, shop?: string): string {
  const msg = line?.message;
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return "";
  if (dxNoteIsField(dxVisitProduct(line, shop) || line?.product)) return "";
  return typeof msg[DX_NOTE_KEY] === "string" ? msg[DX_NOTE_KEY].trim() : "";
}

export function dxVisitAnswers(line: any, shop?: string): { k: string; v: string }[] {
  const msg = line?.message;
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return [];
  const product = dxVisitProduct(line, shop);
  const inputs = Array.isArray(product?.inputs) ? product.inputs : [];
  const rows: { k: string; v: string }[] = [];
  const say = (v: any): string => {
    if (v === true) return t("dx.bk.yes", "Yes");
    if (v === false) return t("dx.bk.no", "No");
    if (Array.isArray(v)) return v.map(String).join(", ");
    return String(v ?? "").trim();
  };
  const seen = new Set<string>();
  for (const i of inputs) {
    const name = String(i?.name || "");
    if (!name || !(name in msg) || i.type === "file") continue;
    seen.add(name);
    const v = say(msg[name]);
    if (v) rows.push({ k: String(i.title || name), v });
  }
  /* answers whose field the clinic has since removed still belong to the visit */
  for (const [k, raw] of Object.entries(msg)) {
    if (seen.has(k) || k === DX_NOTE_KEY || (raw && typeof raw === "object" && !Array.isArray(raw))) continue;
    const v = say(raw);
    if (v && !inputs.length) rows.push({ k, v });
  }
  /* the note the patient wrote for the clinic at checkout (kept with the visit, see DX_NOTE_KEY) */
  const note = dxVisitNote(line, shop);
  if (note) rows.push({ k: t("dx.co.noteK", "Your note for the clinic"), v: note });
  return rows;
}

/** The answer of the visit's "Visit type" field on a line ("" when the specialist offers one type only). */
export function dxVisitType(line: any, shop?: string): string {
  const rows = dxVisitAnswers(line, shop);
  const hit = rows.find((r) => /visit\s*type/i.test(r.k));
  return hit ? hit.v : "";
}

//―――――――――――――――――――――― Booking deposit ――――――――――――――――――――

/*
  A visit can be booked with a deposit: the visit's offer price (what the cart charges at checkout) is lower than the
  fee on the specialist's profile, and the clinic bills the rest afterwards (the order's bills). A cart or order line
  knows the product, not the profile, so the booking box (which knows both prices) keeps a small note in the line's
  preferences, next to the appointment:

    preferences.dx_deposit = { fee, currency, unit, item }

  Selldone stores a line's preferences as they are sent and the line keeps them when the cart becomes an order.
  Nothing is added when the full fee is charged at booking.
*/
export const DX_DEPOSIT_KEY = "dx_deposit";

/* mode "agreed" (1.1.10): the line was booked as a request whose fee the clinic sets. The product's pricing mode can
   change after the order (a shop that later takes deposits online), so an order line carries its own mode. */
export type DxDepositNote = { fee: number; currency: string; unit: string; item: number | null; mode?: "agreed" };

/** What a booking of this visit charges: the vendor's offer for the product itself (marketplace), else the product. */
export function dxOffer(product: any): { price: number; currency: string } | null {
  if (!product) return null;
  const offers = Array.isArray(product.vendor_products) ? product.vendor_products : [];
  const offer = offers.find((o: any) => !o.variant_id) || offers[0] || null;
  const price = Number(offer?.price ?? product.price);
  if (!Number.isFinite(price)) return null;
  return { price, currency: String(offer?.currency || product.currency || "") };
}

/** Deposit mode: what is due at booking is lower than the profile's fee (same currency). */
export function dxIsDeposit(due: any, fee: any, dueCurrency = "", feeCurrency = ""): boolean {
  const d = Number(due);
  const f = Number(fee);
  if (dueCurrency && feeCurrency && dueCurrency !== feeCurrency) return false;
  return Number.isFinite(d) && Number.isFinite(f) && d >= 0 && f > 0 && d < f;
}

/**
 * A visit whose fee the clinic sets after the request (1.1.7): Selldone's pricing mode of the product is not FIX
 * (AGREEMENT, ESTIMATION, BID). Checkout charges nothing for a cart with such a line: Selldone takes the cart as a
 * request (the order is created with price 0 and holds the time), the clinic then sets the price on the order line
 * (service_item.price) and the order waits for that amount. Seen on a real order of this shop (SS-24, 23 Dec 2026).
 * The product's own price is not charged, so it is never shown as an amount due.
 */
export function dxIsAgreed(product: any): boolean {
  const p = product?.pricing;
  return typeof p === "string" && p !== "" && p !== "FIX";
}

/** An ORDER line booked as a request: the mode the booking kept with it, else the product's pricing as it is now. */
export function dxLineAgreed(line: any): boolean {
  return line?.preferences?.[DX_DEPOSIT_KEY]?.mode === "agreed" || dxIsAgreed(line?.product);
}

/**
 * Book now, pay the clinic (1.1.11). The directories people know work this way: the patient books for free and pays the practice
 * directly; an online payment is the clinic's
 * option), so a visit booked without a payment is worded as a booking with its fee paid to the clinic, never as a
 * request whose fee is still open. The three words on a line: at the clinic, or, for a video visit, to the clinic
 * directly.
 */
export function dxPayWhere(visitType = ""): string {
  return /video|online|tele|remote|phone/i.test(String(visitType)) ? t("dx.pc.direct", "Pay the clinic directly") : t("dx.pc.at", "Pay at the clinic");
}

/** The fee an order line of such a visit was booked at (the profile's fee kept with the line, times its count), or null. */
export function dxLineExpected(line: any): number | null {
  const n = dxLineNote(line);
  return n ? n.fee * (Number(line?.count) || 1) : null;
}

/** An order line of such a visit that the clinic has not priced yet. */
export function dxAwaitsFee(line: any): boolean {
  return dxLineAgreed(line) && line?.service_item?.price == null;
}

/** An order that still waits for the clinic's fee: nothing paid yet, and a line the clinic has not priced. */
export function dxOrderAwaitsFee(basket: any): boolean {
  return basket?.status === "Reserved" && !basket?.payment && (basket?.items || []).some(dxAwaitsFee);
}

/**
 * An order placed as a request (its fee is the clinic's to set, and it is paid through the clinic's bills, never by
 * a payment of the order itself): a line says so, or (an order from before lines kept their mode) Selldone holds no
 * payment for the order while the clinic has priced a line or the order still has no price.
 */
export function dxOrderAgreed(basket: any): boolean {
  const lines = Array.isArray(basket?.items) ? basket.items : [];
  if (lines.some(dxLineAgreed)) return true;
  if (!basket?.id || basket?.payment || (basket?.gift_cards || []).length) return false;
  if (basket.status !== "Reserved" && basket.status !== "Payed") return false;
  return lines.some((l: any) => l?.service_item?.price != null) || (basket.status === "Reserved" && !(Number(basket.price) > 0));
}

/** The note the booking kept with a line as it was sent (the fee the profile showed, its unit, the profile), or null. */
export function dxLineNote(line: any): DxDepositNote | null {
  const n = line?.preferences?.[DX_DEPOSIT_KEY];
  if (!n || typeof n !== "object" || Array.isArray(n)) return null;
  const fee = Number(n.fee);
  if (!Number.isFinite(fee) || fee <= 0) return null;
  const note: DxDepositNote = { fee, currency: String(n.currency || line.currency || ""), unit: String(n.unit || ""), item: Number(n.item) || null };
  if (n.mode === "agreed") note.mode = "agreed";
  return note;
}

/**
 * The note the booking kept with a cart or order line, or null. The line's own price has the last word: a line
 * whose price is no longer under the fee kept at booking is not a deposit. A visit whose fee the clinic sets is
 * never a deposit (nothing is charged at booking). `order`: the line is an order's, so the mode its booking kept
 * counts too (in a cart only the product's pricing as it is now decides what checkout charges).
 */
export function dxDepositNote(line: any, order = false): DxDepositNote | null {
  if (order ? dxLineAgreed(line) : dxIsAgreed(line?.product)) return null;
  const n = line?.preferences?.[DX_DEPOSIT_KEY];
  if (!n || typeof n !== "object" || Array.isArray(n)) return null;
  const currency = String(n.currency || line.currency || "");
  if (!dxIsDeposit(line.price, n.fee, String(line.currency || ""), currency)) return null;
  return { fee: Number(n.fee), currency, unit: String(n.unit || ""), item: Number(n.item) || null };
}

/** Which of these lines were booked with a deposit: all of them, some, or none. */
export function dxDepositLines(lines: any[], order = false): "all" | "some" | "none" {
  const list = Array.isArray(lines) ? lines : [];
  const n = list.filter((it) => !!dxDepositNote(it, order)).length;
  return !n ? "none" : n === list.length ? "all" : "some";
}

/**
 * The profile (listing item) that points at a visit product, or null. The listing has no lookup by product, so:
 * the item the visitor came from (`hint`), else the items found by the product's title; a candidate counts only
 * when its own meta.product_id is this product.
 */
export function dxProfileOfProduct(shop: string, product: any, hint: number | string | null = null): Promise<any | null> {
  const id = Number(product?.id);
  const title = String(product?.title || "").trim();
  if (!shop || !id) return Promise.resolve(null);
  return cached(`profile-of:${shop}:${id}`, 10 * 60000, async () => {
    const points = (item: any) => Number(item?.meta?.product_id) === id;
    if (hint) {
      const item = await dxItem(shop, hint).catch(() => null);
      if (points(item)) return item;
    }
    if (!title) return null;
    const found = await dxItems(shop, { offset: 0, limit: 5, search: title });
    for (const candidate of found.items) {
      if (hint && String(candidate.id) === String(hint)) continue;
      const item = await dxItem(shop, candidate.id).catch(() => null);
      if (points(item)) return item;
    }
    return null;
  });
}

//―――――――――――――――――――――― How a visit is confirmed, and the reservation's own state ――――――――――――――――――――

/*
  Selldone confirms a reservation of a capacity-tracked service automatically or after the seller's manual review:
  the product says which (outputs.capacity.approval: "automatic" | "manual"). From the moment checkout accepts the
  order, each order line carries its reservation:

    line.service_reservation = { status, approval, timezone, requested_start_at, requested_end_at, quantity }

  with status "held" (held for payment), "pending" (awaiting the seller's confirmation), "confirmed" or "released"
  (cancelled). A service that does not track capacity has neither, and nothing is said about it.
*/

/** How a booking of this visit is confirmed: "automatic", "manual", or "" when the service does not track capacity. */
export function dxApproval(product: any): "automatic" | "manual" | "" {
  const capacity = product?.outputs?.capacity;
  if (!capacity || typeof capacity !== "object" || capacity.hourly == null) return "";
  return capacity.approval === "manual" ? "manual" : capacity.approval === "automatic" ? "automatic" : "";
}

/** The one short line of the booking box and the cart: how this visit is confirmed ("" when nothing is known). */
export function dxApprovalLine(product: any): string {
  const how = dxApproval(product);
  if (how === "automatic") return t("dx.rs.autoLine", "This time is reserved for you as soon as the booking is placed.");
  if (how === "manual") return t("dx.rs.manualLine", "The clinic reviews the request and confirms the time.");
  return "";
}

/** The same line for a cart line (its visit's product, read once when the line's own copy has no settings). */
export function dxLineApprovalLine(line: any, shop?: string): string {
  return dxIsVisit(line) ? dxApprovalLine(dxVisitProduct(line, shop)) : "";
}

/** One note for a whole cart (the drawer, the checkout's receipt): how its visits are confirmed ("" when unknown). */
export function dxCartApprovalNote(lines: any[], shop?: string): string {
  const kinds = new Set((Array.isArray(lines) ? lines : []).filter(dxIsVisit).map((it) => dxApproval(dxVisitProduct(it, shop))).filter(Boolean));
  if (kinds.size > 1) return t("dx.rs.mixedLine", "Some times are reserved as soon as the booking is placed; for the others the clinic reviews the request first.");
  if (kinds.has("automatic")) return t("dx.rs.autoLine", "This time is reserved for you as soon as the booking is placed.");
  if (kinds.has("manual")) return t("dx.rs.manualLine", "The clinic reviews the request and confirms the time.");
  return "";
}

export type DxReservation = { key: "held" | "pending" | "confirmed" | "released"; tone: "wait" | "busy" | "ok" | "off"; icon: string; word: string; note: string };

/** The reservation of an order line in patient words, or null when the line carries none. */
export function dxReservation(line: any): DxReservation | null {
  const r = line?.service_reservation;
  if (!r || typeof r !== "object") return null;
  switch (r.status) {
    case "held":
      return { key: "held", tone: "wait", icon: "clock", word: t("dx.rs.held", "Time held, payment pending"), note: t("dx.rs.heldP", "The time is held for you while the payment is pending.") };
    case "pending":
      return { key: "pending", tone: "busy", icon: "clock", word: t("dx.rs.pending", "Waiting for the clinic’s confirmation"), note: t("dx.rs.pendingP", "The clinic reviews the request and confirms the time.") };
    case "confirmed":
      return { key: "confirmed", tone: "ok", icon: "check", word: t("dx.rs.confirmed", "Time confirmed"), note: "" };
    case "released":
      return { key: "released", tone: "off", icon: "close", word: t("dx.rs.released", "Cancelled, time released"), note: t("dx.rs.releasedP", "This visit will not take place: its time was released.") };
    default:
      return null;
  }
}

/** True when the order has reservations and every one of them was released (the visits will not take place). */
export function dxAllReleased(order: any): boolean {
  const list = (order?.items || []).map((it: any) => it?.service_reservation?.status).filter(Boolean);
  return list.length > 0 && list.every((st: string) => st === "released");
}

//―――――――――――――――――――――― Next opening (search results) ――――――――――――――――――――

/** Run at most `max` jobs at once: a results page asks for one opening per card. */
function limiter(max: number) {
  let active = 0;
  const waiting: (() => void)[] = [];
  return async function run<T>(job: () => Promise<T>): Promise<T> {
    // A finished job hands its seat to the next waiter, so `active` never exceeds `max`.
    if (active >= max) await new Promise<void>((resolve) => waiting.push(resolve));
    else active++;
    try {
      return await job();
    } finally {
      const next = waiting.shift();
      if (next) next();
      else active--;
    }
  };
}

const openingQueue = limiter(3);
const OPENING_DAYS = 21;
const OPENING_LIVE_CHECKS = 2;

export type DxOpening = { state: "open"; date: string; hour: number; offset: number; shared: boolean } | { state: "full" } | { state: "off" };

/**
 * First bookable time of a specialist, for the search results (`hour` is a decimal hour: 10.5 is 10:30).
 *
 * The profile names its visit (meta.product_id); the visit's schedule decides which times exist and
 * the service-capacity endpoint says whether seats are left. Only the first days that have hours are
 * checked live; after that the schedule is trusted (the booking step re-checks with the server).
 */
export function dxNextOpening(shop: string, itemId: number | string, marketplace: boolean): Promise<DxOpening> {
  return cached(`next:${shop}:${itemId}`, 5 * 60000, () =>
    openingQueue(async (): Promise<DxOpening> => {
      const item = await dxItem(shop, itemId);
      const productId = item?.meta?.product_id;
      if (!productId) return { state: "off" };

      const product = await dxProduct(shop, productId);
      const outputs = product?.outputs;
      const timezone = getServiceTimezone(outputs);
      if (!product || product.type !== "SERVICE" || !timezone || !outputs?.days) return { state: "off" };
      // In a marketplace a visit without a vendor offer cannot be booked.
      if (marketplace && !(Array.isArray(product.vendor_products) && product.vendor_products.length)) {
        return { state: "off" };
      }

      const now = Date.now();
      const today = getServiceClock(timezone, now).date;
      const hourly = outputs.capacity?.hourly != null;
      let liveChecks = 0;

      for (let i = 0; i < OPENING_DAYS; i++) {
        const date = addDays(today, i);
        const hours = dxDaySlots(outputs, date, now);
        if (!hours.length) continue;

        let hour: number | undefined = hours[0];
        if (hourly && liveChecks < OPENING_LIVE_CHECKS) {
          liveChecks++;
          const remaining = await dxCapacity(shop, productId, date).catch(() => null);
          if (remaining) hour = hours.find((h: number) => Number(remaining[dxCapacityKey(date, h)] ?? 0) >= 1);
        }
        if (hour == null) continue;

        return { state: "open", date, hour, offset: i, shared: dxSlotMinutes(outputs) === 60 && Number(outputs.capacity?.hourly) > 1 };
      }
      return { state: "full" };
    }),
  );
}

/** "Today, 10:00 AM" · "Tomorrow, 9:00 AM" · "Tue, Dec 15, 2:00 PM" */
export function dxOpeningLabel(o: DxOpening | null): string {
  if (!o || o.state !== "open") return "";
  const day = o.offset === 0 ? t("dx.card.today", "Today") : o.offset === 1 ? t("dx.card.tomorrow", "Tomorrow") : dxDayLabel(o.date);
  return `${day}, ${dxHourLabel(o.hour)}`;
}
