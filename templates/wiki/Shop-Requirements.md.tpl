# Shop Requirements

{{Name}} is a directory with appointment booking. It reads Selldone's **listing** module for the specialists and one SERVICE product per specialist for the visit. No specialist, fee or hour of {{shop}} is hard-coded. Here is what your shop needs so that each part looks and works as it does on [{{domain}}](https://{{domain}}). A part with no data hides itself or shows a plain empty state; no fact is invented to fill one.

## Settings (yours to choose)

| Setting | What to set | What the Layout does |
| --- | --- | --- |
| **OAuth client id** | Set it up for your shop first | Sign-in uses your shop's own sign-in. Without it, sign-in leaves for Selldone and shows an error. |
| **Business model** | {{shop}} is a marketplace: each specialist is a vendor with one vendor product, for that specialist's visit | In a marketplace shop a visit can be booked only when its product has a vendor product, and the booking takes that vendor product's price. Without one the booking box says "This specialist is not taking online bookings yet." In a single-seller shop the visit product's own price is used. |
| **Shop title** | The name you want read | It is drawn as the wordmark (with a capital first letter) beside the cross mark, and it is the footer's name, the home's "New on <shop>" and the page titles. |
| **Guest checkout** | Your choice | When guests may book, the booking goes straight to the {{basket}}. Otherwise the visitor signs in first and the chosen day and time are kept. The third step of "How booking works" on the home follows this setting. |
| **Payment methods** | An **online** payment gateway in the visit's currency, if any visit is on fixed pricing (a deposit or the full fee at booking) | Selldone's payment window opens after the checkout. Without an online gateway the checkout says that online payment is not available, keeps the {{basket}} and shows no button. Visits on agreed pricing need no gateway: nothing is charged at booking. On the visit page a clinic's bill offers "Pay online" only when the shop has an online way to pay in the bill's currency. |
| **Checkout map** | On or off | Only for the address of a home visit. On: the address sheet has a map and a pin. Off: it is a short form with search. |
| **Login modes** | Your choice | The sign-in sheet shows your shop's own ways in. |
| **Currency, country, language** | Your market | Fees and amounts, and the language and currency pill in the header (the phone menu's "Language & currency" row). The base's words are in English and Arabic; the directory's own words (search, profile, booking, the visit page) are in English only for now. See [Customize](Customize#languages). |
| **Home of the domain** | The shop page | The designed home is the shop page. A Page Builder page set as Home replaces it on `/`. |

## The listing

Switch the listing module on for your shop. The Layout reads these parts of it:

- **Title and description** of the listing: the hero's first line and text on the home, the title band of the specialist search, the footer's line and the breadcrumbs.
- **Search settings › text › placeholder:** the placeholder of the search fields.
- **Search settings › filters:** each filter with a key, a label and a list of options becomes a filter of the specialist search. A filter with up to four options is drawn as buttons, a longer one as a select. A filter without options is not drawn. {{shop}} has gender, language, visit type and state.
- **Search settings › location:** when it is enabled, the home and the search show the **Near** field and "Use my location". Its radius options and its default radius are used (5, 10, 20, 50 and 100 km, and 20 km, when they are not set).

## Specialties (listing categories)

- Each **top-level category** of the listing is a specialty: a row in **Specialties ⌄** and the phone menu, a card on the home, an option in the search's Specialty field, a link in the footer (the first five) and its own page at `/listing/<its address name>`.
- Give each one a **title** and a short **description**: the home's card and the specialty's title band show both.
- A specialty needs no photo. It shows the portraits of its first specialists.

## Specialists (listing items)

One listing item per specialist.

| Field of the item | Where it shows |
| --- | --- |
| **Title** (the specialist's name) | Everywhere the specialist is named |
| **Main image** | The portrait on cards, the profile, the home and the menus. Without one, a person icon |
| **Category** | The specialty |
| **Subtitle**, written as `Specialty · Clinic` | The line under the name. `meta.specialty` and `meta.clinic` are used first when they are set |
| **Description:** a paragraph about the specialist, then a line that says `Services`, then one service per line | "About" and the "Services" list on the profile; the paragraph's first lines on the search card |
| **Price**, **currency** and **price unit** | The visit fee ("$60 per visit"; the unit is "visit" when none is set). This is the fee the patient sees; what a booking charges comes from the visit's product (below) |
| **City** and **address** | The place on cards and the profile. A two-letter state is read from `meta.state`, or from the end of the address (", TX") |
| **Latitude and longitude** | The **Near** search (distance from a city or from the visitor) and "Open in maps" on the profile |
| **Opening hours** (a day with an opening and a closing time) | "Location and hours" on the profile. These are the clinic's hours; the bookable hours come from the visit's product |
| **Badges** (the listing's item badges) | Chips on the profile's head card |
| **Reviews** | The rating on cards and the profile, only when the profile has real reviews; the Reviews block on the profile |
| **Phone**, **website** | Rows of the compare page |
| `meta.product_id` | The id of the specialist's visit product. **Needed for booking** and for "Next available" |
| `meta.session_min` | The visit's length in the booking box and in Details. Without it the box says "1 hour slot" |
| `meta.visit_types` (a list) | Chips on the profile's head card |
| `meta.experience_years`, `meta.languages` (a list), `meta.education`, `meta.license` | The Details block of the profile |

## The visit (one SERVICE product per specialist)

The product named in `meta.product_id` is what a patient books. The Layout draws its own booking box from the product's native settings; availability rules and seats stay Selldone's.

- **Type:** SERVICE. Give the product the **same title** as the specialist: the visit's own page finds its profile by that title.
- **Appointment outputs:** the **time zone**, the bookable **hours of each weekday** and any **blocked dates**. Without a time zone or weekday hours the booking box says "Online booking is not set up for this specialist yet."
- **Capacity** per hour: the booking box reads the seats left in each hour live and closes a full hour. With more than one seat an hour the patient books the hour as a window ("10:00 – 11:00 AM") and the clinic confirms the exact time.
- **Approval** (automatic, or the clinic's manual review): the booking box, the {{basket}} and the visit page say which.
- **Inputs** (the clinic's visit form): text, select and switch fields, with their titles, hints and defaults. They are asked in the booking box, shown on the {{basket}} line and kept with the order. A single-choice field must be answered before booking.
  - A field titled **Visit type** has two effects. An answer with "home" in it makes the checkout ask for an address. An answer such as "Video" or "Phone" changes "Pay at the clinic" to "Pay the clinic directly".
- **Message** of the product: shown as a short intro above the visit form.
- **Pricing** decides what a booking charges:
  - **Agreed** (any pricing that is not fixed): book now, pay the clinic. Nothing is charged at checkout. The profile's fee is shown as the amount to pay at the visit. The clinic then sets the price on the order and issues a bill for it from the dashboard.
  - **Fixed**, with a price **lower than the profile's fee**: the price is a **booking deposit**, paid online at checkout. The clinic bills the rest and any extra services; each bill appears on the visit page.
  - **Fixed**, with a price equal to the profile's fee: the full fee is charged at booking.

  In a marketplace shop the price is the vendor product's.

## The Near field

The Near field offers a list of cities and "Use my location". The city list is the one thing about a shop that is written in the code: ten United States city centres in `components/ly/dx/dx-data.ts` (`DX_CITIES`), because the radius search needs a centre point. For another country, change that list and release a new version. "Use my location" works anywhere, and the browser's location is never stored or put in the address. To hide the Near field, switch the location search off in the listing's search settings.

## Photos for the photo slots

{{Name}} has four **photo slots**. Each reads one file from `skins/{{name}}/photos/` in the repository. The repository ships all four for {{shop}}:

| File | Size |
| --- | --- |
| `hero-back.webp` (beside the home's hero) | 2000 × 1250 |
| `about.webp` (the About page) | 1200 × 800 |
| `how.webp` (How booking works, on the home and on About) | 1200 × 1500 |
| `parallax.webp` (the "Are you a specialist?" panel) | 2400 × 1100 |

- Without `hero-back.webp` the hero shows live portraits of your specialists. Without `how.webp` or `parallax.webp` those two sections are drawn without a photo.
- The photos are part of the Layout, so a new one needs a new release. See [Customize](Customize#photos).
- Every other picture is your shop's own: the specialists' portraits and the guides' covers.

## Content

- **Blog posts** with **cover images** are the **Health guides**. The home shows the three newest; the guides page shows the newest as a featured card and the others with a search. Without posts the home's section is hidden. Selldone's demo posts are not shown on the home.
- **FAQ** entries are the **Help** page, grouped by each entry's first tag. Until you add some, Help says that the questions are not published yet and links to Contact.
- **About us, Terms, Privacy, Contact us** pages (Selldone's shop profiles). About shows your text beside the `about` photo; until you write it, a short text built from the listing's description, labelled as a sample. Terms and Privacy say the page is not published yet until you write them.
- **Shop info:** the address, phone and email show on Contact; the footer shows the email and the phone, and the phone menu the address and the phone; the location is the pin of Contact's map; the city stands beside the copyright.
- **Social links:** shown in the footer's legal row.
- {{Name}}'s footer does not read a Selldone footer menu: its columns come from the listing's specialties and the Layout's own pages.

## Checklist

- [ ] The shop's OAuth client id is set up
- [ ] The listing module is on, with a title, a description and search settings (filters with options; location on or off)
- [ ] Listing categories for the specialties, each with a short description
- [ ] One listing item per specialist: name, portrait, `Specialty · Clinic` subtitle, description with a `Services` list, fee and unit, city and address, coordinates, opening hours
- [ ] Each item's `meta.product_id` names its visit product; `session_min`, `visit_types` and the Details fields are filled in where you have them
- [ ] One SERVICE product per specialist, titled as the specialist, with a time zone, weekday hours, capacity and approval
- [ ] The visit form (inputs) asks what the clinic needs; a "Visit type" field if you offer home or video visits
- [ ] Pricing chosen per visit: agreed (pay the clinic) or fixed (a deposit or the full fee)
- [ ] In a marketplace shop: a vendor and a vendor product for each specialist
- [ ] An online payment gateway, if any visit is on fixed pricing
- [ ] The city list of the Near field fits your country, or the location search is off
- [ ] Blog posts with covers for the Health guides; FAQ entries; your own About, Terms and Privacy
- [ ] The shop info has an address, a location on the map, a phone and an email
- [ ] The photos in `skins/{{name}}/photos/`: {{shop}}'s kept on purpose, or replaced with yours
- [ ] The domain's Home is the shop page
