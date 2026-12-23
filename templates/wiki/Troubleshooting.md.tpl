# Troubleshooting

## Sign in goes to Selldone and shows an error

The shop has no OAuth client for sign-in. Set up the shop's OAuth client id (shop dashboard, or the Selldone MCP connector's `selldone_shop_client_create`). See [Shop Requirements](Shop-Requirements).

## The shop shows a blank page, or an old page flashes first

A chunk imports `../shop.js`, so the app loads twice through Selldone's redirect. Keep shared code in the `core` chunk and don't use `experimentalMinChunkSize` (both in `vite.config.ts`). When you add a chunk group, keep its rule: a module joins a group only when everything it imports outside core is in the same group. `release.sh` refuses a build with `../shop.js` imports, and its production-bundle check (step 5b) refuses a build that does not draw the home in a real browser.

## `release.sh` stops with "PROD-CHECK FAILED: not uploading"

Nothing was uploaded, and the version number is not used up. The built bundle did not draw one of home, a specialty, a profile, the visit's page, the health guides, a guide, the {{basket}} or the checkout, or a page error happened. The lines above the message name the page and the error.

| Message | Fix |
| --- | --- |
| `FAIL home`, then "the home did not draw; the bundle does not start" | The build itself is broken, typically a chunking change (code that runs before what it needs). Undo the last change to `vite.config.ts` or to what the entry imports, rebuild and run `scripts/prod-check.mjs dist/app` again. |
| `FAIL category: no specialty link on the home` / `FAIL profile: no specialist on the search` | The page before it drew, but had nothing to follow: the shop in `SHOP_URL` has no specialties or no specialists. Use a shop with data (the default `https://{{domain}}` has them). |
| `FAIL product: the skin names no visit product (checks.product)` | The check opens one visit's own page and books it into the {{basket}}. Set `checks.product` in `skins/{{name}}/skin.json` to the id of a visit product of the shop in `SHOP_URL`, then run `node scripts/skin-apply.mjs`. |
| "has no private Layout release in its loader" | The `SHOP_URL` domain has no Layout pinned, so there is no loader to point at the build. Use the default, or a domain of yours with a Layout pinned. |
| `Cannot find module` / an error naming Playwright | `PW` does not point at your Playwright: set `PW=<path>/node_modules/playwright/index.js`, and run `npx playwright install chromium` once. |
| "no dist/app/shop.js" | Build first (`npm run build-production`, or run the whole `release.sh`). |

Fix the cause and run `release.sh` again with the same version number.

## Chunks fail with a MIME error (`text/x-java`)

Selldone stores the MIME type it sniffs from each file. Every JS file must start with `"use strict";`: that is `sniffAsJavaScript` in `vite.config.ts`. Check with `file --mime-type dist/app/js/*.js`.

## The upload is rejected

| Message | Fix |
| --- | --- |
| `CHECK FAILED` from `release.sh`, with `files:` over 300 | Too many files. {{Name}}'s release refuses more than 300 (1.1.13 has 274; each photo in `skins/{{name}}/photos/` adds one, and a new dependency can add many). Remove what you added, or group it with the code it travels with in `vite.config.ts`. |
| "The manifest must be an array." | Upload with `scripts/kalio-deploy.mjs`, not the plain CLI. |
| "Archive paths must be safe relative app/ paths." | Remove `dist/index.html`, and use no spaces or brackets in file names. |
| "Active SVG attributes" / "only passive vector shapes" | Run `node scripts/kalio-svg-flatten.mjs dist/app`. |
| Request cut off after ~100 s, and the version exists but is empty | Too many files reached the server. Stay at 300 or fewer, then upload a **new** version number. |
| 401 | The CLI is signed out (`~/.selldone-dev/.persist` is empty). Run `selldone` → Login. |
| `node: bad option: --use-system-ca` | Your Node.js is too old for the release scripts. Use Node.js 22.15 or newer. |

## The upload worked but the shop still shows the old version

- The version isn't attached yet: see [Go Live](Go-Live).
- A custom domain keeps its own selection. Attach the version to that domain, or set it to **inherit**.
- You checked a URL with a query. Open the plain address and read `window.sdShopLayout`.
- The ZIP was stale: always package with `--force` and compare `shop.js` with `cmp`.

## `/` shows a landing page, the Layout is only on `/shop`

The Home is a Page Builder page. Set Home to **Shop** for the shop, or for that domain: see [Go Live](Go-Live).

## The Layout's description on Selldone is not the one in `manifest.json`

Selldone keeps the description of the first upload; later uploads do not change it. Write the description before the first upload.

