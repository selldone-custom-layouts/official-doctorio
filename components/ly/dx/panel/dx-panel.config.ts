/*
 * Doctorio – the specialist panel's settings.
 *
 * clientId is the shop's public dashboard OAuth client ("Doctorio specialist panel", bound to the shop, PKCE, no
 * secret; redirect addresses: the live domain's /panel/callback and the dev server's). It is public by design: it
 * names the app on Selldone's sign-in page and grants nothing without the vendor's own sign-in. Another shop that
 * uses this Layout makes its own client and puts its id here; with no id the panel explains that sign-in is not
 * set up and links to Selldone's own vendor panel.
 */
export const DX_PANEL = {
  clientId: "01a2a528-b53a-7008-810b-5763a9355bba",
  scopes: ["profile", "vendor-read", "vendor-write"],
  api: "https://vapi.selldone.com",
  /* Selldone's own vendor panel, for what this panel does not draw (team, documents, shipping, imports) */
  selldonePanel: (vendorId: number | string) => `https://selldone.com/shuttle/vendors/${vendorId}`,
};
