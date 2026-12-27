/*
 * Doctorio – time zones, for the booking box, the visit's pages and the specialist panel.
 *
 * A visit has the clinic's zone (the product's outputs.timezone, an IANA name such as "America/Chicago"; a booked
 * line keeps the zone it was booked in as preferences.appointment.timezone). Since Selldone's update of 26 Dec 2026
 * a booking can also keep the patient's own zone (preferences.appointment.customer_timezone, returned on the order
 * line's service_reservation.customer_timezone) when the shop allows it (shop.service_customer_timezone).
 *
 * Selldone takes only today's IANA names: "Asia/Calcutta" answers 422 "must be a valid zone" for the product's zone
 * and for the customer's (seen on the shop, 26 and 27 Dec 2026), while a browser still names some zones the old
 * way. Every name a Chromium browser lists is, after the renames below, in Selldone's own list (its public
 * SERVICE_TIMEZONES; compared 27 Dec 2026).
 */
import { t } from "../../kalio/i18n/kalio-i18n";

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

/** The zone of the device the page is open on, "" when the browser does not say. */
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

/** The city alone, for a short label beside a time: "Buenos Aires", "Chicago", "UTC". */
export function zonePlace(zone: string): string {
  const last = String(zone || "").split("/").pop() || "";
  return last.replace(/_/g, " ");
}

/** The zone's hours from GMT at a moment (now by default), as people write it: "GMT−6", "GMT+3:30". "" when unknown. */
export function zoneOffset(zone: string, at: number | Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" }).formatToParts(new Date(at));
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

let known: Set<string> | null = null;

/** The ids this browser lists, by today's names, plus UTC. */
function zoneIds(): string[] {
  let ids: string[] = [];
  try {
    ids = (Intl as any).supportedValuesOf("timeZone");
  } catch (e) {
    ids = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Asia/Dubai", "Asia/Tehran", "Asia/Kolkata", "Asia/Tokyo", "Australia/Sydney"];
  }
  return [...new Set([...ids.map(zoneNow), "UTC"].filter((z) => z && !/^Etc\//.test(z)))];
}

/** A zone name that can be sent to Selldone: one of the browser's own list by today's names (see the file's note). */
export function zoneKnown(zone: string): boolean {
  if (!zone) return false;
  if (!known) known = new Set(zoneIds());
  return known.has(zone);
}

/** Every zone the browser knows, as Selldone's own dashboard lists them (plus UTC), each under its part of the
 *  world and in the order of the alphabet. `keep` is a zone that must be in the list (the one already saved). */
export function zoneList(keep = ""): { region: string; zones: { id: string; word: string }[] }[] {
  const all = [...new Set([...zoneIds(), keep].filter(Boolean))];
  const groups: Record<string, { id: string; word: string }[]> = {};
  for (const id of all) {
    const region = id.includes("/") ? id.split("/")[0] : "UTC";
    (groups[region] = groups[region] || []).push({ id, word: zoneWord(id) });
  }
  return Object.keys(groups)
    .sort((a, b) => (a === "UTC" ? 1 : b === "UTC" ? -1 : a.localeCompare(b)))
    .map((region) => ({ region, zones: groups[region].sort((a, b) => a.word.localeCompare(b.word)) }));
}

/** The part of the world a zone name starts with, in words. */
export function zoneRegionWord(region: string): string {
  switch (region) {
    case "Africa":
      return t("dx.vp.h.rgAfrica", "Africa");
    case "America":
      return t("dx.vp.h.rgAmerica", "Americas");
    case "Antarctica":
      return t("dx.vp.h.rgAntarctica", "Antarctica");
    case "Arctic":
      return t("dx.vp.h.rgArctic", "Arctic");
    case "Asia":
      return t("dx.vp.h.rgAsia", "Asia");
    case "Atlantic":
      return t("dx.vp.h.rgAtlantic", "Atlantic Ocean");
    case "Australia":
      return t("dx.vp.h.rgAustralia", "Australia");
    case "Europe":
      return t("dx.vp.h.rgEurope", "Europe");
    case "Indian":
      return t("dx.vp.h.rgIndian", "Indian Ocean");
    case "Pacific":
      return t("dx.vp.h.rgPacific", "Pacific Ocean");
    default:
      return t("dx.vp.h.rgOther", "Other");
  }
}

//―――――――――――――――――――――― A clock time in a zone ⇄ a moment ――――――――――――――――――――

/** A moment as the wall clock of a zone reads it: its day (YYYY-MM-DD) and its minutes from midnight. */
export function clockIn(at: number | Date, zone: string): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone || undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(at));
  const get = (k: string) => parts.find((p) => p.type === k)?.value || "";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}

/** The moment (epoch ms) at which a zone's wall clock reads `minutes` from midnight on `date`. NaN when the zone is
 *  not known to the browser. The zone's offset is read at the moment itself, so a day with a clock change is right. */
export function zonedInstant(date: string, minutes: number, zone: string): number {
  const [y, m, d] = String(date).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return NaN;
  const wall = Date.UTC(y, m - 1, d, 0, Math.round(minutes));
  try {
    const shift = (at: number) => {
      const c = clockIn(at, zone);
      const [cy, cm, cd] = c.date.split("-").map(Number);
      return Date.UTC(cy, cm - 1, cd, 0, c.minutes) - at;
    };
    const first = wall - shift(wall);
    return wall - shift(first);
  } catch (e) {
    return NaN;
  }
}

/** Do two zones read the same clock at a moment (so nothing needs to be said about a second zone)? */
export function sameClock(a: string, b: string, at: number | Date = new Date()): boolean {
  if (!a || !b || a === b) return true;
  try {
    const x = clockIn(at, a);
    const y = clockIn(at, b);
    return x.date === y.date && x.minutes === y.minutes;
  } catch (e) {
    return true;
  }
}
