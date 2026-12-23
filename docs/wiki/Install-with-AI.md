# Install with AI

An AI coding agent (for example **Claude Code** or **OpenAI Codex**) can set Doctorio up on your Selldone shop. It copies the repository, puts your theme in, checks your shop's data, builds it, proves the built bundle starts, uploads it with the official CLI and puts it live on one domain, while you do the few steps that need you. This page gives you what to prepare, a prompt to paste, and what to expect.

## 1. Prepare (10 minutes)

| You need | Why | Where |
| --- | --- | --- |
| A Selldone shop with the listing module set up: specialties, specialists' profiles and one SERVICE product per specialist | The Layout shows your live data; see [Shop Requirements](Shop-Requirements) | [selldone.com](https://selldone.com) |
| Your shop's **OAuth client id**, set up for the shop | Shopper sign-in. Without it, sign-in leaves for Selldone and shows an error. **Do this first.** | Shop dashboard (the shop's login / OAuth client settings), or the Selldone MCP connector (`selldone_shop_client_list`, `selldone_shop_client_create`) |
| Your shop's **handle** (the name in `name.myselldone.com`) and **shop id** | The agent uses them in `.env` and when attaching | Shop dashboard |
| Your shop's title | The title is drawn as the wordmark (with a capital first letter) and names the shop in the footer and the page titles | Shop dashboard |
| Your theme | One file for the colours | You choose: a palette (`green`, `teal`, `blue`, `coral`, `plum`) or a brand colour `#RRGGBB`, and light or dark. The whole page takes the colour's family, not only the buttons |
| A domain to try it on | Doctorio goes live on one domain first; the whole shop only when you say | A domain of your shop, for example `shop.example.com` (see [Go Live](Go-Live)) |
| A GitHub account | Your own copy (fork) of this repository | [github.com](https://github.com) |
| A computer with **Git**, **Node.js 22.15 or newer**, **Python 3** (as `python`) and **Bash** (Git Bash on Windows) | Building and packaging | — |
| **Playwright** with its Chromium, installed anywhere on that computer | Every release loads the built bundle in a headless browser before it uploads (step 5b of `scripts/release.sh`); the checks use it too | `npm i playwright` and `npx playwright install chromium` in a folder of your choice |
| An AI coding agent that can run terminal commands | Does the work | Claude Code, Codex… |
| Optional: the **Selldone MCP connector** for your shop | Lets the agent attach the Layout and set your Home page for you | [selldone.com/mcp/connections](https://selldone.com/mcp/connections) |
| Optional: your own **photos** for the photo slots | The repository ships the four photos made for Doctorio; you can replace them | Made by you, with the exact names and sizes in [Customize](Customize#photos) |

**Your part.** Only you should do these, and the agent will ask you when the time comes:

- **Sign in to the Selldone CLI.** Run `selldone`, choose **Login**, approve the sign-in in your browser and type your **2FA code**. Never give a password or code to the agent.
- **Approve the GitHub fork** (or create the repository yourself).
- **Attach the Layout to your domain or shop,** unless the agent has the Selldone MCP connector.

**Your settings stay yours.** Guest checkout, payment methods, the pricing of your visits, the checkout map and login modes are set by you in the dashboard. Doctorio works with whatever you choose (see [Shop Requirements](Shop-Requirements)); the agent must not change them.

## 2. Paste this prompt into your agent

Fill in the values in braces first.

```text
Set up the Selldone custom Layout "Doctorio Care Directory" on my Selldone shop.

My shop handle: {SHOP_HANDLE}        (as in {SHOP_HANDLE}.myselldone.com)
My shop id: {SHOP_ID}
My GitHub account: {GITHUB_USER}
New Layout package name (lowercase, permanent, unique to me): {PACKAGE}   e.g. myshop-classic
My theme: {THEME}   e.g. palette "green", light   or   brandColor "#F5C400", dark
Where it goes live first: {DOMAIN}   one domain of my shop, e.g. shop.example.com
(The whole shop only when I say so.)
Playwright on this computer: {PLAYWRIGHT}   the folder that holds node_modules/playwright

Source: https://github.com/selldone-custom-layouts/official-doctorio (branch main)
It is based on the official Vue 3 storefront, https://github.com/selldone/storefront.

Before you change anything, read completely: README.md, LAYOUT.md, BASE.md, AGENTS.md (its "Theme"
and "Words and languages" sections), every file in docs/wiki/, and
.ai-agent/AGENTS.md, .ai-agent/SKILL.md, .ai-agent/AI_WORKFLOW.md.

Then:
0. Check that my shop has an OAuth client for sign-in (Selldone MCP: selldone_shop_client_list).
   If it has none, stop and tell me how to add it. Do not create one without asking me.
1. Fork the repository to my GitHub account (or create {GITHUB_USER}/{PACKAGE}) and clone it
   with git. Run npm run setup (Selldone's six modules in modules/), then apply the patches:
   for p in components translate; do git -C modules/$p apply ../../patches/modules-$p.kalio.patch; done
   Keep https://github.com/selldone/storefront as a fetch-only "upstream".
2. npm install --force. Put my shop in .env: VITE_APP_SAMPLE_SHOP_NAME={SHOP_HANDLE},
   and my currency, country and language. Run the dev server (npm run serve, port 9330) and
   check the home, a specialty, a profile with its booking box, the cart and the checkout
   against my shop. Compare my shop's data with docs/wiki/Shop-Requirements.md and tell me what
   is missing (the listing's title, description and search filters, specialties with
   descriptions, listing items with a portrait, subtitle, fee, city, address and coordinates,
   each item's meta.product_id, SERVICE products with a time zone, weekday hours, capacity and
   a visit form, a vendor product per specialist in a marketplace shop, an online gateway for
   fixed-price visits, blog posts with covers, FAQ, About/Terms/Privacy) instead of hard-coding
   anything. The Near field's city list is in components/ly/dx/dx-data.ts (DX_CITIES): ask me
   which cities to list. Do not change my shop's data without asking me.
3. Name: Doctorio draws my shop's title as its wordmark. Keep BRAND.name null in
   components/kalio/kalio-brand.ts unless I ask for a different name.
   Photos: the four photo slots read skins/doctorio/photos/<slot>.webp (hero-back, about, how,
   parallax; names and sizes in docs/wiki/Customize.md). The four photos in the repository
   were made for Doctorio. Ask me whether to keep or replace them. Add only photos I give
   you, with the exact names and sizes.
4. Theme: edit only components/ly/ly-theme.settings.ts, as AGENTS.md "Theme" says.
   Set my palette or brandColor (with textOnBrand), and mode. Keep themeSwitcher "showcase"
   unless I asked for my visitors to have the switcher ("on") or none ("off").
5. In manifest.json set "package" to {PACKAGE}, "name" to a display name of at least
   8 characters (my shop's name plus a word for the look is fine), "version" to 1.0.0 and a
   one-sentence "description". The description is what Selldone shows for the Layout and
   later uploads do not change it, so get it right before the first upload. Leave
   deploy_server and deploy_path as they are. The package name is permanent after the first
   upload. Update selldone-layout.json (name, package, live address) to match.
6. Install the official CLI (npm i -g selldone-cli) and clone https://github.com/selldone/cli
   for its packager. Ask me to sign in to the CLI myself (I type my 2FA code). Never print or
   store tokens, never type a password or 2FA code for me.
7. Release with:
   PW={PLAYWRIGHT}/node_modules/playwright/index.js SELLDONE_CLI_SRC=<cli clone> \
     bash scripts/release.sh 1.0.0 desk
   Step 5b of release.sh loads the built bundle through a live shop's own HTML
   (SHOP_URL, by default https://doctorio.selldone.shop) and walks home, a specialty, a profile, a
   visit's page, the health guides, a guide, the cart with one visit and the checkout;
   it must print PROD-CHECK OK, or
   nothing is uploaded. Read my new Layout id (printed after this first upload), then verify
   with node --use-system-ca scripts/kalio-verify-deploy.mjs <cli root> <layout id> dist/app:
   extracting false, error null, js_match and css_match true. Every later release:
   LAYOUT_ID=<id> PW=... SELLDONE_CLI_SRC=<cli clone> bash scripts/release.sh <new version> desk.
   Never reuse a version number. The build must stay at 300 files or fewer (release.sh
   refuses more).
8. Pin the exact version (never "latest") on {DOMAIN} only: api.shops.domains.layout.set on
   that domain, mode private, and set that domain's Home to the shop page. Do not touch the
   shop default. Only if I ask for the whole shop: api.shops.layout.set, mode private, and
   make every domain inherit it. Without the MCP connector, tell me the dashboard steps.
9. Open https://{DOMAIN} without a query and confirm window.sdShopLayout names the new
   release. Check it on a phone-sized screen too. If I chose a brand colour, run the contrast
   check from docs/wiki/Theme-and-colours.md; it must print TOTAL 0. Send me screenshots.
10. Commit and push to my repository. Report what you did, what you could not test, and what
   is mine to set (OAuth client, guest checkout, payment methods, the pricing of my visits,
   login modes, photos for the photo slots).

Do not change my shop's settings (guest checkout, payments, the visits' pricing, login modes).
Do not place real bookings. Run browser checks one at a time.
```

## 3. What the agent does

1. **Checks sign-in:** the shop's OAuth client, before anything else.
2. **Forks and clones** the repository, fetches Selldone's six modules (`npm run setup`, into `modules/`) and applies the two patches in `patches/`.
3. **Installs and configures** `.env` for your shop, then runs the dev server on port 9330. In development the Layout reads your shop's public data from Selldone.
4. **Checks your data** against [Shop Requirements](Shop-Requirements): the listing and its search settings, the specialties, the profiles (portrait, subtitle, fee, city, address, coordinates, the link to the visit product), the visit products (time zone, hours, capacity, the visit form, pricing), a vendor product per specialist in a marketplace shop, an online gateway for fixed-price visits, guides with covers, FAQ and the shop's pages.
5. **Leaves the name to your shop:** the wordmark, the footer's name, the tab icon and the page titles come from your shop's title (`BRAND.name` stays `null` in `components/kalio/kalio-brand.ts`).
6. **Sorts out the photos** in `skins/doctorio/photos/`: keeps or replaces Doctorio's four as you say (see [Customize](Customize#photos)).
7. **Sets your theme** in `components/ly/ly-theme.settings.ts` (see [Theme and colours](Theme-and-colours)).
8. **Sets your identity** in `manifest.json`: the package name, a display name, a description and a first version.
9. **Releases** with `scripts/release.sh`: build, SVG flattening, safety checks, the production-bundle check, packaging, upload with the official CLI and a server check. See [Build and Upload](Build-and-Upload).
10. **Goes live** by pinning the exact version on your domain, and setting that domain's Home to the shop page. See [Go Live](Go-Live).
11. **Verifies** the live HTML and takes screenshots.

## 4. Check the result yourself

- Open your domain. You should see one white header with the cross mark and your shop's title, **Specialties ⌄**, Find a specialist, Health guides, Help and My visits; then the hero with a search panel (name, specialty, city) beside a photo, and "Browse by specialty" on a soft tint band. Not Selldone's default home.
- If you picked another palette or a brand colour, the bands, the plates and the footer take its hue too, not only the buttons.
- Open a specialist, pick a day and an hour, answer the visit form and press **Book this time**: you land on the cart, which shows the visit with its day, time and answers. Take the visit out again if it was only a test.
- Tap the account, then Sign in: the sign-in sheet opens with your shop's own ways in. It should never end on an error page at Selldone.
- Go on to the checkout: the steps read Cart, Details and Confirm (Payment when a deposit is due). It asks for an email, a phone and a note for the clinic, and for an address only for a home visit.
- A specialist with a person icon in place of a portrait has no main image on its listing item. "Online booking is not set up for this specialist yet." means its visit product is missing, or has no time zone or weekday hours (see [Shop Requirements](Shop-Requirements#the-visit-one-service-product-per-specialist)).
- About shows a short text labelled as a sample, and Help, Terms and Privacy say the page is not published yet, until you write those pages in Selldone.
- If something is off, see [Troubleshooting](Troubleshooting).

## What the agent must never do

- Type a password or a 2FA code, or print or store a token.
- Change your shop's settings or data without asking (payments, guest checkout, login modes, specialists, visits and their pricing).
- Place a real booking.
- Hard-code your specialists, fees, specialties or hours into the Layout. A gap in your data is reported to you, not filled in the code.
- Reuse a version number, or pin `latest`.
- Upload a build whose production-bundle check failed.
- Move the shop default when you asked for one domain.

## Tips for working with the agent

- Let it work on its own: the prompt has everything it needs. Answer only the sign-in, photo and attach steps.
- To change the colours later, ask in plain words ("make it dark", "use the teal theme", "my brand colour is #F5C400"). The agent edits one file and releases a new version.
- If you change your mind about a design, ask for **2–3 mockups first**, then pick one.
- Every new upload needs a **new version number**. Ask the agent to bump it each time.
- Selldone limits how many requests one address may send in a minute: ask the agent to run its browser checks one at a time.
