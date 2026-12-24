<p align="center">
  <img src="docs/screenshots/cover.jpg" alt="{{title}}, a custom Layout for Selldone, on desktop and phone" width="100%">
</p>

<h1 align="center">{{title}}</h1>

<p align="center">
  <b>{{tagline}}</b><br>
  A custom Selldone Layout built on the official <a href="https://github.com/selldone/storefront">selldone/storefront</a>.
</p>

<p align="center">
  <a href="https://{{domain}}"><img src="https://img.shields.io/badge/live%20shop-{{domain}}-{{badge_color}}?style=flat-square" alt="Live shop"></a>
  <a href="{{wiki_url}}"><img src="https://img.shields.io/badge/docs-wiki-{{badge_dark}}?style=flat-square" alt="Wiki"></a>
  <a href="{{wiki_url}}/Install-with-AI"><img src="https://img.shields.io/badge/set%20up-with%20AI-{{badge_soft}}?style=flat-square" alt="Set up with AI"></a>
  <img src="https://img.shields.io/badge/Selldone-Layout-2B2F7A?style=flat-square" alt="Selldone Layout">
  <img src="https://img.shields.io/badge/Vue-3-1fc8a9?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue 3">
  <img src="https://img.shields.io/badge/languages-en%20·%20ar-26333A?style=flat-square" alt="Languages">
</p>

<p align="center">
  <a href="https://{{domain}}"><b>Open the live shop</b></a> ·
  <a href="{{wiki_url}}/Install-with-AI">Set it up with AI</a> ·
  <a href="{{wiki_url}}/Manual-Setup">Manual setup</a> ·
  <a href="{{wiki_url}}/Shop-Requirements">What your shop needs</a> ·
  <a href="https://github.com/selldone-custom-layouts">All Selldone custom layouts</a>
</p>

---

## What it is

**{{title}}**: {{summary}}

- **one colour family**: the palette's hue gives every ground (the white page, its soft tint bands, the plates, the lines, the words, the dark footer) and the one action colour ({{brand_name}} `{{brand_hex}}` by default), so a palette or a custom colour re-tints the whole page;
- {{display_font}} for headings, the wordmark and numbers set large, over {{text_font}} for reading, buttons and the nav;
- **one shape language**: circles for round things, {{panel}} px panels and photos, {{inner}} px inner parts; square only where a band meets the window's edge; focus rings inside the box, one per control;
- real portraits: every specialist's photo is the profile's own; the Layout has four photo slots (the hero, About, How booking works, the specialist panel), and without its hero photo the hero shows live portraits of specialists;
- flat buttons, hover changes the colour only, no line under any word or icon;
- a **panel for specialists** at `/panel`: a doctor signs in with their Selldone vendor account and sees the day hour by hour, confirms, starts and completes a visit, declines with a reason, keeps notes, and follows the wallet and the profile. It is a face on Selldone's Vendor API and draws only what that API has;
- {{mode}} by default, with the other mode in the same family; a **Theme** row in the footer on the showcase shop: {{palettes}}, a **Custom colour** and Light / Dark;
- it says **{{basket}}**; the base's words (header, cart, checkout, account, pages) are in English and Arabic (right to left), and the directory's own words (search, profile, booking, the visit page) are in English only for now.

