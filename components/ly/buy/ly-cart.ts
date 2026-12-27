/*
 * What the bag page's B markup reads on top of Selldone's own
 * basket page script (pages/basket/cart/StorefrontPageBasketCart.vue keeps
 * its whole script: bill, basket config, coupons, shipping options, guest
 * email, the payment window). Mixed into that page.
 *
 * - The page has two stages, as the mockup's two pages (cart-b.html,
 *   checkout-b.html): the bag (rows, the ways to receive it, the receipt,
 *   "Checkout", "Often added") and the checkout (step pills in the title
 *   band, numbered cards, the receipt beside them). ?step=checkout opens the
 *   second; both are the same Selldone basket.
 * - The checkout's cards write Selldone's own basket config: the guest's
 *   email (guest_email), the receiver's phone and note (receiver_info.phone,
 *   .message), the delivery way and its window (delivery_info.type, .custom,
 *   .days, .time_spans), the billing address (billing).
 * - Pickup is Selldone's: the pickup point becomes the receiver (its address,
 *   phone and place), so the bag shows the counter instead of an address.
 */
import { ShopTransportations } from "@selldone/core-js/enums/logistic/ShopTransportations";
import { ETA } from "@selldone/core-js/enums/logistic/ETA.ts";
import { catImage, catOf, catTitle, catTo, closeLayer, deliveryWays, hueOf, isLocalWay, layer, loadDm, ly, bySells, openLayer, pickupName, shopFacts, unitOf, productTo, wayIconOf, wayTitle } from "../ly";
import { catalogueRoute } from "../../kalio/kalio-catalog";
import { DX_NOTE_KEY, dxNoteIsField, dxCartApprovalNote, dxCategoryRoute, dxDepositLines, dxDepositNote, dxDir, dxIsAgreed, dxIsVisit, dxLineNote, dxLineApprovalLine, dxLoadDir, dxMoney, dxPayWhere, dxVisitAnswers, dxVisitPast, dxVisitType, dxVisitWhen, dxVisitYourLine } from "../dx/dx-data";
import { shownCount, stepTo } from "../../kalio/kalio-basket";
import { productImage } from "../../kalio/kalio-catalog";
import { money } from "../../region-switcher/region";
import { t } from "../../kalio/i18n/kalio-i18n";

declare const window: any;

/** The shop's own record of a way (its fee and free threshold live there;
    the bill's copy may leave them out). */
export function shopWay(shop: any, way: any): any {
  return (shop?.transportations || []).find((x: any) => x.type === way?.type && (!way?.id || !x.id || x.id === way.id)) || (shop?.transportations || []).find((x: any) => x.type === way?.type) || way;
}

/** A delivery way's icon in the mockup's set. */
export function wayIcon(type: string): string {
  return wayIconOf(type);
}

/** A delivery window by the shop's own word ("Morning"), not Selldone's hours. */
export function windowWord(value: string): string {
  const words: Record<string, string> = {
    Morning: t("bakini.n.co.winMorning", "Morning"),
    Evening: t("bakini.n.co.winEvening", "Evening"),
    Night: t("bakini.n.co.winNight", "Night"),
    Instant: t("bakini.n.co.winInstant", "Instant"),
  };
  return words[value] || value;
}

/** "<way> · <window>" when the shopper chose one window. */
export function wayWindowLine(shop: any, info: any): string {
  if (!info?.type) return "";
  const way = shopWay(shop, { type: info.type });
  const name = wayTitle(way, shop);
  /* Only a window the way itself offers (a way the bill switched to keeps
     the old way's window in delivery_info). */
  const one = info.custom && (info.time_spans || []).length === 1 ? info.time_spans[0] : null;
  const win = one && Array.isArray(way?.time_spans) && way.time_spans.includes(one) ? windowWord(one) : "";
  return win ? `${name} · ${win}` : name;
}

/** The way's reach, from its own data ("Local delivery within 30 km of the
    bakery", "Ships anywhere"). */
export function wayReach(shop: any, given: any): string {
  const item = { ...(given || {}), ...shopWay(shop, given) };
  if (item.message) return item.message;
  /* A pickup has no reach: the counter's address and hours say it (Bakio's
     pickup order SM-40 read "Local delivery within 100 km", 13 Nov 2026). */
  if (item.type === ShopTransportations.Pickup.code) return "";
  if (item.type === "Global") return t("bakini.n.co.anywhere", "Ships anywhere");
  if (isLocalWay(item)) return t("bakini.n.co.within", "Local delivery within {km} km of the bakery", { km: item.distance });
  /* Selldone's "no limit" (99999 km): not "within 99,999 km" */
  if (Number(item.distance) >= 1000) return t("ly.co.toDoor", "Delivered to your door");
  return "";
}

