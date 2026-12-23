# Customize

{{Name}}'s design lives in its own components and style sheets. Selldone's commerce logic underneath (basket, bill, checkout, orders, payment) stays untouched. After any change in the code, or a new photo in `skins/{{name}}/photos/`: build and upload a new version ([Build and Upload](Build-and-Upload)) and put it live ([Go Live](Go-Live)). A change in your shop's data (a title, a specialist's photo, a visit's hours, a guide) needs no release: it shows on the next visit.

## The name and the wordmark

The wordmark is your **shop's title**, read live. `components/ly/LyLogo.vue` draws the cross mark and, beside it, the title in {{display_font}} with its first letter in capitals; a long title steps the size down so it never leaves the header. The footer's name, the copyright, the home's "New on <shop>", the page titles and the messages use the same title. Rename the shop in Selldone and the Layout follows.

`components/kalio/kalio-brand.ts`: `BRAND.name = null` keeps the shop's title. A string there replaces it everywhere the storefront names the shop.

The mark (the browser tab's icon and the shop's avatar on order messages) is drawn from the title's first letter: `markFor()` in the same file for the tab (a cream capital in {{display_font}} on a dark circle), and `components/ly/ui/LyMark.vue` (the letter on the family's dark) for the messages; the account draws the shopper's own letter the same way. It is inline, so there is no image file to replace; change those two to change it.

## The colours, dark or light

One file: `components/ly/ly-theme.settings.ts`. See [Theme and colours](Theme-and-colours). Do not edit the palettes in `components/ly/ly-theme.ts`, the family maths in `components/ly/ly-family.ts` or the tokens in `style/ly-skin.gen.scss` for a merchant's theme.

## Type, tokens and words

