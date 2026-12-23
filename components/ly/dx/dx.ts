/*
 * Reads of a product that is not a visit (kept from the sister Layout for LyProductOverview.vue; Doctorio's own
 * catalogue is the listing, components/ly/dx/dx-data.ts): the line under the name (Selldone's second title) and
 * one value of the product's spec. The shop's data, never written here.
 */

/** The line under a product's name, the shop's own words. */
export function lineOf(p: any): string {
  return String(p?.title_en || "").trim();
}

/** One spec value by any of the given names (the shop's own spec keys), else "". */
export function specOf(p: any, ...keys: string[]): string {
  const spec = p?.spec || {};
  const want = keys.map((k) => k.toLowerCase());
  for (const k of Object.keys(spec)) {
    if (!want.includes(k.toLowerCase())) continue;
    const v = Array.isArray(spec[k]) ? spec[k][0] : spec[k];
    if (v != null && String(v).trim()) return String(v).trim();
  }
  return "";
}