/** True when the order or bill is collected at a pickup counter. */
export function isPickupWay(info: any): boolean {
  return info?.type === ShopTransportations.Pickup.code;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The receiver's fields the buyer types in at checkout (the name for the clinic, the phone, the note). */
const TYPED = ["name", "phone", "message"] as const;

/** What the buyer has typed for the receiver so far: taken when a basket update leaves. */
export function lyTypedOf(receiver: any): Record<string, string> {
  const r = receiver && typeof receiver === "object" && !Array.isArray(receiver) ? receiver : {};
  const out: Record<string, string> = {};
  for (const k of TYPED) out[k] = r[k] == null ? "" : String(r[k]);
  return out;
}

/**
 * The receiver to keep when a basket update's answer comes back. The answer carries the name, phone and note as
 * they were sent; a field the buyer changed while the update was on its way keeps the buyer's words (it leaves
 * with the next update, on blur). Without this the answer put the field back: a note typed while the phone's
 * update was in flight was wiped (seen on Doctorio, 27 Dec 2026).
 */
export function lyKeepTyped(answer: any, sent: Record<string, string>, now: any): any {
  if (!now || typeof now !== "object" || Array.isArray(now)) return answer;
  const typed = lyTypedOf(now);
  const changed = TYPED.filter((k) => typed[k] !== (sent?.[k] ?? ""));
  if (!changed.length) return answer;
  const next: any = answer && typeof answer === "object" && !Array.isArray(answer) ? { ...answer } : {};
  for (const k of changed) next[k] = now[k];
  return next;
}

export default {
  data: () => ({ ly, layer, nx_touched: {} as Record<string, boolean>, nx_tried: false, nx_billing_other: false, nx_note: "" }),

  computed: {
    /* The delivery sheet is the layer "dlvm" (one layer at a time, ly.ts). */
    delivery_sheet: {
      get(this: any): boolean {
        return this.layer.open === "dlvm";
      },
      set(this: any, v: boolean) {
        if (v) openLayer("dlvm");
        else if (this.layer.open === "dlvm") closeLayer();
      },
    },
    /* The step pills' icons and states as the mockup draws them. */
    pr_steps(this: any) {
      const icons: Record<string, string> = { bag: "bag", details: "user", delivery: "bike", payment: "cash" };
      return this.nx_steps.map((s: any) => ({ ...s, icon: icons[s.key], state: s.state === "todo" ? "next" : s.state }));
    },
    /* "Often added": six best sellers not in the bag, from other collections first. */
    pr_often(this: any): any[] {
      const inBag = new Set(this.nx_lines.map((it: any) => it.product_id));
      const cats = new Set(this.nx_lines.map((it: any) => it.product?.category_id));
      const all = bySells(this.ly.products.filter((p: any) => p.quantity > 0 && !inBag.has(p.id)));
      const out: any[] = [];
      const used = new Set();
      for (const p of all) if (out.length < 6 && !cats.has(p.category_id) && !used.has(p.category_id)) out.push(p) && used.add(p.category_id);
      for (const p of all) if (out.length < 6 && !out.includes(p)) out.push(p);
      return out.length >= 6 ? out : out.length >= 3 ? out.slice(0, 3) : out.slice(0, out.length >= 2 ? 2 : 0);
    },
    dmContactTo(): any {
      return { name: window.$storefront.routes.SHOP_CONTACT_US };
    },
    dmShopName(this: any): string {
      const n = this.$shop?.title || "";
      return n.charAt(0).toUpperCase() + n.slice(1);
    },
    /* "Place order" (cash on delivery or at pickup) or "Continue to payment". */
    pr_place_label(this: any): string {
      if (this.is_service_need_pricing) return this.isService ? t("dx.pc.send", "Confirm booking") : this.$t("basket_page.pre_confirm_service");
      /* short and plain (the owner, 23 Nov 2026: "Place order · pay $5,250" read crooked): the total is on the receipt
         right above; cash on delivery or at pickup only places the order, any other way goes on to the payment */
      return this.nx_cod_only ? t("ly.co.placeOrder", "Place order") : t("ly.co.toPay", "Continue to payment");
    },
    nx_stage(this: any): "bag" | "checkout" {
      return this.$route?.query?.step === "checkout" ? "checkout" : "bag";
    },
    nx_facts(this: any) {
      return shopFacts(this.$shop);
    },
    nx_lines(this: any): any[] {
      return (this.basket?.items || []).filter((it: any) => shownCount(it.product || { id: it.product_id }, it) > 0);
    },
    nx_currency(this: any): string {
      return this.bill?.currency || this.basket?.currency;
    },
    /* The receipt, in Selldone's own sums: full price, the items' savings,
       offers, delivery, the total. */
    nx_rc(this: any) {
      const b = this.bill || {};
      return {
        full: Number(b.items_price) || 0,
        save: Number(b.items_discount) || 0,
        offer: Number(b.offer) || 0,
        delivery: typeof b.delivery_price === "number" ? b.delivery_price : -1,
        total: Number(b.sum) || 0,
      };
    },
    /* "Savings · 25% off" when every line saves the same percent. */
    nx_save_label(this: any): string {
      const offs = this.nx_lines.filter((it: any) => it.dis > 0).map((it: any) => Math.round((it.dis / (it.price + it.dis)) * 100));
      if (offs.length && offs.length === this.nx_lines.length && offs.every((x: number) => x === offs[0]))
        return t("bakini.n.co.savingsOff", "Savings · {off}% off", { off: offs[0] });
      return t("bakini.n.co.savings", "Savings");
    },
    nx_way(this: any) {
      return this.transportation_now || null;
    },
    nx_is_pickup(this: any): boolean {
      return this.delivery_info?.type === ShopTransportations.Pickup.code;
    },
    nx_pickup_point(this: any) {
      const way = this.transportation_list?.find((x: any) => x.type === ShopTransportations.Pickup.code);
      return way?.pickups?.[0] || this.nx_facts.pickupPoint || null;
    },
    /* The receiver is the pickup counter (left from choosing pickup). */
    nx_receiver_is_pickup(this: any): boolean {
      const r = this.receiver_info;
      const pickups = this.transportation_list?.filter((x: any) => x.type === ShopTransportations.Pickup.code).flatMap((x: any) => x.pickups || []) || [];
      return !!r?.address && pickups.some((p: any) => p.address === r.address && (p.name || "") === (r.name || ""));
    },
    nx_has_address(this: any): boolean {
      return !!(this.receiver_info?.address && this.is_valid_location && !this.nx_receiver_is_pickup);
    },
    nx_email: {
      get(this: any): string {
        return this.user ? this.user.email || "" : this.guest_email || "";
      },
      set(this: any, v: string) {
        if (this.user) return;
        this.guest_email = (v || "").trim();
      },
    },
    nx_phone: {
      get(this: any): string {
        const r = this.receiver_info || {};
        if (this.nx_receiver_is_pickup && r.phone === this.nx_pickup_point?.phone) return "";
        return r.phone || "";
      },
      set(this: any, v: string) {
        if (!this.basket) return;
        if (!this.basket.receiver_info || Array.isArray(this.basket.receiver_info)) this.basket.receiver_info = {};
        this.basket.receiver_info.phone = v;
      },
    },
    /* Doctorio: a guest's name for the clinic (a clinic has to know who is coming). It is the receiver's name
       (receiver_info.name), saved with the basket config like the phone: the fields Selldone's own cart writes for
       a guest's service order, and the ones Selldone shows to the visit's doctor (the vendor order's guest_contact)
       when the marketplace shares a guest's contact. A home visit has its name with its address, and a signed-in
       patient has the account's. */
    dxAskName(this: any): boolean {
      return !this.user && !!this.has_guest_payment && !!this.isService && !this.has_delivery && !this.receiver_info?.address;
    },
    /* the cart's bill says when the shop shows a guest's contact to the doctor (bill.vendor_service_guest_contact,
       as in Selldone's own cart); only then the checkout says so */
    dxContactShared(this: any): boolean {
      return this.dxAskName && this.bill?.vendor_service_guest_contact === true;
    },
    nx_name: {
      get(this: any): string {
        return String((this.receiver_info || {}).name || "");
      },
      set(this: any, v: string) {
        if (!this.basket) return;
        if (!this.basket.receiver_info || Array.isArray(this.basket.receiver_info)) this.basket.receiver_info = {};
        this.basket.receiver_info.name = v;
      },
    },
    nx_name_ok(this: any): boolean {
      return String(this.nx_name || "").trim().length >= 2;
    },
    nx_note_value: {
      get(this: any): string {
        const r = this.receiver_info || {};
        /* the counter's own note (left from choosing pickup) is not the buyer's */
        if (this.nx_receiver_is_pickup && r.message && r.message === this.nx_pickup_point?.message) return "";
        return r.message || "";
      },
      set(this: any, v: string) {
        if (!this.basket) return;
        if (!this.basket.receiver_info || Array.isArray(this.basket.receiver_info)) this.basket.receiver_info = {};
        this.basket.receiver_info.message = v;
      },
    },
    /* Doctorio: a visit at home is the only one that needs an address */
    dxHomeVisit(this: any): boolean {
      return !!this.isService && (this.basket?.items || []).some((it: any) => /home/i.test(dxVisitType(it, this.$shop?.name)));
    },
    /* the phone and a note for the clinic: every cart of visits, and every cart that is delivered */
    dxAskContact(this: any): boolean {
      return !!this.has_delivery || !!this.isService;
    },
    /* Booking deposit (1.1.1): which lines were booked with a deposit ("all", "some", "none"); the receipt's first
       row, its total and the checkout's words follow it. A line says so itself (dx-data, dxDepositNote). */
    dxDeposits(this: any): "all" | "some" | "none" {
      return dxDepositLines(this.basket?.items || []);
    },
    /* A request (1.1.7): a visit of the cart has its fee set by the clinic afterwards, so Selldone takes the whole
       cart as a request and charges nothing at checkout (BasketHelper.IsServiceAndNeedPricing). The receipt then
       shows "Due now" with zero and, when every such line kept its fee, "To pay at your visit" (1.1.11: the words
       say a booking whose fee is paid to the clinic, as the directories people know do). */
    dxRequest(this: any): boolean {
      return !!this.isService && !!this.is_service_need_pricing;
    },
    /* what the cart's pay-the-clinic visits come to (the fee each line kept), or null when a line kept none */
    dxClinicDue(this: any): number | null {
      let sum = 0;
      for (const it of this.basket?.items || []) {
        if (!dxIsAgreed(it?.product)) continue;
        const n = dxLineNote(it);
        if (!n || (n.currency && this.basket?.currency && n.currency !== this.basket.currency)) return null;
        sum += n.fee * (Number(it.count) || 1);
      }
      return sum > 0 ? sum : null;
    },
    dxFullLabel(this: any): string {
      if (this.dxDeposits === "all") return t("dx.dep.label", "Booking deposit");
      if (this.dxDeposits === "some") return t("dx.dep.mixed", "Visits and booking deposits");
      return t("ly.co.full", "Items at full price");
    },
    dxTotalLabel(this: any): string {
      return this.dxDeposits === "none" && !this.dxRequest ? t("ly.co.total", "Total") : t("dx.dep.dueTotal", "Due now");
    },
    /* how the cart's visits are confirmed, in one line for the checkout's receipt ("" when unknown) */
    dxHowNote(this: any): string {
      return dxCartApprovalNote(this.basket?.items || [], this.$shop?.name);
    },
    /* the one short line under the receipt ("" when no line was booked with a deposit) */
    dxDepNote(this: any): string {
      if (this.dxRequest) return t("dx.pc.note", "You pay the visit fee to the clinic at your visit. The clinic’s bill appears on the visit’s page.");
      if (this.dxDeposits === "all") return t("dx.dep.note", "The clinic bills the rest of the visit and any extra services. Each bill appears on the visit’s page.");
      if (this.dxDeposits === "some") return t("dx.dep.noteSome", "For a visit booked with a deposit, the clinic bills the rest and any extra services. Each bill appears on the visit’s page.");
      return "";
    },
    /* the sentence added to the cart's lead, and the checkout's lead */
    dxDepBagLead(this: any): string {
      if (this.dxRequest) return " " + t("dx.req.bagLead", "Nothing is charged now.");
      if (this.dxDeposits === "all") return " " + t("dx.dep.bagLead", "Only the booking deposit is charged now.");
      if (this.dxDeposits === "some") return " " + t("dx.dep.bagLeadSome", "A visit booked with a deposit is charged only its deposit now.");
      return "";
    },
    dxDepCoLead(this: any): string {
      if (this.dxRequest) return t("dx.pc.coLead", "You confirm the booking here. Nothing is charged now; you pay the clinic at your visit.");
      if (this.dxDeposits === "all") return t("dx.dep.coLead", "You pay the booking deposit now. The clinic bills the rest of the visit and any extra services.");
      if (this.dxDeposits === "some") return t("dx.dep.coLeadSome", "A visit booked with a deposit is charged only its deposit now; the clinic bills the rest of that visit and any extra services.");
      return "";
    },
    /* the directory's specialties (the empty cart's shortcuts) */
    dxCats(this: any): any[] {
      dxLoadDir(String(this.$shop?.name || ""));
      return dxDir.cats;
    },
    nx_email_ok(this: any): boolean {
      return !!this.user || EMAIL.test(this.guest_email || "");
    },
    nx_phone_ok(this: any): boolean {
      return String(this.nx_phone || "").replace(/\D/g, "").length >= 7;
    },
    nx_billing_custom(this: any): boolean {
      return !!this.billing?.custom || this.nx_billing_other;
    },
    /* What is still needed before Pay, named (the mockup's list). */
    nx_missing(this: any): { key: string; label: string }[] {
      const m: { key: string; label: string }[] = [];
      if (!this.user && !this.has_guest_payment) m.push({ key: "signin", label: t("bakini.n.co.needSignIn", "signing in") });
      /* Doctorio: the clinic has to know who is coming (a guest's name; the first field of the card) */
      if (this.dxAskName && !this.nx_name_ok) m.push({ key: "name", label: t("dx.co.needName", "your name") });
      if (!this.user && this.has_guest_payment && !this.nx_email_ok)
        m.push({ key: "email", label: this.guest_email ? t("bakini.n.co.needEmailValid", "a valid email") : t("bakini.n.co.needEmail", "your email") });
      /* Doctorio: a cart of visits asks the phone (the clinic may call); the address only for a home visit (has_delivery) */
      if (this.dxAskContact && !this.nx_phone_ok) m.push({ key: "phone", label: t("bakini.n.co.needPhone", "a phone number") });
      if (this.has_delivery && !this.nx_is_pickup && !this.nx_has_address)
        m.push({ key: "address", label: this.isService ? t("dx.co.needVisitAddress", "the address for the home visit") : t("bakini.n.co.needAddress", "a delivery address") });
      if (this.nx_billing_custom && !(this.billing?.address && this.billing?.name)) m.push({ key: "billing", label: t("bakini.n.co.needBilling", "the billing address") });
      return m;
    },
    /* Step pills: Bag (done), Details, Delivery, Payment. */
    nx_steps(this: any) {
      const miss = this.nx_missing.map((x: any) => x.key);
      /* a cart of services has no Delivery step: its address belongs to Details */
      const inDetails = this.isService ? ["signin", "email", "phone", "address", "billing"] : ["signin", "email", "phone"];
      const details = miss.some((k: string) => inDetails.includes(k)) ? "cur" : "done";
      const delivery = miss.some((k: string) => ["address", "billing"].includes(k)) ? (details === "done" ? "cur" : "todo") : details === "done" ? "done" : "todo";
      const payment = details === "done" && delivery === "done" ? "cur" : "todo";
      const steps = [
        { key: "bag", label: t("bakini.n.co.stepBag", "Bag"), state: "done", to: { query: {} } },
        { key: "details", label: t("bakini.n.co.stepDetails", "Details"), state: details, anchor: "co-details" },
        { key: "delivery", label: t("bakini.n.co.stepDelivery", "Delivery"), state: delivery, anchor: "co-delivery" },
        /* a booking with nothing to pay now has no payment step: its last step confirms it (Doctorio 1.1.13) */
        { key: "payment", label: this.dxRequest ? t("dx.pc.stepConfirm", "Confirm") : t("bakini.n.co.stepPayment", "Payment"), state: payment, anchor: "co-pay" },
      ];
      /* a cart of services has no delivery step (nothing is delivered) */
      return !this.has_delivery || this.isService ? steps.filter((x) => x.key !== "delivery") : steps;
    },
    /* Every way to pay is cash on delivery (Bakio): the button says so. */
    nx_cod_only(this: any): boolean {
      const ways = this.payment_ways;
      return !!ways && ways.length > 0 && ways.every((g: any) => g.cod);
    },
    nx_no_gateway(this: any): boolean {
      return !!this.payment_ways && !this.payment_ways.length && this.nx_rc.total > 0 && !this.is_service_need_pricing && !this.isSubscription;
    },
    nx_place_label(this: any): string {
      if (this.is_service_need_pricing) return this.isService ? t("dx.pc.send", "Confirm booking") : this.$t("basket_page.pre_confirm_service");
      /* short and plain (the owner, 23 Nov 2026: "Place order · pay $5,250" read crooked): the total is on the receipt
         right above; cash on delivery only places the order, any other way goes on to the payment */
      return this.nx_cod_only ? t("ly.co.placeOrder", "Place order") : t("ly.co.toPay", "Continue to payment");
    },
    nx_way_line(this: any): string {
      const way = this.nx_way;
      if (!way) return "";
      const name = wayTitle(way, this.$shop);
      /* only a window this way offers (one kept from another way is not shown) */
      const one = this.delivery_info?.custom && this.delivery_info?.time_spans?.length === 1 ? this.delivery_info.time_spans[0] : null;
      const full = { ...way, ...shopWay(this.$shop, way) };
      const offered = Array.isArray(full.time_spans) && [ETA.weekday_timeframe.code, ETA.timeframe.code].includes(full.eta) ? full.time_spans : [];
      const spans = one && offered.includes(one) ? windowWord(one) : "";
      return spans ? `${name} · ${spans}` : name;
    },
    nx_delivery_label(this: any): string {
      const way = this.nx_way;
      return way ? wayTitle(way, this.$shop) : t("bakini.n.co.delivery", "Delivery");
    },
    /* The receipt's delivery value. Selldone sends -1 for "paid on delivery"
       (the way's SOD switch); a way with no fee at all (no fixed fee, no rate
       by distance or weight) is free either way, as its card says. */
    nx_delivery_value(this: any): string {
      const d = this.nx_rc.delivery;
      if (d > 0) return this.nx_money(d);
      if (d === 0 || this.nx_way_is_free) return t("bakini.n.co.free", "Free");
      return t("bakini.n.co.atDoor", "On delivery");
    },
    /* The chosen way costs nothing: no fixed fee, no rate by distance or weight. */
    nx_way_is_free(this: any): boolean {
      const way = this.nx_way ? { ...this.nx_way, ...shopWay(this.$shop, this.nx_way) } : null;
      if (!way) return false;
      if (way.type === ShopTransportations.Pickup.code) return true;
      return !(Number(way.const) > 0) && !(Number(way.distance_rate) > 0) && !(Number(way.weight_rate) > 0);
    },
    /* No address yet (or the pickup counter in its place) and the shop has ways to the door the bill does not list
       yet (a courier's radius, a truck): they come with the address at checkout. With an address in, nx_door_note
       says what reaches it (Storybook 1.0.8 and Toy Fair 1.0.5 kept this note with a Los Angeles address set). */
    nx_more_later(this: any): boolean {
      if (this.nx_has_address) return false;
      const listed = new Set((this.transportation_list || []).map((w: any) => w.type));
      return deliveryWays(this.$shop).some((w: any) => !w.pickup && !listed.has(w.type));
    },
    /* The delivery address in a few words ("900 West 5th Street, Los Angeles"). */
    nx_addr_short(this: any): string {
      const r = this.receiver_info || {};
      const street = String(r.address || "").split(",")[0].trim();
      const city = String(r.city || "").trim();
      return city && !street.toLowerCase().includes(city.toLowerCase()) ? [street, city].filter(Boolean).join(", ") : street || city;
    },
    /* With an address: the ways to the door that reach it, by name and fee ("To <street>, <city>: <way> (free)."),
       or plainly that none does, and the pickup point instead when the shop has one. Empty without an address. */
    nx_door_note(this: any): string {
      if (!this.nx_has_address) return "";
      const place = this.nx_addr_short || t("ly.co.thisAddress", "this address");
      const door = this.nx_ways_in_order.filter((w: any) => w.type !== ShopTransportations.Pickup.code);
      if (door.length) {
        const ways = door.map((w: any) => {
          const fee = this.nx_way_fee(w);
          return `${wayTitle(w, this.$shop)} (${fee.charAt(0).toLocaleLowerCase() + fee.slice(1)})`;
        });
        return t("ly.co.doorTo", "To {place}: {ways}.", { place, ways: this.dmList(ways) });
      }
      const pickup = this.nx_ways_in_order.find((w: any) => w.type === ShopTransportations.Pickup.code);
      const pt = pickup?.pickups?.[0] || (pickup ? shopWay(this.$shop, pickup)?.pickups?.[0] : null);
      return pt
        ? t("ly.co.noDoorPickup", "Door delivery doesn't reach {place}. Pickup is available at {point}.", { place, point: pickupName(pt) })
        : t("ly.co.noDoor", "Door delivery doesn't reach {place}. Try another address at checkout.", { place });
    },
    /* The bag's delivery ways in the checkout's order: the ways, then pickup. */
    nx_ways_in_order(this: any): any[] {
      const pickup = ShopTransportations.Pickup.code;
      /* pickup only with a pickup point (deliveryWays() in ly.ts): without one it cannot be chosen */
      const list = (this.transportation_list || []).filter((w: any) => w.type !== pickup || (Array.isArray(w.pickups) && w.pickups.length > 0) || shopWay(this.$shop, w)?.pickups?.length);
      return [...list.filter((w: any) => w.type !== pickup), ...list.filter((w: any) => w.type === pickup)];
    },
    shopTo(): any {
      return catalogueRoute({});
    },
    nx_often(this: any): any[] {
      const inBag = new Set(this.nx_lines.map((it: any) => it.product_id));
      return bySells(this.ly.products.filter((p: any) => p.quantity > 0 && !inBag.has(p.id))).slice(0, 12);
    },
  },

  created() {
    loadDm();
  },

  methods: {
    t,
    hueOf,
    catTo,
    wayIcon,
    catImg(c: any) {
      return catImage(c, 128);
    },
    openLayer,
    /* Doctorio: a booked visit on a line: its day and hour (the hour as a window when it is shared), the patient's answers */
    dxIsVisit,
    dxPast(it: any): boolean {
      return dxVisitPast(it);
    },
    dxWhen(it: any): string {
      return dxVisitWhen(it, (this as any).$shop?.name);
    },
    /* "Your time: Tue, Dec 29 · 6:00 PM (Berlin, GMT+1)", when the line keeps the patient's own zone */
    dxYour(it: any): string {
      return dxVisitYourLine(it, (this as any).$shop?.name);
    },
    dxAnswers(it: any) {
      return dxVisitAnswers(it, (this as any).$shop?.name);
    },
    dxType(it: any): string {
      return dxVisitType(it, (this as any).$shop?.name);
    },
    dxCatTo: dxCategoryRoute,
    /* how this line's visit is confirmed: automatically, or after the clinic's review ("" when capacity is not tracked) */
    dxHow(it: any): string {
      return dxLineApprovalLine(it, (this as any).$shop?.name);
    },
    /* a line booked with a deposit: the note the booking kept with it ({ fee, currency, unit, item }) or null */
    dxDeposit: dxDepositNote,
    /* "visit fee from $60.00 per visit": the fee the patient saw on the profile when booking */
    dxFeeLine(it: any): string {
      const n = dxIsAgreed(it?.product) ? dxLineNote(it) : dxDepositNote(it);
      if (!n) return "";
      if (dxIsAgreed(it?.product)) return t("dx.pc.lineFee", "{fee} per {unit}", { fee: dxMoney(n.fee, n.currency || undefined), unit: n.unit || t("dx.card.visit", "visit") });
      return t("dx.dep.lineFee", "visit fee from {fee} per {unit}", { fee: dxMoney(n.fee, n.currency || undefined), unit: n.unit || t("dx.card.visit", "visit") });
    },
    /* a visit's own page; a deposit line names the profile it was booked on, so the page shows the same fee */
    /* a visit whose fee the clinic sets after the request: its line shows no amount (nothing is charged for it) */
    dxAgreed(it: any): boolean {
      return dxIsAgreed(it?.product);
    },
    /* "Pay at the clinic" (a video visit: "Pay the clinic directly") */
    dxWhere(it: any): string {
      return dxPayWhere(dxVisitType(it, (this as any).$shop?.name));
    },
    dxLineTo(it: any) {
      const n = dxLineNote(it);
      return { name: window.$storefront.routes.PRODUCT_PAGE, params: { product_id: String(it.product_id) }, query: n?.item ? { from: String(n.item) } : {} };
    },
    /* The stock word of a line ("Only 2 left" / "In stock"). */
    dmLow(it: any): boolean {
      const q = Number(it.product?.quantity);
      return q > 0 && q <= 5;
    },
    dmStock(this: any, it: any): string {
      const q = Number(it.product?.quantity);
      if (!(q > 0)) return t("ly.card.soldOut", "Sold out");
      return q <= 5 ? t("ly.card.onlyLeftCap", "Only {n} left", { n: q }) : t("ly.card.inStock", "In stock");
    },
    /* A way's own line on its card (its reach, or the counter's note). */
    dmWayNote(this: any, way: any): string {
      if (way?.type === ShopTransportations.Pickup.code) return way.pickups?.[0]?.message || "";
      return wayReach(this.$shop, way);
    },
    dmList(items: string[]): string {
      try {
        return new Intl.ListFormat(document.documentElement.lang || "en", { style: "long", type: "conjunction" }).format(items);
      } catch {
        return items.join(", ");
      }
    },
    /* A collection's best seller, as its little plate. */
    catTop(this: any, c: any) {
      const top = bySells(this.ly.products.filter((p: any) => p.category_id === c.id))[0];
      return top ? productImage(top, true) : null;
    },
    /* The way's own title, else words from its kind (ly.ts). */
    wayTitleOf(this: any, way: any): string {
      return wayTitle(way, this.$shop);
    },
    unitOf,
    productTo,
    nx_cat(this: any, it: any): string {
      return catTitle(catOf(it.product?.category_id));
    },
    nx_img(it: any): string | null {
      return productImage(it.product || {}, true);
    },
    nx_money(this: any, n: number): string {
      return money(Number(n) || 0, this.nx_currency);
    },
    nx_shown(it: any): number {
      return shownCount(it.product || { id: it.product_id }, it);
    },
    nx_remove(this: any, it: any) {
      stepTo(this, { id: it.product_id, type: it.product?.type }, it, 0);
    },
    nx_unit(it: any): string {
      return unitOf(it.product || {});
    },
    nx_go_checkout(this: any) {
      this.$router.push({ query: { ...this.$route.query, step: "checkout" } }).catch(() => {});
      window.scrollTo({ top: 0 });
    },
    nx_go_bag(this: any) {
      const q = { ...this.$route.query };
      delete q.step;
      this.$router.push({ query: q }).catch(() => {});
    },
    nx_scroll_to(this: any, id: string) {
      const el = document.getElementById(id);
      if (!el) return;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
      el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
      const input = el.querySelector("input, textarea, button") as HTMLElement | null;
      try {
        input?.focus({ preventScroll: true });
      } catch {
        /* nothing to focus */
      }
    },
    nx_goto(this: any, key: string) {
      this.nx_touched = { ...this.nx_touched, [key]: true };
      if (key === "signin") return this.NeedLogin();
      if (key === "address") return this.nx_scroll_to("co-address");
      if (key === "billing") return this.nx_scroll_to("co-billing");
      return this.nx_scroll_to("co-f-" + key);
    },
    /* the phone field takes digits and the usual marks only (letters were accepted, then refused) */
    nx_phone_input(this: any, e: any) {
      const clean = String(e.target.value || "").replace(/[^0-9+()\-.\s]/g, "");
      if (clean !== e.target.value) e.target.value = clean;
      this.nx_phone = clean;
    },
    nx_save_contact(this: any) {
      this.nx_touched = { ...this.nx_touched, email: true, phone: true };
      if (!this.user && this.guest_email && !this.nx_email_ok) return;
      this.setBasketConfig();
    },
    /* the name is marked only once its own field was left (leaving the email must not turn the name red) */
    nx_save_name(this: any) {
      this.nx_name = String(this.nx_name || "").trim().replace(/\s+/g, " ");
      this.nx_touched = { ...this.nx_touched, name: true };
      if (!this.user && this.guest_email && !this.nx_email_ok) return;
      this.setBasketConfig();
    },
    nx_set_billing(this: any, custom: boolean) {
      this.nx_billing_other = custom;
      if (!custom) {
        this.billing = { ...(this.billing || {}), custom: false };
        this.setBasketConfig();
      }
    },
    /* Bag stage: choosing a way here writes Selldone's delivery type (and,
       for pickup, the pickup point as the receiver, as Selldone's own
       pickup choice does). */
    nx_pick_way(this: any, way: any) {
      if (!this.basket || !way) return;
      /* the buyer's own phone and note go with them from way to way */
      const phone = this.nx_phone;
      const note = this.nx_note_value;
      const fromPickup = this.nx_receiver_is_pickup;
      this.delivery_info.type = way.type;
      if (way.type === ShopTransportations.Pickup.code && way.pickups?.length) {
        const point = way.pickups[0];
        this.basket.receiver_info = Object.assign({}, point, { phone: phone || point.phone, message: note || point.message });
      } else if (fromPickup) {
        /* leaving pickup: the counter's address is not a delivery address */
        this.basket.receiver_info = { phone, message: note };
      }
      this.setBasketConfig();
    },
    nx_way_fee(this: any, given: any): string {
      if (!given) return "";
      const way = { ...given, ...shopWay(this.$shop, given) };
      const free = !!way.free_shipping && !(Number(way.free_shipping_limit) > 0);
      if (way.type === ShopTransportations.Pickup.code || free) return t("bakini.n.co.free", "Free");
      const fee = Number(way.const) || 0;
      /* priced by distance or weight: the address sets it */
      if (!fee && (Number(way.distance_rate) > 0 || Number(way.weight_rate) > 0)) return way.sod ? t("bakini.n.co.atDoor", "On delivery") : t("bakini.n.co.byAddress", "Set by your address");
      const over = way.free_shipping && Number(way.free_shipping_limit) > 0 ? money(Number(way.free_shipping_limit), way.currency, { short: "auto" }) : "";
      if (!fee) return over ? t("bakini.n.co.freeOver", "Free over {amount}", { amount: over }) : t("bakini.n.co.free", "Free");
      const base = money(fee, way.currency);
      return over ? t("bakini.n.co.feeFreeOver", "{fee} · free over {amount}", { fee: base, amount: over }) : base;
    },
    /* Place order: what is missing first (named, the first one focused),
       then Selldone's own Pay (the payment window). */
    /* Chrome's autofill shows the email and phone before it tells the page (no input event until the first click or
       key): read them from the page before checking (Launchwell 1.0.1, 4 Dec 2026). */
    nx_read_fields(this: any) {
      let changed = false;
      const read = (id: string, key: "nx_email" | "nx_phone" | "nx_name") => {
        const el = this.$el?.querySelector?.(`#${id}`) as HTMLInputElement | null;
        if (!el || el.disabled) return;
        const v = String(el.value || "").trim();
        if (v && v !== String(this[key] || "").trim()) {
          this[key] = v;
          changed = true;
        }
      };
      read("co-name", "nx_name");
      read("co-email", "nx_email");
      read("co-phone", "nx_phone");
      if (changed) this.nx_save_contact();
    },
    /**
     * Doctorio: write the checkout's note for the clinic on every visit in the cart (the line's own answers, under
     * DX_NOTE_KEY). The doctor's panel reads a visit's answers; the order's receiver note reaches the shop only.
     * An emptied note is taken off the lines again.
     */
    async dxSaveLineNotes(this: any): Promise<void> {
      const basket = this.basket;
      if (!this.isService || !basket?.id || !Array.isArray(basket.items)) return;
      const note = String(this.nx_note_value || "").trim();
      for (const item of basket.items) {
        if (!item?.id || !dxIsVisit(item) || dxNoteIsField(item.product)) continue;
        const before = item.message && typeof item.message === "object" && !Array.isArray(item.message) ? item.message : {};
        if (String(before[DX_NOTE_KEY] ?? "") === note) continue;
        const message: Record<string, any> = { ...before };
        if (note) message[DX_NOTE_KEY] = note;
        else delete message[DX_NOTE_KEY];
        const form = new FormData();
        form.append("basket_id", String(basket.id));
        form.append("basket_item_id", String(item.id));
        form.append("message", JSON.stringify(message));
        const { data } = await window.axios.post(window.XAPI.POST_BASKET_ITEM_MESSAGE(this.$shop.name, item.product_id), form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        if (data?.item) item.message = data.item.message;
      }
    },
    nx_place(this: any) {
      this.nx_read_fields();
      const miss = this.nx_missing;
      if (miss.length) {
        this.nx_tried = true;
        const touched: Record<string, boolean> = { ...this.nx_touched };
        miss.forEach((x: any) => (touched[x.key] = true));
        this.nx_touched = touched;
        const box = this.$el?.querySelector?.("[data-miss]");
        if (box) {
          box.classList.add("shake");
          setTimeout(() => box.classList.remove("shake"), 400);
        }
        if (miss[0].key === "address") return this.openAddress();
        return this.nx_goto(miss[0].key);
      }
      this.setBasketConfig();
      /* Selldone's payment window shows the bill the page holds: open it only once the last update has come
         back (busy_save), so a way chosen a moment ago is the one priced (19 Nov 2026). At most 15 s. */
      if (this.ly_pay_waiting) return;
      this.ly_pay_waiting = true;
      /* Doctorio: the note for the clinic goes on each visit's own line first, where the doctor reads it. A note
         that could not be saved there never holds the booking back (the shop still has it with the order). */
      const notes: Promise<void> = Promise.race([this.dxSaveLineNotes().catch(() => {}), new Promise<void>((r) => setTimeout(r, 6000))]);
      const open = () => {
        if (!this.ly_pay_waiting) return;
        this.ly_pay_waiting = false;
        stop();
        clearTimeout(timer);
        notes.then(() => this.onPay());
      };
      const stop = this.$watch(
        () => this.busy_save || this.busy_bill,
        (busy: boolean) => {
          if (!busy) open();
        },
      );
      const timer = setTimeout(open, 15000);
      if (!this.busy_save && !this.busy_bill) open();
    },
  },
};
