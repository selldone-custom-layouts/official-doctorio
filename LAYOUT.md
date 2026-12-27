# Doctorio Care Directory — release notes

**Doctorio Care Directory** (package `doctorio-care-directory`, Layout id 66) is the Layout of the Selldone shop
**Doctorio** (shop 16227, xapi `doctoriom6`), built for **doctorio.selldone.shop**. It is a skin of the Layout base
(see [`BASE.md`](BASE.md)), started from its sister Layout Listio (a services-booking marketplace on the same base)
and carrying Doctorio's own directory pages on top. The flows and the checks are the base's.

## Setup

| Area | What is set |
| --- | --- |
| Repo | `doctorio-layout`, branch `main`; remote `upstream` (selldone/storefront, fetch only, push disabled); `origin` = `selldone-custom-layouts/official-doctorio` once published (`scripts/publish-github.sh`) |
| Names | `manifest.json` and `selldone-layout.json` from the skin (`package` `doctorio-care-directory` is permanent; Selldone keeps the description of the first upload, 1.0.0) |
| Dev server | port **9330**, shop `doctoriom6` (`.env`); `npm run serve` |
| Skin | `skins/doctorio/skin.json`: Green (brand, seed `#17745a`), Teal, Blue, Coral, Plum; Bricolage Grotesque over Figtree; radius 14 / 10 px; basket word "cart"; the skin's words; four photos |
| Prefix | `dx-` for classes, `Dx` for components, `dx.*` for words, `components/ly/dx/` (the ported directory code and the code renamed from Listio's `li-` share it) |
| Built from | base `c2670d0` (scaffold `d73400d`), then Listio's code from its scaffold `1d08699` to `88d9f0e` (`deda8df`), renamed to `dx` (`12c72fa`) |

## What the Layout is (1.1.2)

A directory of doctors, dentists, therapists and veterinarians with appointment booking, on Selldone's **listing
module**. A specialist is a listing item; the visit is the SERVICE product named in the item's `meta.product_id`,
with Selldone's native appointment settings. Nothing about the shop is written in code: names, prices, hours,
specialties and filters are read live.

| Part | What it is | Files |
| --- | --- | --- |
| Data | The listing's info, categories (specialties), items, one item, the visit product and the live seats per hour, through the storefront's axios and `window.XAPI`; one shared store of the directory (`dxDir`) for the shell and the pages; the visit on a cart or order line (`dxVisitWhen`, `dxVisitAnswers`, `dxVisitType`); the booking deposit (`dxOffer`, `dxIsDeposit`, `dxDepositNote`, `dxDepositLines`, `dxProfileOfProduct`) | `components/ly/dx/dx-data.ts` |
| Look | Family tokens only (`--ly-*`): white cards with a hairline on the family's lightest band, the deep family ink, open days and hours on the soft action tint, the chosen one on the action colour; Bricolage Grotesque 700–800 over Figtree; 14 px panels, 10 px inner boxes, pills and circles; one inset focus ring per control; no underlines | `style/doctorio.scss` (shell, cart, order; from Listio), `style/doctorio-dir.scss` (the directory), both loaded last in `StorefrontApp.vue` |
| Header | The cross mark and the wordmark, Specialties (the base's `#dd-shop` menu, listing the listing's categories with a face each), Find a specialist, Health guides, Help, My visits; search (the directory's own search while typing; Enter opens `/listing?q=`), the language and currency pill, account, cart, "Find care". Phone: `.menu-btn`, mark, search, `.bag-btn`; the panel lists the specialties and the pages | `components/ly/shell/LyHeader.vue`, `LyLogo.vue` |
| Footer | The family dark: the name and the directory's own description, Specialties, Patients, the shop's pages, the Theme row and the legal row | `components/ly/shell/LyFooter.vue` |
| Home | Six sections through the base's section system, below | `components/ly/home/sections/dx/*.vue`, `components/ly/dx/dx-home.ts`, `sections.json` |
| Specialist search | `/listing` and `/listing/:category`: the title band with the listing's (or the specialty's) own title and description; filters from the shop's own search settings (text, specialty, city or my location with a radius, gender, language, visit type, state), sort; one specialist per row (portrait, name, specialty and clinic, city, the story's first lines, "Next available" from the live schedule and capacity, the fee, See times, Compare); the whole state in the address | `pages/listing/StorefrontPageListing.vue`, `components/ly/dx/DxDoctorCard.vue` |
| Profile | `/listing/:category/:item`: the head card (portrait, name, specialty and clinic, city, real badges, visit types, fee; in deposit mode "from $60 per visit" and "Deposit to book: $10"), then on a phone the booking box, then About and Services, Details, Location and hours, Reviews and "Ask a question" (Selldone's own components, restyled); the booking box sticks on the right | `pages/listing/item/StorefrontPageListingItem.vue` |
| Booking box | Unchanged from 1.0.2 in what it reads and sends: hours from the platform helper `getAppointmentHours`, live seats from the service-capacity endpoint, the hour as a window when `capacity.hourly > 1`, the visit form from `product.inputs`, the answers posted as the basket item's message after add-to-cart, the selection kept across sign-in (sessionStorage), the vendor offer, changing the time of a visit already in the cart. New: its words go through `t()`, the look is the family's, and the saved answers are also written to the store's own cart line so the cart shows them without a reload. 1.1.1: deposit mode (below) | `components/ly/dx/DxBooking.vue` |
| Compare | `/listing/compare`: the chosen specialists side by side (specialty, fee, where, the profile's own meta), a designed empty state under two; Selldone's compare bar restyled | `pages/listing/compare/StorefrontPageListingCompare.vue` |
| Visit product page | `/product/<id>` of a visit (a direct link, or "Change the time" in the cart): the same head card and booking box as a profile; the fee is the profile's (found for the visit), never the product's | `pages/product/StorefrontPageProduct.vue` |
| Cart, checkout | A cart of visits: each line shows the day and time (a window when the hour is shared), the visit type, the reason and the other answers; no count stepper, no stock word, no delivery row, no Delivery step, no "Often added". Checkout asks the email, the phone and a note for the clinic; an address **only when a line's visit type is a home visit** (`has_delivery` is overridden for a service cart). With no payable way the receipt says so and the checkout stays. A line booked with a deposit reads "Booking deposit" and the total "Due now" | `components/ly/shell/LyBagDrawer.vue`, `pages/basket/cart/StorefrontPageBasketCart.vue`, `components/ly/buy/ly-cart.ts` |
| Order page | A booked visit: Selldone's four service-order stages in visit words (Request received, Confirmed, Visit in progress, Visit completed), each visit's reservation state, the visits with day, time and answers, the address only when the order carries one, then **Payments** (what was charged at booking and every bill from the clinic), the messages and Selldone's service tasks | `pages/basket/order/service/dashboard/StorefrontPageBasketOrderServiceDashboard.vue`, `components/ly/dx/DxOrderPayments.vue`, `pages/basket/order/StorefrontPageBasketOrder.vue`, `components/ly/order/od.ts` |
| Account | "My visits" first: the designed order board reads the SERVICE orders (`ORDER_KIND`), `/user/orders/physical` opens it; each row shows its visits (specialist, day and time, reservation state) and "Booking deposit" when it is one | `components/kalio/account/kalio-account.ts`, `KalioOrdersBoard.vue`, `router/StorefrontRouter.ts` |
| Read pages | Health guides (the blog) and Help (the FAQ) in the skin's words; About shows the shop's own text beside the about photo, then the specialties, how booking works and the specialist panel; Help, Terms and Privacy show an honest empty state until the shop writes them (no sample text about another kind of shop); Contact without a shop-hours card; 404 with the directory's search | `pages/official/about-us/`, `pages/faq/`, `components/ly/read/LyLegal.vue`, `pages/errors/404/`, `pages/official/contact-us/` |
| Catalogue | Everything a customer sees as "the catalogue" is `/listing`: `catalogueRoute()` and `dealsRoute()` return it, a product listing address (a product category, `?search=`, a filter) is sent there (`pages/products/StorefrontPageProducts.vue`) | `components/kalio/kalio-catalog.ts` |

## Home

1. **dx-hero** (search): the listing's title as the eyebrow, the headline, the listing's own description, the
   `hero-back` photo (live portraits of four specialists when the skin has no photo), and the search panel (name,
   specialty, city) that opens the specialist search.
2. **dx-specialties** (cards, tint band): every specialty with the faces of its first specialists; the columns
   follow the live count (5, 4 or 3 across; two on tablets, the odd one full width).
3. **dx-new** (row): the eight newest profiles as compact cards and a link to every specialist.
4. **dx-how** (steps, tint band): three steps beside the `how` photo; the third follows the shop's checkout setting.
5. **dx-guides** (posts): the newest health guides; hidden without posts.
6. **dx-cta** (dark): "Are you a specialist?" on the family dark with the `parallax` photo, to the Contact page.

## Booking deposit (1.1.1)

The owner's model: the patient pays a deposit when booking and the rest at the clinic; the clinic can issue bills
afterwards (the rest of the fee, extra services). On Selldone: the visit product's price (the vendor's offer) is
what the cart charges; the specialist's visit fee stays on the listing item (`item.price`, `price_unit`); the
clinic issues **service bills** on the order from the dashboard (`basket.bills`).

- **Deposit mode is decided per visit**: the offer's price is lower than the profile's fee (same currency).
  Otherwise everything is as in 1.1.0 (the full fee is charged at booking) and nothing extra is sent.
- **Profile and booking box**: the head says "from $60 per visit" and "Deposit to book: $10"; the summary has
  "Deposit to book $10, due now" and "At the clinic, from $50: the rest of the fee and any extra services, billed by
  the clinic" (the rest is the fee less the deposit); the button reads "Book with a $10 deposit" and the note says
  only the deposit is charged now. Search and home cards keep the visit fee.
- **How deposit mode reaches the cart and the order**: the booking box knows both prices, so in deposit mode it
  sends, next to the appointment, `preferences.dx_deposit = { fee, currency, unit, item }` (the fee the patient
  saw, and the profile's listing item id). Selldone stores a line's preferences as sent (checked on this shop: the
  note is on the line after a reload, and after changing the time). `dxDepositNote(line)` reads it and lets the
  line's own price have the last word (a line whose price is no longer under that fee is not a deposit). The cart
  line, the drawer, both receipts and the order page read the same note; the cart line and the order line show the
  fee from it ("visit fee from $60 per visit"), never a guessed one.
- **The visit's own page** (no listing item in its address): the page looks for the profile that points at the
  product (the item named in `?from=`, which the profile's and the cart's links carry, else the listing's search by
  the product's title; a candidate counts only when its own `meta.product_id` is this product) and uses that
  profile's fee. When none is found, the note already on the visit's cart line is used; with neither, the amount
  reads "due now to book", the box says the clinic bills any remaining fee, and no fee is named.
- **Cart, drawer, checkout**: "Booking deposit" on the line and as the receipt's row, "Due now" as the total, one
  line: "The clinic bills the rest of the visit and any extra services. Each bill appears on the visit's page." A
  cart with both kinds says "Visits and booking deposits" and words the line for the deposit visits only. With no
  payable way the box says the deposit cannot be paid online and that nothing was charged.
- **Order page, Payments** (`DxOrderPayments.vue`, on the base's `LyOrderPay`): the first row is what was charged
  at booking ("Booking deposit" when every line carries the note, else "Payment at booking") with the base's own
  state, Pay now and the open payment's band; then each bill, oldest first: "Clinic bill n", its date, amount and
  state. A paid bill reads "Paid" ("Paid online with <gateway>", or "Paid at the clinic" when the clinic recorded
  it); a waiting bill offers **Pay online** when the shop has an online way to pay in the bill's currency (a cash
  gateway is not one) and otherwise says "You pay this bill at the clinic."; as on Selldone's own order page the
  earliest waiting bill is paid first. Pay online is Selldone's own bill payment (`ShowPaymentDialogBill` → the
  platform's payment dialog → `POST …/basket/{id}/bills/{bill}/pay/{gateway}`), and the order is read again when
  it ends. "Paid so far" and "Still to pay" are sums of the order's own amounts (shown only when every amount is in
  the order's currency).
- **An order (or a cart line) made before 1.1.1** has no note: its line shows the amount without "Booking deposit",
  the first Payments row reads "Payment at booking", and the clinic's bills are listed all the same.
- **Preview**: `shots/order-preview-visit.cjs` with `BILLS=1` draws a made-up order (a paid deposit, one waiting
  bill, one bill the clinic recorded as paid) on the dev server; `ONLINE=1` adds a made-up online way to pay to the
  test browser's copy of the shop, `DIALOG=1` presses Pay online, `AUDIT=1` checks the block's text contrast.

## How a visit is confirmed, and the reservation's state (1.1.2)

Selldone confirms a reservation of a capacity-tracked service **automatically** or after the seller's **manual
review** (the product's `outputs.capacity.approval`), and from the moment checkout accepts the order each order line
carries `service_reservation { status, approval, timezone, requested_start_at, requested_end_at, quantity }` with
`status` `held`, `pending`, `confirmed` or `released`. Service orders have four stages: Review, Confirmation,
Preparation, Delivered (`Basket.ServiceOrderStates`: `CheckQueue`, `OrderConfirm`, `PreparingOrder`, `ToCustomer`).
The base had no words for any of this; they are `dx.rs.*` and `dx.od.*`, through `t()`. Helpers: `dxApproval`,
`dxApprovalLine`, `dxCartApprovalNote`, `dxReservation`, `dxAllReleased` in `dx-data.ts`.

- **Booking box** (profile, visit page): one line above the button, "Your time is confirmed as soon as the booking is
  placed." (automatic) or "The clinic reviews the request and confirms the time." (manual). Nothing when the product
  has no hourly capacity or names no approval.
- **Cart**: the same line on each visit of the cart page; one line for the whole cart under the checkout's receipt
  and in the drawer (a cart with both kinds says so).
- **Order page, the steps**: the order's `delivery_state` among Selldone's four stages: Request received (while a
  time waits for the clinic: "The clinic is reviewing your request."; while the order waits for its payment: "Your
  time is held while the payment is pending.", and no step is tinted yet), Confirmed, Visit in progress, Visit
  completed. Four across, two on a tablet, one on a phone.
- **Order page, each visit**: under the day and time a pill with the reservation's state: "Time held, payment
  pending", "Waiting for the clinic's confirmation", "Time confirmed" (the soft action tint), "Cancelled, time
  released" (the error tint), and a short sentence for the first two.
- **Cancelled**: a cancelled order, an order the clinic rejected (`basket.reject`), or one whose every reservation
  was released shows no step as reached, a notice in the error tint saying which of the three it is, the title
  band's "This booking was cancelled.", and no Pay now or Pay online. **Payments** still lists what was paid: a
  payment that went through stays "Paid" with how and when, "Paid so far" counts it, and one line says the booking
  was cancelled and to write to the clinic about a refund (the Layout does not know whether money was returned).
- **"My visits"**: a row's tag follows the four stages (Request received, Confirmed, Visit in progress, Visit
  completed, Waiting for payment, Cancelled, Not accepted; an order with every time released reads Cancelled). Under
  it each visit: the specialist, the day and time, the reservation's pill; then "Booking deposit" (when every line
  carries the deposit note), the booking's date and the amount. The visit lines come from the full order, which
  the board already reads for each row it shows. The page's summary lines speak of visits ("3 visits are coming
  up"), not of parcels on their way.
- **Preview**: `shots/order-preview-states.cjs` draws made-up orders on the dev server: `CASES=review,confirmed,
  progress,completed,cancelled,held,declined`, `LIST=1` for "My visits", `DARK=1`, `AUDIT=1`. `shots/dxshot.cjs`
  has an `approval` step that makes the visit products the test browser reads say `manual` (the shop's visits are
  all `automatic`).

## A visit whose fee the clinic sets (1.1.7)

Selldone's pricing mode of a product decides whether checkout charges anything: with `FIX` the product's price is
charged (Doctorio's deposit, or the full fee); with any other mode (`AGREEMENT`, `ESTIMATION`, `BID`) the cart is
sent as a **request**, nothing is charged, the order is created with price 0 and holds the time, and the clinic then
sets the price on the order line (`service_item.price`). Seen on a real guest order of this shop (SS-24, 23 Dec
2026). It is also the only way a shop without an online gateway can take a visit: Selldone does not offer a cash
gateway for a service cart (`bill.can_cod` is false).

- **One rule**: `dxIsAgreed(product)` (`dx-data.ts`): the product's `pricing` is set and is not `FIX`. Such a line
  is never a deposit (`dxDepositNote` answers null), and the product's own price is never shown as an amount due.
- **Profile and visit page head**: "from $75 per session", "No payment to book. The clinic confirms the fee after
  your request and bills it."
- **Booking box**: Fee "from $75, confirmed and billed by the clinic after your request", Due now "Nothing", the
  button "Request this time". The fee the profile showed is kept with the line under the same key as a deposit's
  note (`preferences.dx_deposit`), read back with `dxLineNote`.
- **Drawer, cart, checkout**: the line says "Fee set by the clinic · visit fee from $75 per session" and has no
  amount; the receipt is one row, "Due now $0.00" (the cart is a request whenever Selldone says so:
  `BasketHelper.IsServiceAndNeedPricing`), with "The clinic confirms the fee after it accepts your request."; the
  button is "Send booking request" and the line under it "Nothing is charged now."
- **Order page**: while the clinic has not priced a line (`dxOrderAwaitsFee`: the order is `Reserved`, has no
  payment, and an agreed line has no `service_item.price`) the headline is "Request sent. The clinic confirms the
  fee.", the first step says the time is held and the fee will appear, the line shows "The clinic has not set the
  fee yet" and no amount, and Payments has one row "Visit fee · Not set yet" with no Pay button. Once priced, the
  row is "Visit fee · Not paid yet · $75.00 · To pay", with Pay now when the shop has an online way and "You pay
  this at the clinic." when it has none.
- **The time on a priced line**: Selldone writes the booked slot's start into `service_item.reserved_at` when the
  clinic prices a line that holds a capacity reservation, and takes no other time for it (the same order). So
  `dxClinicTime` shows "Time set by the clinic" only when that value is not the start of the hour booked; before
  1.1.7 it showed for every shared hour.

**The shop's state since 23 Dec 2026**: all 100 visits are on `pricing: AGREEMENT` (since 1.1.11 worded as "book now, pay the clinic") (their `price`, the former
deposit, is unchanged), because the shop has no online gateway and a `FIX` visit cannot be checked out. A guest
request for a visit that was a deposit visit until then (SS-35, Dr. Fiona MacLeod, 28 Dec) went through on the live
site with 1.1.9. When an online gateway is connected, set the visits back to `FIX` (one
`selldone_product_update` call per product, `pricing: "FIX"`); the list of products with their deposit prices is
`../visits-pricing-before-agreement.json`. `scripts/prod-check.mjs` books `checks.product` in whichever mode it is
in and prints "booking box in deposit or clinic-fee mode".

### How a request is paid (1.1.10)

Walked to the end on real guest requests from the clinic's side (SS-29 and SS-35, 23 Dec 2026): the clinic sets the
fee on the line, issues a bill (`bill.create`), confirms it as paid in cash (`bill.payment.cash.completed`,
`cash_usd`), then confirms, starts and completes the order. Selldone takes no payment of a request itself: its fee
is collected with bills, and the order becomes `Payed` with its first paid bill, whatever the amount.

- **One rule**: `dxOrderAgreed(basket)` (`dx-data.ts`): a line says it was booked as a request, or (an order from
  before 1.1.10) Selldone holds no payment for the order while the clinic has priced a line or the order still has
  no price.
- **A request keeps its mode with the line**: `preferences.dx_deposit.mode = "agreed"`. Selldone reports an order
  line's product pricing as it is now, so an order placed as a request would read as a deposit order after the shop
  sets its visits back to `FIX`. On an order the kept mode decides (`dxLineAgreed`, `dxDepositNote(line, true)`);
  in a cart only the product's pricing as it is now decides what checkout charges.
- **Payments block**: the first row is the fee as a figure, never a payment: "Not set yet", "To pay" ("Set by the
  clinic. Nothing was charged at booking."), "Partly paid" ("$40.00 still to pay") or "Paid" ("Collected by the
  clinic's bills below."). "Paid so far" is the paid bills; "Still to pay" is the rest of the fee, or the waiting
  bills when they ask for more. Before 1.1.10 a request paid through a bill counted twice ("Paid so far $150.00"
  for a $75 fee). The first row has no Pay button (a request is paid through its bills).
- **A bill the clinic confirmed as paid in cash** reads "Paid in cash at the clinic" (Selldone records it as a
  payment with its cash gateway; before 1.1.10 the row said "Paid online with Cash payment").
- **Headline** of a priced, unpaid request: "Your time is held. The clinic has set the fee."
- **My visits**: while the paid bills are under the fee the row says "$20.00 of $60.00 paid".

### Book now, pay the clinic: the words (1.1.11)

The mechanism above is unchanged (Selldone still takes the cart as a request and the clinic prices and bills the
order). The words changed, because the directories people know do not ask for a "request" with an open fee:
booking is free, the time is confirmed at once, the fee is a known figure and it is paid to the practice (on the large doctor-booking platforms the patient books for free and pays the practice; an online payment or a
deposit is the practice's option, usual for video visits). Read on their own help pages, 23 Dec 2026.

| Where | Before (1.1.7 to 1.1.10) | Now |
| --- | --- | --- |
| Profile and visit page head | "No payment to book. The clinic confirms the fee after your request and bills it." | "No payment to book. You pay the clinic at your visit." |
| Booking box | Fee "from $60, confirmed and billed by the clinic after your request"; "Request this time" | Fee "$60 · Pay at the clinic" ("Pay the clinic directly" once a video visit is chosen: `dxPayWhere`); "Book this time" |
| Cart and drawer line | "Fee set by the clinic · visit fee from $60 per visit" | "Pay at the clinic · $60 per visit" |
| Receipt (cart, checkout) | "Due now $0.00" | "To pay at your visit $60.00" (when every such line kept its fee), "Due now $0.00" |
| Checkout | "You send a booking request…"; "Send booking request" | "You confirm the booking here. Nothing is charged now; you pay the clinic at your visit."; "Confirm booking" |
| Order headline | "Request sent. The clinic confirms the fee." / "Your time is held. The clinic has set the fee." | "Thank you — your visit is booked. You pay the clinic at your visit." (while the clinic reviews a manual booking: "…the clinic is reviewing your request.") |
| Order steps | "Request received · The clinic confirms the fee, and it appears here." | "Booking received · Your time is held. You pay the clinic at your visit." ("Request received" only while the clinic reviews it) |
| Payments, before the clinic prices the order | "Visit fee · Not set yet", no amount | "Visit fee · $60.00 · Pay at the clinic" (the fee the visit was booked at: `dxLineExpected`), "Still to pay $60.00" |
| Payments, priced and unpaid | "To pay" + "You pay this at the clinic." | "Pay at the clinic" ("To pay" when the shop has an online way to pay a bill) |
| My visits | "Waiting for the clinic's fee · the clinic confirms the fee"; priced: "Waiting for payment · $75.00 to pay" | "Booked · pay at the clinic"; priced: "Booked · $75.00 · pay at the clinic" |
| Home, How it works | "Confirm and pay to book" | "Confirm your booking": "You pay the clinic at your visit; where a clinic takes a payment or a deposit to book, you see the amount before you confirm." |

Where the Layout still differs from those directories, and why: the clinic has to put the fee on each order and
issue a bill for it (Selldone has no pay-at-the-venue way for a fixed-price visit: SELLDONE-MISSING-FEATURES.md), and
a video visit cannot be prepaid until the shop has an online gateway.

## The profile's question form (1.1.6)

"Ask a question before you book" is the Layout's own form (`components/ly/dx/DxAsk.vue`): Selldone's
`SStorefrontListingMessageForm` speaks of "the shop owner" and is written in English only, and a module is shared
by every Layout. Same endpoint (`POST …/listing/items/{item}/messages`, body `name`, `tel`, `contact_email`,
`subject`, `message`), the Layout's fields and words through `t()`, a line that the form is not for urgent
medical help, errors inline. Selldone takes a message only from a signed-in account (a guest gets 401), so a
signed-out visitor sees "Log in to send your question."

## Search that suggests, and the closest matches (1.1.12)

The directory's text search matches the words as they are typed, anywhere in a profile's name, specialty, clinic,
place or long description: "tund" finds Tunde Adeyemi, "tunda" finds no one, "carter fam" finds no one although
"carter" does. The hero's field and the search page's field also showed nothing until the form was sent. Reported by
the owner with "tunda" on the home (23 Dec 2026).

- **One lookup**: `dxSuggest(shop, q, limit, params)` (`dx-data.ts`). When the words find no one, shorter spellings
  are asked together and the first that finds someone wins (`dxLooserTerms`: each word of several, longest first;
  the word without its last letter or two; its first half; its first three letters). The answer names the
  spelling the list is of (`term`) and whether it is what was typed (`exact`). `dxRankHits` puts the nearest
  first (name, then specialty and clinic, then place), because the directory answers in its own order and "dent"
  also finds a physiotherapist whose description says "independent".
- **The field**: `DxSuggestInput.vue`, a combobox (WAI-ARIA 1.2) on the hero and on the search page. From two
  letters, a moment after the last key: up to three specialties whose name holds the words, up to six specialists,
  and "See every result for …". Up/Down move, Enter opens the chosen row (with none chosen the form is sent as
  before), Escape closes the list and keeps the text. A looser list starts with "No exact match for “tunda”.
  Closest matches:".
- **The header's search** (it already suggested) uses the same lookup and says the same line.
- **The search page**: when the words in the address find no one, the page lists the closest spelling's
  specialists under "No exact match for “tunda”. These are the closest matches, for “tund”.", with the page's own
  specialty, place and filters kept; "Show more" continues that list.
- Not done: a slip in the first letters ("yunde") finds no one (the directory has no fuzzy search and every
  spelling tried keeps the word's start); cities are not suggested (the Near field lists them).

## One vendor per doctor, and the buyer test (1.1.13)

**The shop (23 Dec 2026).** Until today one vendor (6273) held all 100 visit products. Each
doctor is now a vendor of their own: 100 vendors (ids 6385 to 6484), the doctor's name and photo, status ACCEPTED,
panel access on, all owned by the shop owner's user (his login opens each panel at
`https://selldone.com/shuttle/vendors/<vendor_id>`). The marketplace has `multi: true`. Each vendor has one vendor
product, for the doctor's own visit product, with the price values of the old one (raw price = the fee, price = the
former deposit, quantity 1000). Vendor 6273 has no vendor product left; it stays, empty, because it holds the vendor
orders placed before the change and a wallet balance. The lists before and after are in
`../data/vendor-products-snapshot-2026-12-23.json`, `../data/vendor-products-after-2026-12-23.json`,
`../data/vendors-after-2026-12-23.json` and `../data/vendor-migration/`. How it was done and what Selldone answered
is in `../SELLDONE-MISSING-FEATURES.md`. The Layout needed no change for it: `DxBooking` already books the product's
own vendor offer.

**From Listio's buyer test and the kit base (commits 462ecbc and 82f818c).**

| Point | Doctorio | What was done |
| --- | --- | --- |
| Sign-in sheet draws GitHub and LinkedIn | The code had both lines; the shop's `login_modes` has neither | Lines removed (462ecbc) |
| Guest email empties between cart and checkout | Same code | `loadFromBasket()` after the reset; the email kept beside the cart id in `sessionStorage` |
| Checkout errors do not name the problem | Same | "Add a valid email address", "Add a valid phone number"; the phone keeps digits and the usual marks |
| Listing forgets sort and category | Not in the directory: `pages/listing` keeps the search, every filter, the place and the sort in the address | Base fix taken for `LyListing.vue` only |
| Filter values sort as text | Not here: the directory draws the options in the order the listing's settings give | Nothing |
| "No orders yet" above a list | Same code | Base fix taken |
| Service order steps drawn twice | Not here: the visit page draws its own steps once | Nothing |
| A booked hour with a − 1 + | Not here: a visit line has no quantity control | Nothing |
| A line whose hour has passed | Same | `dxVisitPast()`: said on the cart line (with "Pick a new time"), in the receipt and in the drawer |
| Search must read what the cards show | Checked with 16 words (specialty, name, city, clinic, visit type, language, typos): each finds its doctor | Nothing |
| Long lists in steps | Already 12 at a time with "Show more" | A count of the matches when a search or a filter narrows the list ("6 specialists · Within 20 km of Austin, TX") |
| Empty-result suggestions were first names | Not here: the empty state gives advice and "Clear filters", no names | Nothing |
| Order page on a phone (9 px labels, empty map box) | Not here (measured at 320 and 375) | The booked hours no longer break before "AM" |
| A stored default lost in the release build | Not here: the first open day shows on the live site | Nothing |
| Tablet: a button as wide as the card, a stretched calendar | Same | The month and the rest of the box are two blocks: hours beside the month from 720 to 979 px, buttons capped at 340 px at the end of the row; the same cap for the cart's and the checkout's main button |
| The discount code "lost" under the total | Same | A bordered sentence-case button under the order lines, above the totals |

**Seen on the live domain (1.1.13, 23 Dec 2026).** Four bookings placed as a guest with made-up details: SS-46
(Dr. Amanda Reeves, placed on 1.1.12 right after her vendor was made), SS-48 (the same doctor, video), SS-51 and SS-53
(Dr. Charlotte Hayes). Each cart line and order carries the doctor's own vendor and vendor product, the fee is
unchanged, and the vendor's order list holds that doctor's orders only (read through the Vendor API: the panel
itself needs the owner's sign-in). The guest's email and phone stay after a move to the cart and back, a half-typed
email and letters in the phone are named, the steps read Cart, Details, Confirm, the discount code is the button
above the totals, a profile shows no doubled chip, the search line says "1 specialist · Results for “charlotte”".
SS-48 stayed on the checkout under "Waiting..." after it was placed (once; see the Selldone report file); the two
bookings after it moved to the order page at once.

**Stripe in test mode (23 Dec 2026).** The owner connected Stripe (test keys). One visit, Dr. Arjun Mehta (product
747646), is back on `pricing: FIX` (a $25 deposit of a $130 fee); the other 99 are still on AGREEMENT. Booked from
the dev server and paid with Stripe's test card: order SS-55 (basket 33671), "Booking deposit · Paid with Stripe ·
$25.00 · Paid · TEST" (`../shots/dev-1.1.13-stripe-test-deposit-paid-SS-55.jpg`). On the live domain the same visit
shows "Deposit to book: $25" and the payment dialog offers "Online Payment · Stripe"; no card was entered there.

**Published on GitHub (23 Dec 2026).** `selldone-custom-layouts/official-doctorio`, public, with its wiki. The
public `main` is one commit per published version (1.1.13 on 23 Dec, 1.2.1 on 24 Dec 2026), each made from the
working tree on the local branch `publish` (an orphan branch): the
working history on local `main` is not pushed, because it held local paths in old release logs and names that do
not belong in a public repo. To publish a later version: commit on `main`, then
`git checkout publish && git read-tree -u --reset main && git commit -m "<version>" && git push origin publish:refs/heads/main && git checkout main`,
then `bash scripts/publish-wiki.sh`. Never push local `main`. GitHub's push protection reads Selldone's public
Mapbox key (`pk.`, in `pages/user/addresses/StorefrontUserAddresses.vue`) as a secret; it was recorded as a false
positive for the first push. Release logs are no longer tracked (`.gitignore`).

**Found on Doctorio's own pages.** "Video visits" and "Video" stood side by side on a profile (a badge and a visit
type): a visit type a badge already says is not drawn. The last checkout step of a booking with nothing to pay is
"Confirm", not "Payment". The tab of My visits said "My orders". Four lines of small print were under 11 px (the
footer's Theme label, Selldone's "Shop setting & GDPR" and "Powered by", the specialty above a cart line). A space
was missing after "Choose “Visit type” to continue." in the release build.

## The specialist panel (1.2.0)

`/panel` is a doctor's own panel in Doctorio's look. A doctor is a marketplace vendor, so the panel is a face on
Selldone's **Vendor API** (`vapi.vendor_panel.*`, `https://vapi.selldone.com`) and draws only what that API has.
Selldone's own vendor panel (`selldone.com/shuttle/vendors/<id>`) stays one link away for the rest.

| Page | What it shows | Selldone call |
| --- | --- | --- |
| Today (`/panel`) | the month (a count on each day with bookings, dark when one still waits for the doctor, grey dates outside the visit's week) and under it the chosen day hour by hour: the visit's open hours with the bookings of each hour and the places still open; what waits for the doctor; the next confirmed visits; 30 days of paid visits. It opens on today when today has a visit, else on the day of the first visit still ahead (1.2.1) | `orders.list` (SERVICE; statuses Reserved, Payed, COD, Canceled; items), `inventory.list` (the product's `outputs`: weekday hours, time zone, places per hour), `vendors.get` (`performance`) |
| Bookings, one booking | the hour the patient picked, the answers with the form's labels, the money state, the wallet rows, notes and history; the next step, a decline with one of Selldone's reasons and its undo | `orders.get`, `orders.delivery_state.update`, `orders.reject.set` / `.clear`, `orders.timeline.list` / `.add` |
| Hours and fee | the week, the fee, pay at the clinic or online (with the deposit), places per hour, how a booking is approved | `inventory.list` (read only: see below) |
| Earnings | wallet balance, 30 days against the 30 before, the wallet's ledger, payouts | `vendors.get`, `accounts.transactions.list`, `payments.list` |
| My profile | name, description, email, phone, website, address, photo; team and document counts | `vendors.update`, `vendors.icon.upload` |

**Where it lives.** `pages/panel/StorefrontPagePanel.vue` (the frame, sign-in, the vendor switcher) and
`components/ly/dx/panel/` (`dx-panel-api.ts` the calls, `dx-panel-auth.ts` the sign-in, `dx-panel-data.ts` what is
read out of an order, one component per page, `DxPanelBars.vue` the 30-day bars), styled by
`style/doctorio-panel.scss` on the family tokens. The route (`/panel/:section?/:id?`) stands outside the storefront's
layout: its own rail, no shop header, footer, bag or search; the footer's "For specialists" leads to it. It is its own
chunk, so a patient never downloads it.

**Sign-in.** The Vendor API takes the vendor's Selldone account (scopes `vendor-read`, `vendor-write`), not the
storefront's customer session, so the panel signs in on its own: OAuth 2 Authorization Code with PKCE against
`selldone.com/oauth`, with the shop's public dashboard client "Doctorio specialist panel" (made with Selldone's
`developer_oauth_ensure_dashboard_client`; no secret; exact redirect addresses
`https://doctorio.selldone.shop/panel/callback` and the dev server's). The client id is in
`components/ly/dx/panel/dx-panel.config.ts`; another shop makes its own client and puts its id there. The token stays
in the browser's localStorage under `dx-panel-auth` and is never logged; the storefront's customer token is not read
or changed. Checked from the shop's domain (23 Dec 2026): `vapi.selldone.com` and `selldone.com/oauth/token` answer
the preflight with the origin allowed, and every path of the domain serves the app, so `/panel/callback` opens.

**What a doctor does on a booking.** The step is the vendor order's delivery state: Confirm (CheckQueue →
OrderConfirm), Start visit (→ PreparingOrder), Complete visit (→ ToCustomer). Run on the shop's test bookings through
the Vendor API: a booking that is not paid yet ("Reserved", pay at the clinic) can be confirmed; PreparingOrder goes
straight to ToCustomer; the call answers 500 without `list` (the ids of the order's lines), so the panel always sends
it. A decline is `reject` with one of Selldone's ten reasons and can be undone; it is not sent with `express`, so the
marketplace cancels the order with the patient. A note is the order timeline's `note`, seen by the vendor, the team
and the marketplace, not by the patient.

**Not in the Vendor API, so not in the panel (until 1.3.0, see "Selldone's service marketplace update" below).** Setting the fee on a booking, bills and marking a cash payment (the
marketplace's `process_center` only: the panel shows the order's money state); a guest patient's name, email or phone
(the order has no buyer and `receiver_info` is the shop's warehouse: the panel says "Guest patient" and that Doctorio
reaches the patient); messages to the patient; product reviews and questions (the listing's messages and reviews
answer 422 "Listing is not enabled for vendors" on this shop); changing the hours, days off (`products.outputs.set`
works only on a product the vendor owns, and the visit products belong to the directory); asking for a payout. The
order list has no label, so a card shows the hour and the patient; the label (VND-…) is on the booking's page.

**Plain steps for a doctor (1.2.2).** Walked as a doctor who does not know software, the panel asked too much: a
visit took "Start visit" and later "Complete visit"; a patient who did not come took five presses (open the booking,
"Decline", open a list of ten reasons, pick one, "Decline") and no word said "did not come"; the four figures at the
top were not links; the same list had three names ("Needs you", "Waiting for you", "To do"). Now:

| The doctor wants to | Presses | What the panel sends |
| --- | --- | --- |
| take a new booking | 1 ("Confirm") | `OrderConfirm` |
| say the visit happened | 1 ("Visit done"), from the day of the visit | the states still ahead, in order (`PreparingOrder`, `ToCustomer`): Selldone refuses to skip one |
| say the patient did not come | 1 ("Did not come"), once the hour has begun; "Undo" in the line that follows | `reject` `UserNotResponding`; the undo clears it |
| say "I cannot take it" before the visit | 2 (the link, then one of three reasons) | `reject` with `LackOfInventory`, `LocationOutOfService` or `ShopOwnerFault` |

Checked on the shop's test bookings (24 Dec 2026): Selldone takes a SERVICE vendor order forward one state at a time
and never back (`OrderConfirm → ToCustomer` and `OrderConfirm → CheckQueue` both answer 422), so "Visit done" is
final and is offered only from the visit's day; a reject can be cleared, so "Did not come" and "I cannot take it"
carry an Undo. After every step one line says what was done (`dx-panel-toast.ts`). "Waiting for you" is one list
with one name everywhere: the bookings to confirm and the visits whose hour has begun and are not marked yet; the
bookings page has it first, then "Coming up", "Done", "Did not take place", "All". The four figures are links (today
in the month, the waiting list, the coming visits, the wallet). "My public page" opens the visit's own page
(`/product/<id>`; the vendor's store address only led to the directory). The words: "Done" for completed, "Did not
come" for a no-show, "More settings on Selldone" for Selldone's vendor panel, "No. VND-…" for the booking's label.

**A doctor's own hours (1.2.2).** `DxPanelHoursEdit.vue`: each weekday as "from … to …", once or several times (the
gap is a break), "patients per hour", days off, and whether a booking waits for a confirmation; one "Save my hours".
It writes the product's `outputs` (`days`, `capacity.hourly`, `capacity.approval`, `disabled`) with
`products.outputs.set`, and sends every other key back as it came. Selldone lets a vendor do this only on a product
the vendor owns, so the frame asks `GET /vendors/{v}/products/{p}/admin` (it answers for an owned product and with an
error for a marketplace-owned one) and the Hours page is the editor only then; otherwise it stays the read-only week.
Selldone has no visit shorter than an hour (a patient books a date and an hour), so the editor says "patients per
hour, about N minutes each" and does not offer a slot length. Tested on the shop with the owner signed in on the
dev build: vendor 6273's own test product 753893 ("TEST visit (panel hours test)", made through
`vapi.vendor_panel.products.add` after the marketplace setting `product` was switched on) showed its stored week;
a change (Tuesday until 4 PM, Saturday 9 AM to 1 PM) was saved and read back from Selldone, and the patient's booking
box on `/product/753893` showed those hours with Monday's lunch break. Doctorio's 100 visit products are still the
directory's (`vendor_id` null): their doctors see the read-only week until each visit is the doctor's own product,
which Selldone can only do by making new products (see SELLDONE-MISSING-FEATURES.md).

**Every visit is the doctor's own product (24 Dec 2026).** So that each doctor can set their own hours, all 100
visits were moved: for each doctor a new SERVICE product owned by the doctor's vendor
(`vapi.vendor_panel.products.add`) with the old one's title, category, pricing, booking form (`inputs`), booking
note, appointment `outputs`, spec, tags, photo and article; the profile (listing item) now names it
(`meta.product_id` and the "Book a visit" link); the old product is `Close` and its offer row is disabled. Nothing
was deleted, so a visit can be put back (re-enable the old offer, set the old product `Open` and its quantity, point
the profile back). The new product's price is the doctor's fee (the old offer's `raw_price`), so the panel's "Fee"
reads right; pricing stays AGREEMENT (nothing is charged at booking). One doctor is on FIX with a deposit (Dr. Arjun
Mehta, vendor 6395): his new product's price is the 25 a booking charges, his profile still shows the 130 fee, and
his panel reads "Fee $25" because a vendor-owned product has one price. Checked afterwards for all 100 through the
storefront's own reads: the new product is served Open with its hours, time zone, form, photo and an offer; the
profile points at it and carries no old link; the old product answers 404. The recipe and the table of old and new
ids are in the workspace: `data/own-visit-migration/RECIPE.md` and `ALL.md`. The Layout's check inputs
(`skin.json` checks.product, product2, compare) are the new ids. Old product addresses (`/product/7476xx`) no longer
open; profile addresses (`/listing/<specialty>/<name>-<id>`) did not change. Existing test bookings stay on the old
products and still show in the panel. The panel leaves a disabled offer out while the doctor has an open one
(1.2.3), so the month, the hours and "My public page" are those of the visit patients book.

**Unsaved hours cannot be missed (1.2.4, 25 Dec 2026).** A doctor changed the week, did not press Save and
believed it was done: patients kept seeing the old hours. The form now says so in three places and nothing is lost by
a press on another link. With unsaved changes the save bar is filled in the attention colour, follows the window and
reads "Not saved yet. Patients still see your old hours." with "Save my hours" and "Undo my changes"; the page head
carries a "Not saved" tag and the section's entry in the rail and in the phone's tabs carries a dot. Leaving (another
section, another profile, the site, signing out) opens one question: "Save my hours" (saves, then goes where the
doctor was going), "Leave without saving", "Keep editing"; closing or reloading the tab gets the browser's own
"leave this page?". The profile form has the same question and a "Not saved yet." line beside its button. A form
tells the frame through `dx-panel-unsaved.ts` (one record: on, what, its save); the frame's route guards
(`beforeRouteUpdate`, `beforeRouteLeave`), `choose` and `signOutNow` ask `mayGo`. Both forms now keep their own
"what Selldone has" (`base`), set at a successful Save, so the bar does not say "not saved" for the second the page
takes to read the hours again, and work typed in that second is kept. The save bar has no button at rest (one quiet
"Everything is saved." line). Tested on the dev server's saved answers at 1280 and 375: the bar, the tag and the
dots; the question from a section link, the wordmark, the profile switcher and the phone's tabs; each of its three
answers; Escape; a Save from the bar followed at once by a link (no question); the profile with an emptied name
("Write your name, then save."); a `beforeunload` event is refused while a form holds work. The console stayed empty.

**Selldone's service marketplace update (1.3.0, 26 Dec 2026).** Selldone shipped what the reports of 24 Dec asked
for; each point was called on the shop first (`SELLDONE-MISSING-FEATURES.md` in the workspace has the answers) and
the marketplace's options `vendor_service_billing`, `vendor_service_guest_contact`, `vendor_service_messages` and
`vendor_service_schedule` were turned on. What the Layout does with it:

- *A visit of 15, 20, 30, 45 or 60 minutes.* The hours editor has "Length of a visit" (`outputs.slot_minutes`), with
  the first times of the first open day as a patient will read them; "Patients at the same time"
  (`capacity.hourly`, now the places of one time) replaces "Patients per hour"; "When patients can book" sets the
  latest a patient can book (`min_notice_minutes`) and how far ahead (`max_days_ahead`). Selldone refuses a new
  length while visits are booked ahead (422), so the choice is disabled then and says why. Whether the editor shows
  is Selldone's own word on the inventory row (`schedule_editable`), which replaced the product read of 1.2.2.
  "I confirm each one" is no longer offered: a vendor's Confirm does not confirm the patient's reservation (seen on
  SS-74: the vendor order went to OrderConfirm, the patient's order stayed CheckQueue with the reservation pending),
  and only the marketplace can; a visit already on manual keeps the card so its doctor can go back.
- *The patient picks an exact time.* `DxBooking.vue` builds the day's times by Selldone's rule (`dx-data.ts`
  `dxDaySlots`: the times follow one another through hours open in a row and start again after a closed hour; notice,
  days ahead, days off and clock changes applied; the same answers as Selldone's own helper over 19,008 cases), reads
  the places of each time from `service-capacity` (`date:HH` and `date:HH:mm` keys) and saves
  `preferences.appointment { date, hour, minute }`. The cart, the checkout, the visit page, My visits and "next
  available" print that minute. A guest's visit cart asks for a name (`receiver_info.name`), so the doctor gets a
  name with the phone and the email.
- *The doctor's panel reads times, not hours.* A booking carries its start in minutes and its length (the
  reservation's own start and end on the full order, else the length the booking box wrote, else the visit's);
  Today lists the chosen day time by time (free times in a row read as one line on a visit shorter than an hour) and
  counts the week's open places by time.
- *Visit done and Did not come, one press, five minutes to undo.* `closeVisit`: `ToCustomer` or `CustomerNoShow`
  in one call on a confirmed booking (a new one is confirmed first; `list` goes with OrderConfirm only). Selldone
  answers a `service_outcome` whose `outcome_id` an Undo names; the line of feedback, the card and the booking's
  page offer Undo until `undo_until`. A no-show is its own kind ("Did not come") and no longer a reject; rejects of
  that kind from before are still read. Selldone takes a no-show only once the visit's time has come.
- *Who is coming.* The patient's name, phone (a `tel:` link) and email (`mailto:`) from the buyer, or for a guest
  from `guest_contact` (Selldone shares it while the booking is open), and the number the patient was given
  (`customer_label`, SS-…) on the card and the page. The bookings list has a search by that number, the name, the
  phone or the email.
- *The visit's money.* Where `service_billing` allows it, the booking's page has one field (the fee) and one
  button, "The patient paid me {amount} in cash": it sets the price when it changed, creates the bill and reports
  the cash; "Put the bill on the patient's page" stops after the bill. A reported payment reads "Doctorio checks it"
  until the marketplace confirms it. Undo is refused by Selldone once cash was reported.
- *A message to the patient.* A box on the booking's page (`service/messages`, up to 30, no email or text is
  sent); the patient reads it on the visit page under "Messages from the clinic" (`service_messages`).
- *A payout request.* Earnings has "Ask for a payout" per wallet, the whole balance filled in, one open request
  at a time (`payout-requests`).
- *On a phone* the booking's next step and its money come before the long reading.

Not drawn, because the API gives nothing for it: a no-show and a reported cash payment on the patient's own page
(the bill stays PENDING there and still offers to pay online); a notification of a new booking; breaks other than
leaving hours out. Not changed: the panel's OAuth client keeps its long-lived token (Selldone now lets a client be
set to 5 to 240 minutes).

Tested. On the dev server's saved answers (`panel-demo-fixtures.cjs` in the workspace adds bookings in the new
shape), at 1280 and 375: the hours editor (each length, the lock with bookings ahead, the sample times, the two
rules), Today time by time, the search (number, name, phone), Visit done with Undo from the line and from the card,
Did not come, the booking's page (contact, message, the cash button, the bill), a payout request; no horizontal
scroll. Against Selldone itself on the test bookings: every call the panel makes (a 30-minute visit set and read
back; the lock's 422; confirm, ToCustomer, Undo, CustomerNoShow; price, bill, cash report, message; a payout
request of USD 1) and two guest bookings on half hours from the dev server (SS-72, SS-74). Not tested: the panel
signed in on the live shop; the marketplace confirming a cash receipt; a marketplace-owned visit with
`vendor_service_schedule`.

**The whole scenario on the live shop (1.3.0, 26 Dec 2026).** Walked in the built-in browser, the doctor's part in
the panel signed in as the shop owner: the hours editor saved a 15-minute calendar with a lunch break for Dr. Emily
Carter (9 to 12 and 1 to 5, one patient per time); her profile then listed 28 times on Monday, none in the break; a
guest booked 10:15 through the cart (which survives a reload) and the checkout (SS-79); the panel showed the booking
with the guest's name, phone and email and the number SS-79, Today listed that Monday time by time; "Confirm" and
"The patient paid me $60 in cash" went through (price, bill 372, the cash report: about eight seconds, so the button
now reads "Recording… a few seconds" while it works, 1.3.1); 10:15 was no longer bookable; Earnings showed the open
payout request. The sign-in returned to the panel at once. Three things the walk showed that the Layout cannot
mend: the marketplace's confirmation of that cash is refused for the account that reported it (Selldone asks for an
independent operator, and on this shop the owner's account owns every doctor), so the booking stays "Doctorio checks
it"; the patient's visit page stays at "Booking received" after the doctor's Confirm, because the customer's order
keeps `delivery_state: CheckQueue` and carries no vendor order; and the patient's bill still offers "Pay online"
after the cash report. "Visit done" on an old test booking whose parent order the marketplace had completed was
refused by Selldone with its general sentence, which the card shows as it came.

**The demo on the dev server.** `/panel?demo=<vendor id>` opens the panel on saved answers of the same calls
(`dev-fixtures/panel/`, ignored by git; copied from the workspace's `data/vendor-panel-fixtures`, the four doctors with
test bookings: 6385, 6386, 6388, 6395). Nothing is sent, a change lasts until a reload, and a production build has no
demo (`import.meta.env.DEV`). `?demo=off` leaves it.

**Tested.** On the dev server with the saved answers, at 1440 and 375, light and dark: every page; Confirm, Complete,
decline with a reason and its undo, the day's arrows, the vendor switcher, the sign-in page. Against Selldone itself,
through the Vendor API on the test bookings: confirm (2442, 2446), complete (2447), decline (2443), a note (2447).
On the live shop with the owner signed in (24 Dec 2026, release 1.2.0): the sign-in round trip (with the account
already signed in on selldone.com the authorize step returns at once, with no consent page); the vendor list (the
owner's account sees all 101 vendors; the switcher and its search), Today, Bookings, a booking of a signed-in patient
(the buyer's name, email and phone show), Confirm and a note on booking 2425, Hours and fee, Earnings (wallet rows),
saving the profile (a description set and cleared again on vendor 6273); every call answered 200 and the console
stayed empty. One thing seen there: signing in on selldone.com from the authorize step lands on the account's
dashboard, not back on the panel, so the doctor presses "Sign in with Selldone" once more. Not tested: uploading a
photo; a payout row (none exists yet); a vendor's own account that owns one vendor only.

## What differs from Doctorio 1.0.2, and why

| 1.0.2 (a stock storefront clone, three pages redesigned) | 1.1.0 | Why |
| --- | --- | --- |
| Selldone's default header, footer, phone menu, cart, checkout, order page, account, sign-in, blog, FAQ, contact, legal pages | Every page in one look, on the shared base | The owner's pipeline: every Layout is a skin of the base |
| Fixed hex colours (`--dx-*`), a coral action colour on a green ink | The palette family from one seed; the action colour is the family's green | The base's "one colour family" rule (the footer's Theme row and dark mode must work everywhere). Coral is offered as a palette of its own |
| A sub-navigation bar under Selldone's header | The base header carries the directory's links | One header |
| "10 specialists" per specialty, "100 specialists", "See all 100 specialists", a result count | No counts; the search says what it is narrowed to in words | No numbers about the shop's size |
| "No reviews yet" on every card | A rating only when a profile has real reviews | Honest data |
| The cart showed Selldone's hour grid, an address map and shipment words; the vendor's name under every visit | Visits on cart, checkout and order lines; no address unless a home visit; the vendor's name only when lines come from different vendors | A visit is not a parcel; each doctor is a vendor of their own (since 23 Dec 2026), so the vendor's name is the doctor's and is not repeated under it |
| The cart's own form was empty until a reload after booking | The saved answers are written to the store's cart line | The coordinator's live test |
| Fonts loaded by the page code | The skin's fonts (one Google request, the base's loader) | Base rule |

## What differs from Listio, and why

| Listio | Doctorio | Why |
| --- | --- | --- |
| The catalogue is the product listing (`LyListing`, pro cards from products) | The catalogue is the listing module (`/listing`); the product listing is never a customer page | The shop's data model |
| Home sections from products (hero with a pro card, needs, featured, how, week, spotlight, trust) | Home sections from the listing (hero and search, specialties, newest profiles, how, guides, specialist panel) | Same |
| The pro page is the product page with Selldone's calendar (dates, then an hour) | The profile is a listing item with Doctorio's booking box; the visit's product page uses the same box | The tested 1.0.2 booking flow |
| Checkout asks the phone, the service address and a job note | Phone and a note; the address only for a home visit | Clinic and video visits need no address |
| Blue family, Space Grotesk over Inter, 16 px panels, the house mark | Green family, Bricolage Grotesque over Figtree, 14 px panels, the cross mark | The Doctorio look |

Kept from Listio: the header and footer structure and their styles, the services cart rules in `ly-cart.ts`, the
drawer and cart page edits, the title bands' type, the booking words merged into Selldone's i18n
(`components/ly/dx/dx-words.ts`), `LyProductOverview.vue` for any product that is not a visit.

## Known limits

- The base's `modules/` copy is older than the service-capacity and listing-compare URL builders: the Layout
  builds those two addresses itself on the XAPI host when the SDK has no builder (`dx-data.ts`, the compare page).
- A visit's product does not name its profile and the listing has no lookup by product (the list endpoint returns
  no `meta`): the visit's page finds the profile through the listing's search by the product's title and checks
  the candidate's own `meta.product_id`. A visit whose title differs from its profile's is not found: its page then
  names no fee ("due now to book") and links to the directory's search for the name.
- Deposit mode on a cart or order line is what the booking kept with the line (`preferences.dx_deposit`); a line
  added another way (not through the booking box) has no note and reads as a full-fee visit.
- The Payments block and its bills: a request's bills were issued and confirmed as paid in cash on real orders
  (1.1.10); a bill paid online, and a deposit order's bills, were only looked at with a made-up order (the shop has
  no online gateway). Selldone keeps `dx_deposit` on the line when the cart becomes an order (seen on SS-29, SS-35).
- The "Near" selector lists ten city centres written in `dx-data.ts` (the radius search needs a centre; kept from 1.0.2).
- The base's Arabic words were not extended (the shop is English only); the `dx.*` words fall back to English.
- The order page of a visit was looked at with a made-up order in the test browser (no order was placed).

- `service_reservation`, the approval mode and the four stages were looked at with made-up orders and a made-up
  `manual` product in the test browser: no order was placed, and every visit of the shop is `automatic`. The base's
  `modules/` copy has no type or word for the reservation; the Layout reads the fields the platform documents.
- The Layout does not know whether a cancelled booking's payment was returned; it lists the payment and points to
  the messages.

## Photos

| Slot | File | Size | Used by |
| --- | --- | --- | --- |
| hero-back | `skins/doctorio/photos/hero-back.webp` | 2000 × 1250 | the home's hero |
| about | `skins/doctorio/photos/about.webp` | 1200 × 800 | About |
| how | `skins/doctorio/photos/how.webp` | 1200 × 1500 | "How booking works" (home, About) |
| parallax | `skins/doctorio/photos/parallax.webp` | 2400 × 1100 | the specialist panel |

Cropped with sharp from the coordinator's source photos (`photos-src/`). Portraits everywhere else are the
profiles' own.

## Checks

<!-- CHECKS:START -->
Fast checks on the dev server (13 Dec 2026, `new-shop-kits/fast-checks` with `scripts/fast-checks.config.mjs`, through `pw-lock.sh`; 1440, 1024, 820, 390 and the wide widths; light, dark, every palette and the custom colours; the run's pages are the directory's: home, a specialty, the search, the visit's product page, compare, health guides, About, Contact, Help, legal, 404, cart, account):

| Check | Result |
| --- | --- |
| ring | TOTAL 0 (90 states) |
| card-edge | TOTAL 0 (188 states) |
| contrast | TOTAL 0 (588 states) |
| shape | TOTAL 0 (173 states) |

Run again for 1.1.1 on the dev server (13 Dec 2026, the deposit changes in place; the visit's product page of the run is a deposit visit): ring TOTAL 0 (90 states), card-edge TOTAL 0 (188), contrast TOTAL 0 (588), shape TOTAL 0 (173). The fast checks open an empty cart and no order, so the deposit states were also measured by the screenshot tools' own text-contrast audit (`shots/dxshot.cjs` `audit`, `shots/order-preview-visit.cjs` `AUDIT=1`; WCAG 4.5, 3 for large text): the profile and booking box with a time chosen, the cart, the checkout, the drawer, the visit's page (with and without a fee) and the order page's Payments block with bills, light and dark, 1440 and 390: no pair under the bar.

Run again for 1.1.2 on the dev server (22 Dec 2026): ring TOTAL 0 (90 states), card-edge TOTAL 0 (188), contrast TOTAL 0 (588), shape TOTAL 0 (173). The states the fast checks cannot reach (they open an empty cart and no order) were measured by the screenshot tools' text-contrast audit, light and dark, 1440 and 390, no pair under the bar: the booking box, the cart, the checkout and the drawer with the confirmation line (automatic, and a made-up manual product), the order page in seven made-up states (`review`, `confirmed`, `progress`, `completed`, `cancelled`, `held`, `declined`) and "My visits" listing them.

The first run (1.1.0) found the guides' cover with square corners inside its card (fixed) and four states that looked for the base listing's controls (`.fbtn`, `.pc-qv`, a "-category" link); the config now names the directory's own (`.dx-filters-toggle`, `/listing/...`). Not run: box, corner, circle, text-col, underline, i18n, currency, cart, the tablet probe and the checkout walk (`scripts/checkout-walk.mjs` still walks the base's delivery checkout and needs the visit flow before it is used).
<!-- CHECKS:END -->

## Releases

| Version | Date | Layout | Deploy | What |
| --- | --- | --- | --- | --- |
| 1.0.0 – 1.0.2 | Dec 2026 | 66 | | The first Doctorio (a stock storefront clone, `../layout`) |
| 1.1.0 | 13 Dec 2026 | 66 | 1009 | Doctorio rebuilt on the Layout base from Listio's code: every page designed |
| 1.1.1 | 13 Dec 2026 | 66 | 1016 | Booking deposit now, the rest billed by the clinic: deposit wording from booking to checkout, Payments block with the clinic's bills on the visit page |
| 1.1.2 | 22 Dec 2026 | 66 | 1066 | How a visit is confirmed (automatic or the clinic reviews) in the booking box and cart; the reservation state and Selldone four service stages on the visit page; My visits lists each visit |
| 1.1.3 | 22 Dec 2026 | 66 | 1068 | The visit order page no longer shows Selldone's "Not pricing yet!" pill on the service row |
| 1.1.4 | 22 Dec 2026 | 66 | 1069 | The Login button in the profile's message form shows its icon (the label looked off-centre) |
| 1.1.5 | 22 Dec 2026 | 66 | 1070 | The visit order page drops Selldone's service row for plain appointments; a visit shows the time the clinic recorded when it differs from the hour booked |
| 1.1.6 | 23 Dec 2026 | 66 | 1071 | The profile's question form is the Layout's own, in clinic words (Selldone's spoke of "the shop owner") |
| 1.1.7 | 23 Dec 2026 | 66 | 1073 | A visit whose fee the clinic sets: a request with nothing charged, from the booking box to the order page |
| 1.1.8 | 23 Dec 2026 | 66 | 1074 | My visits: a booking the clinic could not take reads Cancelled, a request without a fee reads "Waiting for the clinic's fee" |
| 1.1.9 | 23 Dec 2026 | 66 | 1075 | My visits: the request row is recognised from Selldone's list record (it carries no order type) |
| 1.1.10 | 23 Dec 2026 | 66 | 1082 | A request is paid through the clinic's bills: no double count, a cash bill reads as cash, the request keeps its mode with the line |
| 1.1.11 | 23 Dec 2026 | 66 | 1083 | Book now, pay the clinic: the words of a visit booked without a payment; Selldone's corner notice takes the panel corner |
| 1.1.12 | 23 Dec 2026 | 66 | 1084 | Search that suggests while typing and lists the closest matches when the words find no one; My visits says "you pay the clinic" |
| 1.1.13 | 23 Dec 2026 | 66 | 1099 | Each doctor a vendor of their own (shop); from Listio's buyer test: sign-in methods, guest email kept, named checkout errors, a passed time said on the line, discount code button, booking box on tablets, count of matches, no doubled chips, Confirm step, small print at 11 px |
| 1.2.1 | 24 Dec 2026 | 66 | 1101 | The panel's Today page opens on a month calendar: a count on each day with bookings, the chosen day hour by hour under it; it opens on the day of the first visit ahead when today has none |
| 1.2.2 | 24 Dec 2026 | 66 | 1106 | The panel in plain steps for a doctor ("Visit done" and "Did not come" in one press, "I cannot take it" in two, a line of feedback, clickable figures, one name for the waiting list) and an hours editor for a visit that is the doctor's own product |
| 1.2.3 | 24 Dec 2026 | 66 | 1107 | The panel leaves a retired visit (a disabled offer) out while the doctor has an open one; the checks run on the doctors' own visit products |
| 1.2.4 | 25 Dec 2026 | 66 | 1108 | Unsaved hours (and an unsaved profile) cannot be missed: a filled save bar that follows the window, a "Not saved" tag and dot, and one question before the doctor leaves the page (save and go on, leave without saving, keep editing) |
| 1.3.0 | 26 Dec 2026 | 66 | 1109 | Selldone's service marketplace update in use: visits of 15 to 60 minutes with an exact time for the patient, the latest booking and how far ahead; in the panel one press for "Visit done" and "Did not come" with five minutes to undo, the patient's contact and booking number with a search, the fee, a bill and cash received, a message to the patient, a payout request |
| 1.3.1 | 26 Dec 2026 | 66 | 1110 | The panel's cash button says "Recording… a few seconds" while Selldone takes the price, the bill and the cash report |
| 1.3.2 | 26 Dec 2026 | 66 | 1111 | The doctor chooses the clinic's time zone in the panel's hours editor (the visit's `outputs.timezone`): every zone under its part of the world, the visit's and the device's zone on top; locked, with a sentence, while a visit is booked ahead |
| 1.4.0 | 27 Dec 2026 | 66 | 1112 | Selldone's update of 26 Dec in use: the patient's own time zone on a booking (both clocks in the booking box, the cart, the checkout, the visit page and My visits; Selldone's reminder email as a choice; a calendar file); the visit page and My visits follow the doctor's steps; cash the doctor reported reads "being confirmed" with no "Pay online"; in the panel the time zone can change with visits booked ahead, "I confirm each one" is back, a refused step says why, a booking shows the patient's own time |
| 1.4.1 | 27 Dec 2026 | 66 | 1115 | The checkout keeps what the patient types while a save is on its way (a note for the clinic typed right after the phone was wiped); the note for the clinic also goes on the visit’s own line, so the doctor reads it in the panel ("Note from the patient") and the patient on the visit page ("Your note for the clinic") |
| 1.2.0 | 24 Dec 2026 | 66 | 1100 | The specialist panel at `/panel`: a doctor's own panel on Selldone's Vendor API (today hour by hour, bookings with confirm, start, complete and decline, notes, hours and fee, wallet, profile), signed in with the vendor's Selldone account; "For specialists" in the footer |

- 1.4.1 (27 Dec 2026): deploy 1115, release 01MAW6TY7Y68K58W9B5DHJSB02; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist (logs: `release-1.4.1.log`, `release-1.4.1-upload.log`; the first run built and passed its checks, then the CLI answered "Could not verify sign-in. Check your connection and try again." and nothing was uploaded; the upload alone was run again through the kit’s guards on the same package and passed at once). Pinned on domain 1306 and as the shop’s default. Found on the owner’s double check of the whole flow with a new doctor (doctor 101, Dr. Clara Montrose; the workspace’s `SELLDONE-MISSING-FEATURES.md`, "Doctor 101 and the whole flow again"):
  - **The checkout keeps what is typed during a save** (`lyTypedOf`, `lyKeepTyped` in `components/ly/buy/ly-cart.ts`; the basket update’s answer handler in `pages/basket/cart/StorefrontPageBasketCart.vue`). Each contact field saves the basket when it is left (throttled, 3 s); the answer was written over the whole `receiver_info`, so the name, phone or note typed while it was on its way went back to what had been sent. On the live shop a note for the clinic typed right after the phone vanished twice and the bookings were placed without it. Now a field changed since the update left keeps the buyer’s words and goes with the next update. This is the base’s checkout: sister Layouts on the same base have the same fault.
  - **The note for the clinic reaches the doctor** (`DX_NOTE_KEY`, `dxNoteIsField`, `dxVisitNote` in `dx-data.ts`; `dxSaveLineNotes` and `nx_place` in `ly-cart.ts`; `answersOf` in `dx-panel-data.ts`). Selldone keeps the checkout’s note on the order (`receiver_info.message`): the shop owner’s order returns it, a vendor’s order does not (checked on the shop). At "Confirm booking" the note is now also written on each visit’s own line as one more answer (`message.note`, through Selldone’s endpoint for a line’s answers, which kept the undeclared key; at most 6 s, and a failed save never holds the booking back). The panel shows it under "What the patient told you" as "Note from the patient", the patient’s visit page and the cart as "Your note for the clinic". A visit whose own form already has a field named `note` keeps that field.
  - Checked on the dev server against the live API: the precise case (leave the note, type again 120 ms later, wait for the answer) lost the new words before the change and keeps them after it; booking SS-99 carried its note to the visit page and to the live panel. Checked on the live shop after the pin: the site loads release 01MAW6TY7Y68K58W9B5DHJSB02; name, email, phone and note typed one after the other keep the note; booking SS-102 placed from the live build shows "Your note for the clinic" on the visit page and "Note from the patient" in the panel; consoles clean. The same walk, pressed in the pages on 1.4.0 before the change: a booking from the profile with the patient’s zone and the reminder, the panel’s Confirm, a message to the patient and its place on the visit page, a bill, its payment online (Stripe in test mode, started from the dev server), "Visit done" with Undo on a visit of today, "I cannot take this visit", the hours editor (a day opened and closed), Earnings. Not run: the fast checks; the reminder email’s arrival.
- 1.4.0 (27 Dec 2026): deploy 1112, release 01MAVK0ZXG10WAX7HEM15GF6Z8; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist (log: `release-1.4.0.log`; the first run built and then stopped in its own check on a network timeout, "the storefront HTML did not come", followed by EADDRINUSE on the check's port 9151: nothing was uploaded, the port was free afterwards and the second run passed). Pinned on domain 1306 and as the shop's default. Asked by the owner ("Selldone shipped updates and fixed what you wanted"): what Selldone changed was read from its public source and the registry, then called on the shop (the workspace's `SELLDONE-MISSING-FEATURES.md`, the section of 27 Dec), then used:
  - **Time zones for the patient** (`components/ly/dx/dx-zones.ts`, new and shared with the panel; `DxBooking`; `dx-data` `dxVisitInstant`, `dxVisitYourLine`, `dxVisitZoneWord`, `dxVisitCalendar`). The booking box knows the patient's zone (the device's, or one chosen under "Change my time zone", kept on the device) and sends it as `preferences.appointment.customer_timezone` when the shop's `service_customer_timezone` is not off; the visit stays on the clinic's clock and each time shows the patient's own under it when the clocks differ ("1:00 PM / 12:30 AM Tue"). The zone sentence reads "Los Angeles, Pacific Time (GMT−8)" instead of the IANA name. "Email me a reminder one hour before the visit" is Selldone's `email_reminder`. A zone name is sent only when it is one Selldone takes, and a booking Selldone refuses for its zone is sent again without it. The cart, the receipt, the drawer, the visit page and My visits add "Your time: … (Tehran, GMT+3:30)"; the visit page has "Add to my calendar" (an .ics with the real moment).
  - **The patient's pages follow the doctor** (`dx-data` `dxVisitStage`, the visit page, `od.ts`, `kalio-account.ts` `standing`): the doctor's step on each line of the patient's order (`items[].vendor_service_state`) moves the four steps, the lead sentence and the row in My visits; a no-show says so. A bill with `cash_review_pending` / `cash_receipt_status: "pending"` reads "Paid in cash at the clinic · being confirmed", has no "Pay online" and is counted under "Cash being confirmed", not "Still to pay" (`DxOrderPayments`).
  - **The panel**: the time zone picker is open with visits booked ahead (Selldone keeps each booking's own zone and moment; the editor says the booked visits will read another hour, and `toBooking` places them on the clinic's clock of today); the length is still kept; after a save that changed the zone the doctor's vendor profile gets it as `service_timezone`; "New bookings: booked at once / I confirm each one" is offered on every own visit again (the doctor's Confirm now confirms the patient's reservation); a refused step shows a sentence for Selldone's `reason` (`refusalWord`); a booking's Patient card has "Patient's own time" when the patient booked from another zone.
  - Checked on the dev server (the patient's side against the live API as a guest, booking SS-87; the panel on the saved answers): both clocks and the next-day mark, the zone list, the reminder, the cart and the receipt, the visit page through Confirm, bill, cash report and "Visit done", My visits, the panel's hours with three visits ahead (zone open, length kept, the bookings one hour later after a move to New York), at 375 px no sideways scroll. Checked on the live shop after the pin: the site loads release 01MAVK0ZXG10WAX7HEM15GF6Z8; booking SS-84's page reads "Visit completed", "Your time … (Berlin, GMT+1)" and "Being confirmed" with no pay button; a 15-minute visit's box shows both clocks; the panel (signed in with the Selldone session already open in the browser) has the zone open with visits ahead, the "New bookings" card, and "Patient's own time … in Tehran" on SS-87; consoles clean. Not run: the fast checks; a booking placed from the live build itself (the two test bookings were placed before the pin and from the dev server); the reminder email's arrival; a refusal's sentence in the panel's own page (the reasons were read from the API's answers).
- 1.3.2 (26 Dec 2026): deploy 1111, release 01MASANMCXNEP6BHBH1F3WR2XQ; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist, uploaded at the first try (log: `release-1.3.2.log`). Pinned on domain 1306 and as the shop's default. One change, asked by the owner ("the time zone must be selectable"): the time zone picker on top of the week in the hours editor (`DxPanelHoursEdit`; `zoneList`, `zoneWord`, `zoneNow`, `deviceZone` in `dx-panel-data.ts`), and the read-only hours say "Times in Chicago, Central Time (GMT−6)". Checked against Selldone on a doctor's own visit with no bookings: a vendor's save of `outputs.timezone` is taken; "Asia/Calcutta" (a name a Chromium browser still lists) answers 422 "must be a valid zone" and "Asia/Kolkata" is taken, so the browser's old names are renamed before the list is shown; with a booking ahead the zone is kept (422), and the picker is off with "n visits are booked ahead…". Checked on the dev server's saved answers at desktop width and at 375 (locked, open, save, no sideways scroll, console clean) and on the live shop signed in: Dr. David Kim's visit from Los Angeles to Denver, the profile page then read "(America/Denver)", and back to Los Angeles (the product's outputs are as they were). Not run: the fast checks. Not changed: the patient's side, where Selldone keeps the product's zone only (asked of Selldone: the workspace's `SELLDONE-MISSING-FEATURES.md`, "Time zones").
- 1.3.1 (26 Dec 2026): deploy 1110, release 01MAS23EYX0PSXCGVR2RB2BP67; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist, uploaded at the first try (log: `release-1.3.1.log`). One change (the cash button's waiting label), found on the live walk of 1.3.0 written under "The whole scenario on the live shop".
- 1.3.0 (26 Dec 2026): deploy 1109, release 01MARZ4HXX1AK7QHNPDEZX88RC; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist, uploaded at the first try (log: `release-1.3.0.log`). Checked as written under "Selldone's service marketplace update": the dev server's saved answers at 1280 and 375, every new call against Selldone on the test bookings, two guest bookings on half hours. Not run: the fast checks; the panel signed in on the live shop.
- 1.2.4 (25 Dec 2026): deploy 1108, release 01MAPYJRVW2C34ZERH7S9K9H9V; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist, uploaded at the first try (log: `release-1.2.4.log`). Pinned on domain 1306 and as the shop's default. On the live shop the page loads this release and its files carry the new words and styles (the panel's chunk, the shared `ly` chunk, `shop.css`). Not done on the live shop: the signed-in walk through the question, because the built-in browser's Selldone sign-in had ended (the authorize step went to selldone.com's login page). No fast checks were run for this release; the new parts were measured on the dev server (white on the attention colour, and the reverse on the bar's Save).
- 1.2.3 (24 Dec 2026): deploy 1107, release 01MAMJSQ7ASS27ZN5HDMN49AS2; server verify true (js_match and css_match), `PROD-CHECK OK` on the doctors' own visit products, zip matches dist (logs: `release-1.2.3.log`, `release-1.2.3-upload.log`). The first upload was cut by the connection during the CLI's 2FA check (the CLI logged out, the guard restored the login); the retry passed. No fast checks were run for this release (the change is three lines of the panel's frame).
- 1.2.2 (24 Dec 2026): deploy 1106, release 01MAMCF0SADFWR2JVA5PQW65EH; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist (logs: `release-1.2.2.log`, `release-1.2.2-upload.log`). The first upload stopped at the CLI's 2FA prompt and left the saved login empty; the kit's upload guard restored it from its backup and the next try passed without a code (one more try before it was cut by the connection, nothing registered). Fast checks on dev before it: 63 states could not be read because Google's Arabic font did not load on this connection ("a stylesheet did not load"); every state that loaded had 0 findings.
- GitHub and the Official Layouts list (27 Dec 2026, on the owner's word): the public repo's `main` carries one commit for 1.4.0 (the wiki pages had no change) and entry 30 is on deploy 1112; `selldone.com/custom-layouts/doctorio` reads "v1.4.0". The entry's description gained three sentences (the patient's own time with the reminder and the calendar file, the visit page following the specialist's steps, a new booking taken at once or waiting for the specialist's confirmation); the gallery is as it was (24 pictures).
- GitHub (26 Dec 2026): the public repo's `main` carries one commit for 1.3.0 and, later the same day on the owner's word, one for 1.3.2 (it holds 1.3.1 too; no 1.3.1 commit of its own); the wiki pages had no change either time. The Official Layouts entry 30 stayed on deploy 1108 (1.2.4) that day: the admin connector had no working connection.
- Official Layouts list (27 Dec 2026, the owner reconnected the admin connector and asked for pictures of the panel's different pages): entry 30 is on deploy 1111 (1.3.2); `selldone.com/custom-layouts/doctorio` reads "v1.3.2". The gallery holds 24 pictures (the list's limit), seven of them the specialist panel: Today, the bookings list, one booking (contact, message, fee, bill, cash), Hours and fee (time zone, breaks, visit length), Earnings, My profile, and three phones. They are taken on the dev server's saved answers with invented patients and the dev notice hidden (`../panel-demo-fixtures.cjs`, then `../panel-gallery-shots.cjs`; files in `../shots/panel-gallery`). To make room, six storefront pictures left the gallery (the Specialties menu, How booking works, One specialty, Help, the directory and a profile in dark mode) and the 1.2.1 panel picture was replaced; all seven are still the entry's own assets and can be put back. The description's panel paragraph now says what 1.3.x does (visit done or not come, the patient's contact, a message, fee, bill and cash, the hours editor with the time zone, the payout request).
- Official Layouts list and GitHub (25 Dec 2026): entry 30 moved to deploy 1108 (1.2.4), its text and gallery unchanged; the public repo's `main` carries one commit for 1.2.4 (1.2.2 and 1.2.3 are described in its message); the wiki pages had no change.
- Official Layouts list (24 Dec 2026): entry 30 (`selldone.com/custom-layouts/doctorio`) published with deploy 1101 (1.2.1); a paragraph on the specialist panel added to its description and one gallery image (the panel's Today page, 24 of 24 images).
- 1.2.1 (24 Dec 2026): deploy 1101, release 01MAKHMPXJWEH0Y2FH1XPW6HN3; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist (log: `release-1.2.1.log`; the upload was cut twice by this machine's connection, ECONNRESET after about 30 s, with no version registered, and passed on the third try: `release-1.2.1-upload.log`); fast checks on dev before it: ring, card-edge, contrast, shape TOTAL 0.
- 1.2.0 (24 Dec 2026): deploy 1100, release 01MAJM8YTBB2GE32FQF22VZZT2; server verify true (js_match and css_match), `PROD-CHECK OK`, zip matches dist (log: `release-1.2.0.log`); fast checks on dev before it: ring, card-edge, contrast, shape TOTAL 0.

- 1.1.0 (13 Dec 2026): deploy 1009, release 01M9PAJTTFQAJ2CXKPSGXCB3ZK; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.0.log`). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.0; the domain's loading screen set from `scripts/loading/config.json` (mode custom, head 2427 B, body 586 B). The shop's default Layout (the myselldone address) was left at 1.0.2.
- 1.1.1 (13 Dec 2026): deploy 1016, release 01M9Q0J6T67ZA1SVKK4Q6620Y6; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.1.log`). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.1. Seen on a real order (SS-14): `preferences.dx_deposit` stays on the order line and the clinic's bill is listed.
- 1.1.2 (22 Dec 2026): deploy 1066, release 01MAFT0MEXDN699XBD7CZ0R61X; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.2.log`; run with `PW=<kalio-marketplace playwright index.js>`, without it the production check cannot find Playwright from this folder and stops before the upload). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.2. Live: the visit page of product 747738 loads this release, shows "This hour is reserved for you as soon as the booking is placed." above "Book with a $10 deposit", no console errors. Real orders read the same day carry `service_reservation` (SS-14 `confirmed`, SS-5 `released` after its 48-hour cancellation). Not looked at live: the order page and My visits (signed-in pages), manual approval (no visit uses it).
- 1.1.3 (22 Dec 2026): deploy 1068, release 01MAFY41536P790A0N2WYR1QRA; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.3.log`). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.3. One change, in `style/doctorio.scss`: Selldone's stock service row at the bottom of the visit order page (`SShopServiceTasks` > `ServiceBillingItem`) shows an orange "Not pricing yet!" chip until the seller sets an agreed price on the line, also on a booking whose deposit is paid; the chip is hidden there (it is the row's only elevated chip), the Payments block above already says what was paid and that the clinic bills the rest. Seen on the dev server with made-up orders (`shots/order-preview-states.cjs`, cases confirmed and progress, 1440 and 390): the chip is gone, the row keeps the name and the "Appointment" label. Live: the site loads this release and its stylesheet carries the rule; no console errors on the visit page of product 747738. Not looked at: the order page on the live site (a signed-in page), and a line with an agreed price set by the clinic (Selldone's row then shows the price in the chip's place). Left as it is: in the Preparation stage Selldone's row opens and shows the patient an empty "Appointment" date field and a weekly hours grid, which repeats the Visits block.
- 1.1.4 (22 Dec 2026): deploy 1069, release 01MAFYCZAK4SH27KCJGPEG400K; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.4.log`; the release script's own verify call timed out connecting to api.selldone.com after the upload was accepted, so the script ended with EXIT 1; the verify was run again by hand with the installed CLI, `$(npm root -g)/selldone-cli`, and its answer is at the end of the log). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.4. One change, in `style/doctorio-dir.scss`: in the profile's "Ask a question before you book" box, Selldone's message form shows a notice with a Login button; the rule that gives the notice's icons the notice's ink also coloured the icon inside the button, which made it the button's colour on the button (invisible), so "Login" looked pushed to the right. The button's icon now inherits the button's own colour. Live, profile 873, green and blue palettes: icon white on the button, 16 px each side of the content, no console errors.
- 1.1.5 (22 Dec 2026): deploy 1070, release 01MAFZB064W70MQC79EH7JDGWN; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.5.log`). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.5. The visit order page (`StorefrontPageBasketOrderServiceDashboard.vue`): Selldone's service row (`SShopServiceTasks`) is now given only the lines that have something of its own to show (`stockLines`: every line except a visit whose service type's form is `reserve` alone, read from `ServiceTypes`), and is not drawn when no line is left; for an appointment it repeated the visit's time and, in the Preparation stage, opened with an empty "Appointment" date field and a weekly hours grid. What that row alone showed, the time the seller records on the line (`service_item.reserved_at`), moved into the Visits line: `dxClinicTime` (`dx-data.ts`) writes it in the clinic's time zone as "Time set by the clinic · Fri, Dec 25 · 9:30 AM" when it is not exactly the hour booked (always when the hour is shared), not on a cancelled booking. Seen on the dev server with made-up orders (`shots/order-preview-states.cjs`, cases confirmed and progress, and progress with `CLINIC_TIME=1`, 1440 and 390): no row after the messages, the new line in place, the script's text-contrast audit of the page passes (45 texts). Live: the site loads this release and its stylesheet carries the new rule, no console errors on the visit page of product 747738. Not looked at: the order page on the live site (a signed-in page); a real order with a seller-set time (the value is parsed the way Selldone's own row parses it, `new Date(value)`); an order that mixes a visit with another service type.
- 1.1.6 (23 Dec 2026): deploy 1071, release 01MAG44JW7FK3VJER1721GG3T1; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.6.log`). Pinned on doctorio.selldone.shop (domain 1306) at exactly 1.1.6. The profile's question form (above). Before the upload the fast checks ran on the dev server: ring TOTAL 0 (90 states), card-edge TOTAL 0 (188), contrast TOTAL 0 (588), shape TOTAL 0 (173) (`../shots/checks-1.1.6/base.log`). Seen on the dev server: the signed-out box, the form with a made-up signed-in user (fields, the missing-field line, the error line after a send that Selldone refused with 401). Not seen: a message really sent (it needs a signed-in customer; the connector's own call is refused with 401 as well). Selldone's four demo blog posts (789737 to 789740) were deleted from the shop the same day; the health guides list the shop's own four posts.
- 1.1.7 (23 Dec 2026): deploy 1073, release 01MAG51KRDZSAF17JMHZVF3DRK; server verify extracting:false, error:null, js_match and css_match true (log: `release-1.1.7.log`; fast checks before it, the same four totals at 0, `../shots/checks-1.1.7/base.log`). Pinned on doctorio.selldone.shop (domain 1306) and set as the shop's default Layout (it was 1.0.2), both at exactly 1.1.7. A visit whose fee the clinic sets (above). **Walked on the live site as a guest, with real orders**: product 747736 (Brandon Scott) was switched to `pricing: AGREEMENT` for this and left so (every other visit is `FIX` with its deposit); the profile, the booking box, the cart and the checkout read as described; "Send booking request" created SS-29 (basket 33370, 29 Dec 12:00 America/Denver); its page read "Request sent. The clinic confirms the fee." with "Visit fee · Not set yet"; after the seller set the price through the API (`service_item.set`, 75) it read "Visit fee · Not paid yet · $75.00 · To pay · You pay this at the clinic.", with no "Time set by the clinic" line and no console error. The first test order, SS-24 (basket 33365, 30 Dec 18:00, placed on 1.1.5 and priced the same way), was then rejected by the seller: its page reads "This booking was cancelled." and "The clinic could not take this booking." Also seen live there: My visits lists both orders for the guest, and the order page has no Selldone service row. Not seen: an online payment of a fee (the shop has no online gateway), a mixed cart of a deposit visit and an agreed-fee visit, Arabic.
- 1.1.8 (23 Dec 2026): deploy 1074, release 01MAG5P5QDG5R6NEB1MSHMK572; server verify true (log: `release-1.1.8.log`; fast checks before it, the four totals at 0, `../shots/checks-1.1.8/base.log`). Pinned on the domain and as the shop's default. My visits (`components/kalio/account/kalio-account.ts` `standing`, `KalioOrdersBoard.vue`, `components/ly/order/od.ts` `orderLine`): a rejected booking's row says "Cancelled" in place of an amount to pay and drops the reservation's chip (Selldone keeps the reservation `confirmed` for 48 hours after a rejection); a request whose fee is not set gets its own standing, `awaits-fee`. Live: the rejected row read right; the request row did not (next line).
- 1.1.9 (23 Dec 2026): deploy 1075, release 01MAG612R36BKPAGA4ZECQQB7C; server verify true, `PROD-CHECK OK` (log: `release-1.1.9.log`; no fast-check run of its own, the change is one condition). Pinned on doctorio.selldone.shop (domain 1306) and as the shop's default, both at exactly 1.1.9. Selldone's order list (`…/basket/orders-SERVICE`) carries no `type` on a record, so 1.1.8's rule never matched; the list's own kind (`ORDER_KIND`) is used now. **Live, as the guest who booked**: My visits lists SS-32 (basket 33372, a request sent on 1.1.8 for 28 Dec 11:00 and left unpriced) as "Waiting for the clinic's fee · the clinic confirms the fee" with no amount, under Upcoming; SS-29 as "Waiting for payment · $75.00 to pay"; SS-24 as "Not accepted · Cancelled"; no console error. These three orders and product 747736's `AGREEMENT` pricing are left on the shop as the working example. Selldone's version list of Layout 66 shows the newest ten versions only (1.1.0 to 1.1.9); whether 1.0.x can still be pinned was not tried.

## 1.1.2 release candidate (22 Dec 2026, not uploaded)

How a visit is confirmed, the reservation's state, Selldone's four service-order stages, "My visits" (above). Built with `NO_UPLOAD=1 LAYOUT_ID=66 bash scripts/release.sh 1.1.2 desk` through `pw-lock.sh`: 274 files, `PROD-CHECK OK` (home, a specialty, a profile, the visit's product page, the health guides, a guide, the cart with one visit, where the booking box was in deposit mode and the cart line said "Booking deposit", and the checkout; the visit was taken out again), `zip matches dist`, `NO_UPLOAD: stopping before the upload` (log: `release-1.1.2-rc.log`; `dist.zip` is this build, 9.4 MB).

## 1.1.1 release candidate (13 Dec 2026, not uploaded)

Booking deposit (above). Built with `NO_UPLOAD=1 LAYOUT_ID=66 bash scripts/release.sh 1.1.1 desk` through `pw-lock.sh`: 274 files, `PROD-CHECK OK` (the built bundle through doctorio.selldone.shop's own HTML: home, a specialty, a profile, the visit's product page, the health guides, a guide, the cart with one visit and the checkout; the visit was taken out again), `zip matches dist`, `NO_UPLOAD: stopping before the upload` (log: `release-1.1.1-rc.log`; `dist.zip` is this build, 9.4 MB).

`scripts/prod-check.mjs` now also follows the deposit: when the booking box of the walked visit is in deposit mode, its cart line must say "Booking deposit" (and must not when it is not); this build printed "booking box in deposit mode: yes; the cart line says "Booking deposit": yes". Its first run of this version failed on the check's own walk, not on the Layout: it took the first `/listing/` link on the home as the specialty, and the newest profiles had drawn before the specialties, so it opened a profile and then found no search to pick a profile from. The check now takes a link with one segment under `/listing`.

## 1.1.0 release candidate (13 Dec 2026, not uploaded)

Built with `NO_UPLOAD=1 LAYOUT_ID=66 bash scripts/release.sh 1.1.0 desk`: 274 files, `PROD-CHECK OK` (the built bundle through doctorio.selldone.shop's own HTML: home, a specialty, a profile, the visit's product page, the health guides, a guide, the cart with one visit and the checkout; the visit was taken out again), `zip matches dist`, `NO_UPLOAD: stopping before the upload` (log: `release-1.1.0-rc.log`; `dist.zip` is this build, 9.4 MB).
