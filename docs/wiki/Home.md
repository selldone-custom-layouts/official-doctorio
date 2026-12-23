# Doctorio Care Directory

![Doctorio Care Directory on desktop and phone](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/cover.jpg)

**Doctorio Care Directory** is a custom storefront **Layout** for Selldone shops: a directory of doctors, dentists, therapists and veterinarians with appointment booking. It is built on Selldone's **listing** module. Each specialist is a listing item linked to a SERVICE product that carries Selldone's native appointment settings (time zone, open days and hours, capacity). A visitor searches by name, specialty or city, opens a profile, picks a day and an hour from the clinic's calendar, fills in the clinic's own visit form and books. The cart, the checkout and the order page speak of visits, not of parcels. Everything is drawn in **one colour family** (every ground, plate, line and word, and the dark footer, follow the palette's hue) and **one shape language** (a circle for round things, 14 px panels, 10 px inner parts). Light is the default, with a dark mode in the same family. It says **cart**. The base's words (header, cart, checkout, account, pages) are in English and Arabic (right to left); the directory's own words (search, profile, booking, the visit page) are in English only for now.

It runs on **[doctorio.selldone.shop](https://doctorio.selldone.shop)**, a domain of the Selldone shop Doctorio, and it is also that shop's default Layout (see [Go Live](Go-Live)). It is built on the official [selldone/storefront](https://github.com/selldone/storefront), so Selldone's basket, checkout, payments and orders keep working underneath a new design.

A visit is booked in one of two ways. The visit's product decides which:

- **Book now, pay the clinic.** The product's pricing is agreed, not fixed. Nothing is charged at booking. The profile's fee is shown as the amount to pay at the visit, and the clinic prices and bills the order from its dashboard.
- **Booking deposit.** The product's pricing is fixed and its price is lower than the fee on the profile. The deposit is paid online at checkout and the clinic bills the rest. When the price is the same as the fee, the full fee is charged at booking.

## Start here

| I want to… | Page |
| --- | --- |
| Have an AI agent set it up on my shop | **[Install with AI](Install-with-AI)** |
| Set it up myself | [Manual Setup](Manual-Setup) |
| Know what my shop's data needs | [Shop Requirements](Shop-Requirements) |
| Build, upload and verify a release | [Build and Upload](Build-and-Upload) |
| Put it live on my shop or one domain | [Go Live](Go-Live) |
| Change the name, sections, pages, photos, languages | [Customize](Customize) |
| Change the colours, dark or light, the visitor switcher | [Theme and colours](Theme-and-colours) |
| Fix a problem | [Troubleshooting](Troubleshooting) |

## How a Selldone Layout works (one minute)

1. A **Layout** is a complete storefront app (Vue 3) that runs on Selldone's own servers instead of the default storefront.
2. You build it, zip it, and **upload** it to your Selldone developer account with the official [selldone-cli](https://github.com/selldone/cli). Each upload is a new **version**.
3. You **attach** a version to your shop, or to one domain of it.
4. Selldone injects **your** shop into the Layout: its title, the listing (its specialties, profiles and search settings), the visit products with their calendars and forms, payment methods, guides, languages, currencies and settings. No specialist, fee or opening hour of Doctorio is hard-coded. The shop-specific parts are the four photos in `skins/doctorio/photos/` and one list in the code: the ten city centres of the search's "Near" field (see [Shop Requirements](Shop-Requirements#the-near-field)). Another shop that imports the Layout gets its own data.

## The look

| Part | Doctorio |
| --- | --- |
| Grounds | a white page with soft tint bands; white cards with a hairline; the footer and the specialist panel in the family's darkest shade. The values of each palette are on [Theme and colours](Theme-and-colours) |
| Action colour | Green `#17745a` on every button, chosen state and link; in the booking box the open days and hours sit on the soft action tint and the chosen one on the action colour |
| Portraits | each specialist's own photo (the listing item's main image); a profile without one shows a person icon; a rating shows only when a profile has real reviews |
| Type and icons | Bricolage Grotesque for headings and the wordmark; Figtree for reading, buttons and the nav; inline line icons; a cross mark beside the wordmark |
| Shapes | one shape language: a circle for round things, 14 px for panels and photos, 10 px for inner boxes (buttons, fields, day and hour tiles), pills for chips |
| Buttons | flat; hover changes the colour only; no line under any word or icon; one inset focus ring per control |
| Photos | four photo slots (the hero, About, How booking works, the specialist panel); without its photo the hero shows live portraits of specialists |
| Theme | light by default; the other mode in the same family (for Green: page `#0a110e`, cards `#131f1a`, words `#e7f4ee`, links `#6ec1a4`); five palettes (Green, Teal, Blue, Coral, Plum) and a custom colour, each re-tinting the whole page; a visitor switcher (a footer row) on the showcase shop only (see [Theme and colours](Theme-and-colours)) |
| Languages | English and Arabic for the base's words, English only for the directory's own words; the language and currency pill in the header |

## What you get

- **Header:** one white bar that sticks. On the left the cross mark and the wordmark (your shop's title), then **Specialties ⌄** (every specialty with the face of its first specialist, and "See all specialists"), Find a specialist, Health guides, Help and My visits. On the right: search, the language and currency pill, the account, the cart with its count and **Find care**. The search suggests while you type (up to six specialists with their fee, and "See every result"); when the words find no one it lists the closest matches; Enter opens the specialist search. Specialties ⌄ opens on a click; a second click, Esc or a click outside closes it. On a phone (979 px and narrower): the menu button, the mark, search and the cart; the menu is a panel from the left with the specialties, the pages, the account and a "Language & currency" row. There is no bottom tab bar.
- **Home,** in this order (a section without its data hides itself):
  1. **Hero and search:** the directory's title, the headline, the directory's own description and a search panel (name, specialty or clinic, with suggestions while typing; the specialty; a city) that opens the specialist search. Beside it the `hero-back` photo; without the photo, live portraits of specialists.
  2. **Browse by specialty** on a tint band: every specialty as a card with the faces of its first specialists, its name and its description. The columns follow the number of specialties.
  3. **New on <shop>:** the newest profiles as compact cards (portrait, name, specialty, fee, city) and a link to every specialist.
  4. **How booking works** on a tint band: three numbered steps beside the `how` photo. The third step follows your guest checkout setting.
  5. **Health guides:** the three newest posts of the shop's blog as cards. Hidden without posts.
  6. **Are you a specialist?:** one dark panel with the `parallax` photo and a link to the Contact page.
- **The directory** (`/listing` and `/listing/<specialty>`): the title band with the listing's (or the specialty's) own title and description. Filters: a text search with suggestions, the specialty, **Near** (a city, or "Use my location", with a radius), then every filter of the listing's own search settings. Sort: Newest, Top rated, Most viewed. One specialist per row: portrait, name, specialty and clinic, city, the first lines of the story, **Next available** from the live schedule and capacity, the fee, **See times** and Compare. The list shows 12 at a time with "Show more". The whole search state is in the address, so a result can be shared. When a search or a filter narrows the list, the page says how many specialists match. When the words find no one, it lists the closest matches and says so. On a small screen the filters fold behind a Filters button.
- **A specialist's profile** (`/listing/<specialty>/<specialist>`): the head card (portrait, name, specialty and clinic, city, the listing's badges, visit types, the fee, and "No payment to book" or "Deposit to book"), About and Services, Details (experience, languages, education, license, visit length), Location and hours (the address, "Open in maps", the week's hours), Reviews, and "Ask a question before you book" (for signed-in visitors). The booking box sticks on the right; on a phone it comes right after the head card. "Add to compare" sits under it.
- **Booking box:** a month calendar with the open days marked (up to three months ahead), then the open hours of the chosen day as Morning, Afternoon and Evening. Seats are read live: a full hour cannot be picked, and an hour that several patients share shows how many seats are left once someone has booked into it. Times are in the clinic's time zone. Then the clinic's own visit form (the product's inputs, such as visit type and reason), a summary (when, length, the answers, the fee and what is due now) and one line on how the booking is confirmed (at once, or after the clinic's review). The button reads "Book this time" or "Book with a $10 deposit". A visit already in the cart can be moved to another time. Where guests cannot book, the visitor signs in first and the selection is kept.
- **Compare** (`/listing/compare`): the chosen specialists side by side (specialty, fee, reviews, where, phone, website).
- **Cart and checkout:** a cart drawer and a cart page. Each visit shows its day and time (a window when the hour is shared), the visit type, the reason and the other answers, with "Change the time or the details". A visit has no quantity stepper and no delivery row. A time that has passed is said on the line. The receipt reads "To pay at your visit" and "Due now $0.00" for visits paid at the clinic, or "Booking deposit" and "Due now" for deposit visits. The checkout has the steps Cart, Details and Confirm (Payment when something is due). It asks for the email, the phone and a note for the clinic, and for an address only when a visit's type is a home visit. The button is "Confirm booking", or it goes on to Selldone's payment window.
- **The visit page** (the order): four steps (Booking received, Confirmed, Visit in progress, Visit completed); each visit with its day and time, the state of its reservation (time held, waiting for the clinic's confirmation, confirmed, cancelled) and the answers; the address of a home visit; **Payments** (what was charged at booking, or the fee to pay at the clinic, then every bill the clinic issues, with "Pay online" when the shop has an online way to pay); and a chat with the clinic. A cancelled or declined booking says so.
- **My visits and the account:** the account has Overview, My visits, Addresses and Profile. My visits lists each booking with its visits (specialist, day and time, reservation state), where it stands and what is paid or still to pay. Sign-in is a sheet with your shop's own ways in.
- **Content pages:** Health guides (the shop's blog: the newest guide as a featured card, then the others with a search) and each guide, Help (the shop's FAQ), About (your text beside the `about` photo, then the specialties, how booking works and the specialist panel), Terms, Privacy, Contact (the address, phone and email, a map and a message form) and a 404 inside the Layout with a search. Until you write them, About shows a short text labelled as a sample, and Help, Terms and Privacy say the page is not published yet.
- **Footer:** the family's dark band: your shop's name with the directory's description; Specialties (the first five and "All specialists"); Patients (How booking works, My visits, Your account, Health guides, Help); your shop's column (About, Contact, the email and the phone). Then the Theme row (showcase only) and the legal row (Privacy, Terms, Help, Selldone's cookie settings, your social links and the copyright).

Doctorio is a skin of the shared Layout base (see [`BASE.md`](https://github.com/selldone-custom-layouts/official-doctorio/blob/main/BASE.md)) and keeps its buy flow underneath (Selldone's and the base's scripts for the cart, checkout, order, account and sign-in). Its colours, type, shapes, home sections and photos are its skin's (`skins/doctorio/skin.json`); the directory pages and the booking box are its own (`pages/listing/`, `components/ly/dx/`).

## Screens

| Desktop | Phone |
| --- | --- |
| ![Home](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/desktop-home.jpg) | ![Home on a phone](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/phone-home.jpg) |
| ![A specialty](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/desktop-category.jpg) | ![A specialty on a phone](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/phone-category.jpg) |
| ![A specialist's profile and booking](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/desktop-product.jpg) | ![A specialist's profile and booking on a phone](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/phone-product.jpg) |
| ![The cart with a visit](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/desktop-cart.jpg) | ![The cart with a visit on a phone](https://raw.githubusercontent.com/selldone-custom-layouts/official-doctorio/main/docs/screenshots/phone-cart.jpg) |

Photos: see `skins/doctorio/photos/` and their licence notes in `LAYOUT.md`.

## Tested

Before an upload the release script loads the production bundle through the live shop's own HTML and stops if a page does not draw. The kit's fast checks (ring, card-edge, contrast, shape) ran on the dev server for the current version, each at `TOTAL 0`. What else was checked for it is in the repository's [`README.md`](https://github.com/selldone-custom-layouts/official-doctorio/blob/main/README.md#tests).

## Links

- Live shop: <https://doctorio.selldone.shop>
- Repository: <https://github.com/selldone-custom-layouts/official-doctorio>
- What Doctorio is, how booking, deposits and paying at the clinic work, known limits, checks and releases: [`LAYOUT.md`](https://github.com/selldone-custom-layouts/official-doctorio/blob/main/LAYOUT.md); the base it is skinned from: [`BASE.md`](https://github.com/selldone-custom-layouts/official-doctorio/blob/main/BASE.md)
- All official custom Layouts: <https://github.com/selldone-custom-layouts>
- Selldone: <https://selldone.com>