It runs on **[{{domain}}](https://{{domain}})**, a domain of the Selldone shop {{shop}}, pinned there at an exact version; it is also the shop's default Layout. Selldone lets each domain of a shop carry its own Layout.

Everything is read live from the shop: its title (drawn as the wordmark), the directory's own title and description, the specialties, each specialist's profile (photo, specialty and clinic, city and address, story, services, badges and fee), the visit's open days and hours with the seats left in each hour, the visit types and the clinic's own visit form, the reviews and the health guides. No specialist, fee or hour of {{shop}} is written in the code, so another shop that imports the Layout gets its own data. One list is in the code: the ten city centres of the search's "Near" field (`components/ly/dx/dx-data.ts`). Selldone's own {{basket}}, checkout, payments and orders keep working underneath.

A specialist is an item of Selldone's **listing** module, linked to a SERVICE product that carries Selldone's native appointment settings. A visit is booked in one of two ways, decided by the product: with nothing charged at booking (the patient pays the clinic at the visit), or with a booking deposit paid online at checkout (the clinic bills the rest).

## The home

{{sections_table}}

A section the shop has no data for hides itself; tint bands alternate with white.

## Screenshots

| Desktop | Phone |
| --- | --- |
| ![Home on desktop](docs/screenshots/desktop-home.jpg) | ![Home on a phone](docs/screenshots/phone-home.jpg) |
| ![A specialty on desktop](docs/screenshots/desktop-category.jpg) | ![A specialty on a phone](docs/screenshots/phone-category.jpg) |
| ![A specialist's profile and booking on desktop](docs/screenshots/desktop-product.jpg) | ![A specialist's profile and booking on a phone](docs/screenshots/phone-product.jpg) |
| ![The {{basket}} with a visit on desktop](docs/screenshots/desktop-cart.jpg) | ![The {{basket}} with a visit on a phone](docs/screenshots/phone-cart.jpg) |

The screenshots are taken from the live shop.

## Tests

The checks open the Layout at 1440, 1024, 820 and 390 px and at four wide widths, in light and dark, in every palette and with custom colours. A check passes when it ends at **TOTAL 0**.

<!-- TESTS:START -->
Released as 1.1.13 on 23 Dec 2026. Before the upload the kit's fast checks ran on the dev server (ring, card-edge, contrast and shape: each TOTAL 0), and the release script loaded the production build through the live shop's own HTML and walked the home, a specialty, a profile, a visit's page, the health guides, a guide, the {{basket}} with one visit and the checkout. After the release, guest bookings were placed on the live domain (book now, pay at the clinic), and one booking deposit was paid from the dev server in the payment provider's test mode. The base's other checks (box, underline, i18n, currency and the checkout walk) were not run for this Layout.
<!-- TESTS:END -->

## Photos

{{photos_table}}

The last row is the base's: {{Name}} draws no collection photos. A specialty shows the portraits of its first specialists, and the build has no `col-*.webp` file.

## Use it on your shop

| You want to… | Read |
| --- | --- |
| Let an AI agent (Claude Code, Codex…) set it up for your shop | [Install with AI]({{wiki_url}}/Install-with-AI) |
| Do it yourself, step by step | [Manual Setup]({{wiki_url}}/Manual-Setup) |
| Know what data your shop needs for the design to look right | [Shop Requirements]({{wiki_url}}/Shop-Requirements) |
| Build, upload and verify a release | [Build and Upload]({{wiki_url}}/Build-and-Upload) |
| Put the Layout live on your shop, or on one domain of it | [Go Live]({{wiki_url}}/Go-Live) |
| Change the name, sections, pages, photos or languages | [Customize]({{wiki_url}}/Customize) |
| Change the colours, dark or light, the visitor switcher | [Theme and colours]({{wiki_url}}/Theme-and-colours) |
| Fix a blank page, a rejected upload or an old version showing | [Troubleshooting]({{wiki_url}}/Troubleshooting) |

## Quick start (developers)

```bash
git clone {{repo_url}}.git
cd {{repo}}
npm run setup            # the six Selldone modules (modules/)
for p in components translate; do git -C modules/$p apply ../../patches/modules-$p.kalio.patch; done
npm install --force
npm run serve            # dev server on http://localhost:{{port}}, reading the shop named in .env
```

The skin is `skins/{{name}}/skin.json` (names, palettes, fonts, radius, wordmark, basket word, home sections, photo slots, loading screen) with its photos in `skins/{{name}}/photos/`; after a change run `node scripts/skin-apply.mjs`. Releases:

```bash
LAYOUT_ID=<your Layout id> SELLDONE_CLI_SRC=<cli clone> bash scripts/release.sh <new version> desk
```

Leave `LAYOUT_ID` out on the first upload; use the id printed after it from then on. Never reuse a version number. Keep the build at 300 files or fewer (the release script prints the count).

## Where things are

| Area | Files |
| --- | --- |
| The skin (names, palettes, fonts, shapes, words, the home's sections, photo slots) | [`skins/{{name}}/skin.json`](skins/{{name}}/skin.json), photos in `skins/{{name}}/photos/` |
| Generated from the skin (never edit) | `components/ly/skin.gen.ts`, `style/ly-skin.gen.scss`, `manifest.json`, `selldone-layout.json`, `.env`, `scripts/loading/config.json`, `checks/` |
| Your theme (palette, brand colour, mode, switcher) | [`components/ly/ly-theme.settings.ts`](components/ly/ly-theme.settings.ts) |
| The colour family | [`components/ly/ly-family-core.ts`](components/ly/ly-family-core.ts) (maths), [`ly-family.ts`](components/ly/ly-family.ts) (painting) |
| The look | [`style/ly/`](style/ly/) (`base.css`, `pages.css`, `look.css`, `variants.css`), [`style/ly-layout.scss`](style/ly-layout.scss), [`style/ly-sd.scss`](style/ly-sd.scss) |
| Header, {{basket}} drawer, footer, splash | [`components/ly/shell/`](components/ly/shell/) |
| Home and its sections | [`components/ly/home/`](components/ly/home/) (`LyHome.vue`, `sections.json`, `sections/dx/`) |
| The directory: data, search, profile, booking box, compare, the visit's page, the visit order page | [`components/ly/dx/`](components/ly/dx/) (`dx-data.ts`, `DxBooking.vue`, `DxDoctorCard.vue`, `DxSuggestInput.vue`, `DxAsk.vue`, `DxOrderPayments.vue`), [`pages/listing/`](pages/listing/), `pages/product/StorefrontPageProduct.vue`, `pages/basket/order/service/`, `style/doctorio.scss`, `style/doctorio-dir.scss` |
| The specialist panel (`/panel`): the Vendor API calls, the sign-in, the pages | [`pages/panel/`](pages/panel/), [`components/ly/dx/panel/`](components/ly/dx/panel/), [`style/doctorio-panel.scss`](style/doctorio-panel.scss) |
| Words (English and Arabic) | [`components/kalio/i18n/ly.en.ts`](components/kalio/i18n/ly.en.ts), [`ly.ar.ts`](components/kalio/i18n/ly.ar.ts); the skin's own words in `skin.json` "words" |
| Release notes, Layout id, checks of each version | [`LAYOUT.md`](LAYOUT.md) |
| The base this Layout is a skin of | [`BASE.md`](BASE.md) |
| Checks and release tooling | [`scripts/`](scripts/) (`run-checks.sh`, `fast-checks.config.mjs`, `release.sh`, `prod-check.mjs`, `checkout-walk.mjs`, `publish-github.sh`) |
| Selldone storefront's original README | [`README.selldone.md`](README.selldone.md) |

## Credits and license

Built on the official [Selldone Storefront](https://github.com/selldone/storefront) (MIT License, © Selldone); see [`LICENSE.md`](LICENSE.md). {{photo_credit}} Part of **[Selldone Custom Layouts](https://github.com/selldone-custom-layouts)**.