| What | Where |
| --- | --- |
| Fonts ({{display_font}} for headings, the wordmark and numbers set large; {{text_font}} for text, buttons and the nav; Material Symbols Rounded only for Selldone's own parts and the shared pieces; an Arabic face only when Arabic is picked) | `components/kalio/kalio-fonts.ts` |
| Icons (inline line icons, one stroke width) and the seven line drawings (under the names croissant, macaron, cupcake, cake, tart, cookie and whisk; a skin draws its own) | `components/ly/ly-icons.ts`, drawn by `LyIcon.vue` and `LyArt.vue` |
| Type and shape tokens, and the brand palette's colours for the first paint (light in `:root`, dark in `html.ly-dark`), all generated from the skin | `style/ly-skin.gen.scss`, every name `--ly-…` |
| Every colour after the first paint: the grounds, plates, lines, words and the dark footer of the palette on the page | `components/ly/ly-family.ts`, written inline on `<html>` |
| The basket word ("{{basket}}", from the skin) in the Layout's English words and in Selldone's own English strings | `components/ly/ly-words.ts`, `components/kalio/kalio-brand.ts` (`bagWords()`) |
| The Layout's own words (every one through `t("ly.…", "English")`, the directory's through `t("dx.…", "English")`) | the components; the English of `ly.*` in `components/kalio/i18n/ly.en.ts`, Arabic in `ly.ar.ts`; the `dx.*` words have their English at the call site only (see [Languages](#languages)) |

## Photos

| Picture | Where it comes from |
| --- | --- |
| Specialists on cards, profiles, the home and the menus | each listing item's main image; without one, a person icon |
| Specialties (the home's cards, Specialties ⌄, the phone menu) | the portraits of the specialty's first specialists |
| Visits in the {{basket}} and on the visit page | the visit product's image |
| The four photo slots: the hero, About, How booking works, the "Are you a specialist?" panel | `skins/{{name}}/photos/<slot>.webp` (`components/ly/LyPhoto.vue`, `ly-photos.ts`) |
| Health guides and each guide | each post's cover image |
| Contact | a static map of the shop's location (Selldone's map service: the dark style in dark mode, the street style in light) with the shop's pin |

Portraits and covers are changed in the Selldone dashboard, not in the code. See [Shop Requirements](Shop-Requirements#specialists-listing-items).

The repository's four photos were made for {{shop}}.

### The photo slots

| Slot | File in `skins/{{name}}/photos/` | Size | Without the file |
| --- | --- | --- | --- |
| Beside the home's hero | `hero-back.webp` | 2000 × 1250 | live portraits of specialists, each a link to its profile |
| The About page | `about.webp` | 1200 × 800 | the family tint with a line drawing |
| How booking works (the home and About) | `how.webp` | 1200 × 1500 | the steps without a photo |
| The "Are you a specialist?" panel | `parallax.webp` | 2400 × 1100 | the dark panel without a photo |

{{Name}} reads these four slots only. It has no photo per specialty (no `col-*.webp` file).

To replace a photo:

1. Make it at the exact size, as WebP, with the exact name.
2. Put it in `skins/{{name}}/photos/`. `components/ly/ly-photos.ts` lists the files that exist at build time, so nothing else changes.
3. Build and release a new version, and check that the file count stays at 300 or fewer.

To drop a photo, delete its file and release. A slot never shows a caption, a file name or a size, with or without its file.

## Sections and pages

| What | Where |
| --- | --- |
| Header (the mark and the wordmark, Specialties ⌄, Find a specialist, Health guides, Help, My visits, search with suggestions, the language and currency pill, the account, the {{basket}} button and Find care; the phone menu and the language sheet) | `components/ly/shell/LyHeader.vue` |
| {{Basket}} drawer (the visits and the receipt) | `components/ly/shell/LyBagDrawer.vue` |
| Footer (the shop's name and the directory's line, Specialties, Patients, the shop's pages; the Theme row; the legal row) | `components/ly/shell/LyFooter.vue` |
| Wordmark and cross mark | `components/ly/LyLogo.vue` |
| Home (hero and search, specialties, newest profiles, how booking works, health guides, the specialist panel) | `components/ly/home/` (`LyHome.vue`, `sections.json`, `sections/dx/`), `components/ly/dx/dx-home.ts`, inside `pages/products/StorefrontPageProducts.vue` |
| The directory's data (the listing, the specialties, the profiles, the visit product, live seats, suggestions, the deposit and pay-at-the-clinic rules) | `components/ly/dx/dx-data.ts` |
| Specialist search (title band, filters, Near, sort, results, Show more) | `pages/listing/StorefrontPageListing.vue`, `components/ly/dx/DxDoctorCard.vue`, `DxSuggestInput.vue` |
| Profile (head card, About, Details, Location and hours, Reviews, the question form) | `pages/listing/item/StorefrontPageListingItem.vue`, `components/ly/dx/DxAsk.vue` |
| Booking box (calendar, hours, visit form, summary) | `components/ly/dx/DxBooking.vue` |
| Compare | `pages/listing/compare/StorefrontPageListingCompare.vue` |
| The visit's own page (`/product/<id>` of a visit) | `pages/product/StorefrontPageProduct.vue` |
| Photo slots | `components/ly/LyPhoto.vue`, `ly-photos.ts` |
| Shared data and layers (the shop's facts, one layer open at a time) | `components/ly/ly.ts` |
| Shared pieces (the title band, modal, empty state, sample label, the shop's mark) | `components/ly/ui/` |
| {{Basket}} page and checkout (the visits, the receipt, step pills, Contact, the address of a home visit, Billing, the note for the clinic) | `pages/basket/cart/StorefrontPageBasketCart.vue` (Selldone's script, {{Name}}'s markup), `components/ly/buy/ly-cart.ts` |
| Address sheet and payment window | `components/kalio/checkout/KalioAddressSheet.vue` and Selldone's window, dressed by `style/ly-sd.scss` |
| Visit page (the steps, the visits, Payments with the clinic's bills, the chat) | `pages/basket/order/service/dashboard/StorefrontPageBasketOrderServiceDashboard.vue`, `components/ly/dx/DxOrderPayments.vue`, `components/ly/order/` (`LyOrderPay.vue`, `LyOrderChat.vue`, `od.ts`) |
| Account (Overview, My visits, Addresses, Profile) | `components/kalio/account/` (`KalioAccountShell.vue`, `KalioAccountHome.vue`, `KalioOrdersBoard.vue`, `kalio-account.ts`), `pages/user/` |
| Sign-in sheet | `components/kalio/shell/KalioSignIn.vue` |
| Health guides and a guide | `pages/blog/list/StorefrontPageBlogsList.vue`, `pages/blog/view/StorefrontPageBlogsView.vue`, `components/ly/read/LyPost.vue` |
| About, Terms, Privacy, Contact, Help | `pages/official/`, `pages/faq/StorefrontPageFaq.vue`, `components/ly/read/` (`LyLegal.vue`, `LyMap.vue`, `rd.ts`) |
| 404 | `pages/errors/404/StorefrontPageError404.vue` |

Every page's markup is {{Name}}'s own; the scripts underneath are Selldone's and the base's ({{basket}}, checkout, order, account, sign-in). The base's product listing (`components/ly/shop/LyListing.vue`) and product page parts (`components/ly/product/`) are still in the repository for a product that is not a visit, but a customer never reaches a product listing: every address that would list products opens the specialist search. A shop with its own custom header or footer code in Selldone keeps Selldone's header or footer (`layouts/StorefrontLayout.vue`).

## Styles

| File | Holds |
| --- | --- |
| `style/ly-skin.gen.scss` | {{Name}}'s tokens (`--ly-…`): type, the shape scale (`--ly-r-pn` {{panel}} px for panels, `--ly-r-in` {{inner}} px for inner parts, 50 % for round things), and the brand palette's colours of both modes for the first paint (`:root` light, `html.ly-dark` dark). |
| `components/ly/ly-family.ts` | not a style sheet, but it writes every colour of the palette on the page inline on `<html>` after the first paint; the theme switcher writes only the action colour (`--ly-act`, `-deep`, `-on`, `-text`) and Vuetify's primary on top. |
| `style/ly/base.css`, `pages.css`, `look.css`; `style/ly/variants.css` | the base's look (the first Layout's mockup stylesheets, now the base's own source): every rule scoped to the Layout's own markup (`:is(.ly, .ly *)`), custom properties `--ly-…`, dark mode `html.ly-dark`, keyframes `ly-*`; the section variants in `variants.css`. Change them in the base (`layout-base`) so every Layout gets the fix; a Layout's own touch goes in `style/ly-layout.scss`. |
| `style/ly-layout.scss` | the base Layout's own touches: the shell and pages, Selldone's and Vuetify's parts inside {{Name}}'s pages mapped onto the same shape scale, and the places where the Vue markup differs from the mockup's. Change the look here. |
| `style/ly-sd.scss` | the parts {{Name}} borrows, in its dress: Kalio's address sheet (map on or off), Selldone's payment window, the scrim under the sheets |
| `style/storefront.scss` and the shared `kalio-*.scss` / `bakini-*.scss` it loads | the Kalio base's skin for Selldone's own components; their `--bk-act*` colours follow the palette, so Vuetify's primary follows it too |
| `style/doctorio.scss`, `style/doctorio-dir.scss` | {{Name}}'s own, loaded last: the shell, the {{basket}} and the visit page (`doctorio.scss`), and the directory pages and the booking box (`doctorio-dir.scss`) |

All of them are loaded from `StorefrontApp.vue`: `storefront.scss` first, then `ly-theme.scss`, the generated `ly-skin.gen.scss`, the base's style sheets, `ly-sd.scss` and `ly-layout.scss`, and `doctorio.scss` and `doctorio-dir.scss` last. Every {{Name}} component wraps its markup in an element with the class `ly`, so these rules never touch Selldone's or Vuetify's parts outside it.

## Languages

Every word {{Name}} writes goes through `t("key", "English")` (`components/kalio/i18n/kalio-i18n.ts`). The English is the second argument at the call site; the dictionaries are files beside it:

| File | Holds |
| --- | --- |
| `components/kalio/i18n/base/<code>.ts` | the shared Kalio words (basket, checkout, account, compare, theme…), the same in every Kalio-family Layout |
| `components/kalio/i18n/ly.<code>.ts` | the Layout's own words: `ly.*` |
| `components/kalio/i18n/bakini.<code>.ts` | the `bakini.*` words the shared Kalio and Bakini code still uses |
| `components/kalio/i18n/lang-<code>.ts` | merges the three; loaded only when a visitor picks that language |
| `components/kalio/i18n/index.ts` | `EN` (English, bundled) and `LOADERS`, the list of other languages {{Name}} knows |

{{Name}} ships English and Arabic (`ar`, right to left: the whole page mirrors). The visitor picks one from the language and currency pill in the header (the phone menu's "Language & currency" row); the list is the shop's own languages (Selldone dashboard › Shop › Languages).

The directory's own words (`dx.*`: the search, the profile, the booking box, the visit page) have their English at the call site only. They are not in `ly.en.ts` or `ly.ar.ts` yet, so an Arabic visitor reads those parts in English.

On the dev server only, `localStorage["{{name}}-dev-languages"] = "ar"` offers Arabic in your own browser even when the shop sells in English only, so you can see the Arabic pages before you switch the language on in the shop. The production build ignores it.

To change a word: edit the English at the call site, and the same key's value in `ly.en.ts` and in each `ly.<code>.ts` (a `bakini.*` word lives in `bakini.en.ts` and `bakini.<code>.ts`; a shared Kalio word, one without a prefix such as `theme.title`, in `base/en.ts` and `base/<code>.ts`). A `dx.*` word is changed at its call site.

To add a language your shop offers:

1. Copy `ly.en.ts` to `ly.<code>.ts` and `bakini.en.ts` to `bakini.<code>.ts`, and translate every value (keep `{n}`, `{shop}` and the other `{…}` words; plural keys end in `.one` / `.other`, and a language with more forms adds `.zero`, `.two`, `.few`, `.many`). Add the `dx.*` keys to `ly.<code>.ts` too: their English is the second argument of each `t("dx.…")` call.
2. Translate `base/en.ts` into `base/<code>.ts` the same way.
3. Copy `lang-ar.ts` to `lang-<code>.ts` and change its three imports.
4. Add one line to `LOADERS` in `index.ts`, next to `ar: () => import("./lang-ar")`.
5. Build and check every page in that language. A word still in English is a `dx.*` key without a translation, or a string that is not wrapped in `t()` yet: wrap it with a new `ly.…` or `dx.…` key.

The words the shop writes (specialists' profiles, specialties, filters, visit forms, guides) are the shop's data: translate them in the Selldone dashboard.

Right to left, {{Name}} keeps these rules:

- logical CSS everywhere (`margin-inline`, `inset-inline`, `padding-inline`, `text-align: start`, logical corner radii), so the page mirrors; the theme row's arrow keys follow the direction;
- only the parts that slide with `translateX` (the drawer, the menu, centred toasts) keep physical directions;
- the shop's own words (names, specialties, addresses) sit in `<bdi>`, so each keeps its own direction inside a translated sentence; phone numbers and opening hours stay left to right;
- an Arabic face (Noto Sans Arabic) is loaded only when Arabic is picked.

## Rules the design keeps

- **One colour family.** Every colour on the page comes from the palette's hue, plus white and the family's near-black: the page and its soft tint bands, the plates, the lines, the words, the dark footer and the chips. A palette or a custom colour re-tints the whole page, never just the buttons. Two tint bands never sit side by side. Every colour is a token.
- **One action colour.** {{brand_name}} (or your palette) for every button, chosen state and link.
- **One shape language.** A circle for round things, {{panel}} px for panels and photos, {{inner}} px for inner parts; never sharp and round on neighbouring parts. Selldone's own sheets, windows and chips are mapped onto the same scale.
- **Flat.** Buttons without shadows; hover changes the colour only; no line under any word or icon. The one exception: links inside a guide's own text are underlined, so a reader can see them.
- **Rings inside the box.** Every selection ring and card edge is an inset shadow, never an outline; a focus ring keeps the control's shape, and a field has one inset ring.
- **Real portraits.** A specialist's photo is the profile's own. A profile without one shows a person icon.
- **A click opens, a second click closes.** Specialties ⌄, the search, the menus and the sheets open on a click and close on a second click, Esc, a click outside or a page change; one layer at a time.
- **It says {{basket}}.** In the Layout's words and in Selldone's own English strings.
- **Honest words.** No invented history, awards, names or reviews; no count of the shop's specialists; a sample page says it is a sample, and a page the shop has not written says so; a rating only with real reviews; open times only from the visit's own calendar and its live seats; a fee only from the profile; "nothing is charged now" only when the booking charges nothing.
- **Live data.** Nothing names a specialist, a fee, a specialty or an hour; another shop gets its own. The one exception is the city list of the Near field (see [Shop Requirements](Shop-Requirements#the-near-field)).