## A specialist shows a person icon instead of a portrait

The listing item has no main image. Add one in the Selldone dashboard; no release is needed. See [Shop Requirements](Shop-Requirements#specialists-listing-items).

## The hero shows portraits instead of a photo

That is the hero's designed fallback: the Layout has no `hero-back.webp`. The four photo files are `hero-back.webp`, `about.webp`, `how.webp` and `parallax.webp` in `skins/{{name}}/photos/`. Add the file with its exact name, then build and release a new version: the files are listed at build time. Without `how.webp` or `parallax.webp` those two sections are drawn without a photo. See [Customize](Customize#photos).

## The photos are not mine

The repository ships the four photos made for {{shop}}. Replace each file with your own, at the same name and size, and release a new version.

## A home section is missing

A section hides itself without its data:

| Section | Needs |
| --- | --- |
| Browse by specialty | top-level categories in the listing |
| New on <shop> | listing items |
| Health guides | published blog posts (Selldone's demo posts are not shown) |
| The Near field in the hero's search | the location search switched on in the listing's search settings |
| The photos of the hero, How booking works and the specialist panel | the skin's photo files |

The hero, How booking works and "Are you a specialist?" always show. See [Shop Requirements](Shop-Requirements).

## The booking box says "Online booking is not set up for this specialist yet."

One of these is missing: the listing item's `meta.product_id`; a SERVICE product with that id; the product's time zone; its bookable weekday hours. Fix it in the Selldone dashboard; no release is needed. See [Shop Requirements](Shop-Requirements#the-visit-one-service-product-per-specialist).

## The booking box says "This specialist is not taking online bookings yet."

The shop is a marketplace and the visit's product has no vendor product. Add a vendor product for it.

## A search card shows no "Next available" line

The line needs the same things as the booking box: a visit product with a time zone and weekday hours, and a vendor product in a marketplace shop. "No open times in the next 3 weeks" means the calendar has no free hour in the next 21 days.

## A day or an hour cannot be picked

A day is open when the product's appointment settings give it bookable hours (the weekday hours, less the blocked dates). The calendar goes three months ahead. An hour with no seat left stays in the list but cannot be picked.

## A loading picture stays for a moment after the page is ready

On the first page load of a browser session {{Name}} keeps its own loading picture (the same as the domain's loading screen) until the shop's data and the first page are in and the first photo has decoded, and at least 1.2 s after the visit began, so the ring turns once; it is always gone by 4 s and never shows again in that session. With reduced motion it has no minimum and no animation. It lives in `components/ly/shell/LySplash.vue`.

## Specialties ⌄ doesn't open on hover

That is by design: Specialties ⌄, the search and the menus open on a click and close on a second click, Esc, a click outside or a page change.

## A profile shows no hours

"Location and hours" reads the listing item's opening hours (a day with an opening and a closing time). The bookable hours in the calendar are another thing: they come from the visit's product.

## The fee on a profile and the amount at checkout differ

The profile shows the listing item's price: the visit fee. The checkout charges what the visit's product says: nothing when its pricing is agreed (the patient pays the clinic), or its price when its pricing is fixed. A fixed price lower than the fee is shown as a booking deposit. See [Shop Requirements](Shop-Requirements#the-visit-one-service-product-per-specialist).

## Checkout asks for an address, or does not

The checkout asks for an address only when a visit in the {{basket}} has "home" in its visit type. The visit type is the answer to the field of the product's visit form whose title contains "Visit type".

## Contact's map shows no streets

The shop info has no location. Set the shop's location on the map in the Selldone dashboard. Without one, Contact shows the map's calm water colour and the pin only.

## Filters are missing on the specialist search

The filters are the listing's own search settings. A filter needs a key and at least one option; a filter without options is not drawn. Specialty and Sort are always there, and Near while the listing's location search is on. See [Shop Requirements](Shop-Requirements#the-listing).

## The Near field lists cities of another country

The list is in the code: `DX_CITIES` in `components/ly/dx/dx-data.ts`. Change it and release a new version, or switch the location search off in the listing's search settings. See [Shop Requirements](Shop-Requirements#the-near-field).

## Checkout says online payment is not available

A visit in the {{basket}} is on fixed pricing (a deposit or the full fee) and the shop has no online payment gateway for its currency. Add a gateway in the Selldone dashboard, or set the visit's pricing to agreed, so that it is booked without a payment and paid at the clinic. The {{basket}} is kept and nothing is charged.

## About says "Sample text", or Help, Terms or Privacy say the page is not published

The shop has not written that page yet. Write the page (or the FAQ entries) in the Selldone dashboard and the note goes away.

## Links in a post are underlined

That is by design: links inside a post's own text are the only underlined words in the Layout, so a reader can tell them from the text. Everywhere else no word or icon has a line under it.

## The footer's Theme row doesn't show on my shop

That is by design: with `themeSwitcher: "showcase"` it shows only on the Layout's own showcase shops. Set `themeSwitcher: "on"` in `components/ly/ly-theme.settings.ts` to give your visitors the switcher. See [Theme and colours](Theme-and-colours).

## A palette changes the buttons but the page keeps the brand colours

Every palette re-tints the whole page (bands, plates, lines, words, the dark footer) through `components/ly/ly-family.ts`, which builds the family from the palette's seed in `LY_SEEDS` (from `skins/{{name}}/skin.json`). A palette is added in `skins/{{name}}/skin.json` (`palettes.list`: an id, a name and a seed), then `node scripts/skin-apply.mjs` writes its action colours and the switcher shows it; a palette without a seed is refused there.

## Selldone's default purple appears in some places

Those are Selldone's own components using the theme colour. {{Name}}'s switcher writes the palette into `--ly-act*` and the inherited `--bk-act*` names, from which the shared tokens (`style/kalio-tokens.scss`) set `--v-theme-primary`, and `ly-family.ts` paints Vuetify's theme colours from the palette's family; if a part still shows Selldone's purple, make it read that variable rather than a fixed colour. To change the colours themselves, use the settings file, not the tokens.

## Selldone's header or footer shows instead of {{Name}}'s

The shop has custom header or footer code in Selldone. A shop with its own code keeps Selldone's header or footer (`layouts/StorefrontLayout.vue`). Remove the custom code to get {{Name}}'s.

## I edited `style/ly/*.css` and my change was lost

Those files are generated from the mockup by `(the base's own stylesheets)`. Put the change in `style/ly-layout.scss` instead. See [Customize](Customize#styles).

## A corner looks round next to a sharp one

{{Name}} keeps one shape language: a circle for round things, {{panel}} px for panels and photos, {{inner}} px for inner parts. A part that breaks it is usually one of Selldone's own pieces, or a new rule of yours: map it onto `--ly-r-pn` or `--ly-r-in` in `style/ly-layout.scss`, and run `scripts/shape-check.cjs` (see [Theme and colours](Theme-and-colours#checks)).

## A product page shows a plain purple page in a headless test

A headless browser opening a `/product/` link directly gets Selldone's SEO page. Open the home first and move with the Layout's links, or test in a normal browser or the dev server.

## The map in the address sheet is grey or 0 px tall

`mapbox-gl.css` sets `position: relative` on the map; its canvas must stay `position: absolute` (`style/kalio-checkout.scss`). The address sheet uses the `streets-v12` style. Search finds streets and numbers, not landmarks. With the checkout map off, the address sheet is a short form with search instead.

## Sticky parts don't stick

Vuetify's `.v-application` has `overflow: hidden`, which stops anything sticking. `style/ly-layout.scss` switches it to `overflow: clip` (the header and the profile's booking box stick); keep that rule if you restyle the page.

## GitHub blocks the push: "Mapbox Secret Access Token"

Selldone's storefront history contains Selldone's **public** Mapbox browser key (`pk.`). It has been public in `selldone/storefront` since 2023. Allow it once with the link GitHub prints, or remove it from your own commits.

## A word stays in English after picking another language

If it is your shop's data (a specialist's profile, a specialty, a filter, a visit form or a guide), translate it in the Selldone dashboard. If it is one of the directory's own words (the search, the profile, the booking box, the visit page), it is a `dx.*` key: these are in English only so far, so add the key to your language's `ly.<code>.ts` (Arabic: `ly.ar.ts`). Any other word is a string not yet wrapped in `t()`: wrap it with a new `ly.…` key, add the key to `ly.en.ts` and to each `ly.<code>.ts`, then build and release. See [Customize](Customize#languages).

## I can't see the Arabic pages on my dev server

The language list is the shop's own. If your shop sells in English only, set `localStorage["{{name}}-dev-languages"] = "ar"` in the browser's console on the dev server and reload: Arabic is then offered in the language and currency pill (dev build only). The directory's own words stay in English: they have no Arabic yet.

## A red "429 Too Many Attempts" message, or a page that stays empty

Selldone limits how many requests one address may send in a minute. Many test browsers at once (or several Layouts tested from one computer) reach it; shoppers do not. {{Name}} tries its shared reads up to four times, pausing as Selldone's Retry-After says; wait a minute and reload. Run the checks one at a time.
