<!--
  - Copyright (c) 2023-2024. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<!--
  Doctorio: the order page of booked visits. The steps are Selldone's four service-order stages (Review,
  Confirmation, Preparation, Delivered: Basket.ServiceOrderStates, read from the order's delivery_state) in visit
  words: Booking received (Request received while the clinic reviews it), Confirmed, Visit in progress, Visit completed; a cancelled or rejected order, or one whose
  every reservation was released, shows no step as reached and says so. Each line shows the specialist, the visit's
  day and time (with its minute; a whole hour that several patients share reads as a window), the reservation's own state (the line's
  service_reservation.status: time held while payment is pending, waiting for the clinic's confirmation, time
  confirmed, cancelled and released) and the patient's answers (visit type, reason, …) from the line's message; the
  address shows only when the order carries one (a home visit). Then what the clinic wrote to the patient (the
  order's service_messages, sent from the specialist panel), the Payments block (what was charged at booking,
  a booking deposit when the visit was booked with one, and every bill the clinic issues afterwards, each payable
  with Selldone's own bill payment: DxOrderPayments), the messages, and Selldone's own returns and withdrawal with their
  own behaviour. Selldone's own service row (tasks, rental dates, a subscription, a charge) shows only for lines that
  have such a part: for an appointment it repeated the visit's time with an empty date field and a weekly hours grid,
  so a visit shows instead, in its own line, the time the clinic recorded when it differs from the hour booked.

  1.4.0 (Selldone's update of 26 Dec 2026). The steps follow the doctor: each line of the patient's order now
  carries the doctor's own step (items[].vendor_service_state, dx-data's dxVisitStage), so "Confirmed" and "Visit
  completed" show when the doctor presses them in the panel, and a visit the doctor marked as not attended says
  so. A visit shows the patient's own time under the clinic's when the booking kept their time zone, and "Add to my
  calendar" gives a calendar file with the visit's real moment.
-->
<template>
  <div class="dx-order">
    <section :aria-label="t('dx.od.stepsAria', 'Where this booking stands')" class="dx-box dx-od-steps">
      <ol :class="{ '-off': cancelled }">
        <li v-for="(st, i) in steps" :key="st.key" :aria-current="i === step && !cancelled ? 'step' : undefined" :class="{ '-done': !cancelled && reached && i <= step }">
          <span aria-hidden="true" class="dx-od-dot"><ly-icon :name="st.icon" /></span>
          <b>{{ st.label }}</b>
          <small>{{ st.text }}</small>
        </li>
      </ol>
      <p v-if="cancelled" class="dx-warn dx-od-off"><ly-icon name="close" /><span>{{ cancelledText }}</span></p>
      <div class="dx-od-links">
        <router-link :to="{ name: window.$storefront.routes.HISTORY_ORDERS_SERVICE }" class="dx-textbtn"><ly-icon name="back" />{{ t("dx.od.allVisits", "All my visits") }}</router-link>
        <s-shop-share-order-button :basket="basket" class="ly-od-share"></s-shop-share-order-button>
      </div>
    </section>

    <section :aria-label="t('dx.od.visits', 'Visits')" class="dx-box">
      <h2 class="dx-t">{{ t("dx.od.visits", "Visits") }}</h2>
      <ul class="dx-od-list">
        <li v-for="it in basket.items" :key="it.id" class="dx-od-line">
          <router-link :to="productTo(it)" aria-hidden="true" class="dx-od-ph" tabindex="-1"><img v-if="image(it)" :src="image(it)" alt="" loading="lazy" /></router-link>
          <div class="dx-od-tx">
            <router-link :to="productTo(it)" class="dx-od-n"><bdi>{{ it.product?.title }}</bdi></router-link>
            <span v-if="isVisit(it)" :class="['dx-od-when', { '-off': reservationOf(it)?.key === 'released' || cancelled }]"><ly-icon name="cal" /><b>{{ whenOf(it) }}</b></span>
            <!-- the reservation's own state (Selldone's service_reservation on the line) -->
            <span v-if="reservationOf(it)" :class="['dx-rs', '-' + reservationOf(it).tone]"><ly-icon :name="reservationOf(it).icon" />{{ reservationOf(it).word }}</span>
            <span v-if="reservationOf(it)?.note && !cancelled" class="dx-note">{{ reservationOf(it).note }}</span>
            <!-- the time the clinic itself recorded on the visit (Selldone's service_item.reserved_at) -->
            <span v-if="clinicTimeOf(it) && !cancelled" class="dx-note dx-od-set"><b>{{ t("dx.od.clinicTime", "Time set by the clinic") }}</b> · {{ clinicTimeOf(it) }}</span>
            <!-- the patient's own time, when the booking kept their time zone and its clock differs from the clinic's -->
            <span v-if="yourOf(it) && !cancelled" class="dx-my">{{ yourOf(it) }}</span>
            <span v-if="zoneOf(it)" class="dx-note">{{ yourOf(it) ? t("dx.od.zoneClinic2", "The clinic’s time zone is {zone}.", { zone: zoneOf(it) }) : t("dx.bk.zoneOne", "Times are shown in the clinic’s time zone: {zone}.", { zone: zoneOf(it) }) }}</span>
            <button v-if="canCalendar(it)" class="dx-textbtn dx-od-cal" type="button" @click="addToCalendar(it)"><ly-icon name="cal" />{{ t("dx.od.calendar", "Add to my calendar") }}</button>
            <dl v-if="answersOf(it).length" class="dx-od-kv" data-shop-text>
              <template v-for="r in answersOf(it)" :key="r.k">
                <dt>{{ r.k }}</dt>
                <dd>{{ r.v }}</dd>
              </template>
            </dl>
            <span v-if="depositOf(it)" class="dx-note dx-od-dep"><b>{{ t("dx.dep.label", "Booking deposit") }}</b> · {{ feeLine(it) }}</span>
            <!-- the clinic sets this visit's fee: until it has, no amount stands on the line -->
            <span v-else-if="awaitsFee(it) && !cancelled" class="dx-note dx-od-dep"><b>{{ whereOf(it) }}</b><template v-if="feeLine(it)"> · {{ feeLine(it) }}</template></span>
            <span v-if="vendorOf(it)" class="dx-note" data-shop-text>{{ t("dx.od.by", "Provided by {name}", { name: vendorOf(it) }) }}</span>
          </div>
          <b v-if="!awaitsFee(it)" class="dx-od-p money">{{ priceOf(it) }}</b>
        </li>
      </ul>
    </section>

    <!-- what the clinic wrote to the patient about this booking: Selldone's service_messages on the order (the doctor's
         messages from the specialist panel, oldest first). Read-only here; the chat below is where the patient writes. -->
    <section v-if="clinicNotes.length" :aria-label="t('dx.od.fromClinic', 'Messages from the clinic')" class="dx-box dx-od-msgs">
      <h2 class="dx-t">{{ t("dx.od.fromClinic", "Messages from the clinic") }}</h2>
      <ul class="dx-od-notes">
        <li v-for="(m, i) in clinicNotes" :key="i">
          <p data-shop-text dir="auto">{{ m.text }}</p>
          <small
            ><template v-if="m.about"><bdi data-shop-text>{{ m.about }}</bdi> · </template><time v-if="m.when" :datetime="m.at">{{ m.when }}</time></small
          >
        </li>
      </ul>
    </section>

    <section v-if="address" :aria-label="t('dx.co.homeAddress', 'Address for the home visit')" class="dx-box">
      <h2 class="dx-t">{{ t("dx.co.homeAddress", "Address for the home visit") }}</h2>
      <p class="dx-prof-addr"><ly-icon name="pin" /><span><bdi>{{ address }}</bdi></span></p>
    </section>

    <!-- Payments: what was charged at booking (the base's Payment card in one row: Pay now while a payment waits),
         then the clinic's bills; and the bank transfers still open -->
    <dx-order-payments :basket="basket" @request:refresh="$emit('request:refresh')" />
    <div v-if="transfers.length" class="od-c ly-od-sd">
      <h2 class="co-h">{{ t("ly.od.transfer", "Pay by bank transfer") }}</h2>
      <table>
        <tbody>
          <s-shop-row-customer-pending-payment v-for="tr in transfers" :key="tr.id" :order="basket" :transaction="tr" />
        </tbody>
      </table>
    </div>

    <!-- the messages with the clinic (the base's chat) -->
    <ly-order-chat :basket="basket" class="dx-od-chat" />

    <!-- Selldone's own parts of a service order: its service row for lines that have tasks, dates, a subscription or a
         charge (never for a plain appointment, which the Visits block already shows), returns, a withdrawal -->
    <s-shop-service-tasks v-if="stockLines.length" :basket="basket" :items="stockLines" class="dx-od-tasks"></s-shop-service-tasks>
    <s-order-basket-return v-if="basket" :basket="basket" class="ly-od-sd" />
    <s-shop-customer-order-withdraw :order="basket" :payment="basket.payment" class="ly-od-sd" @request:refresh="$emit('request:refresh')" />
  </div>
</template>

<script lang="ts">
import DxOrderPayments from "../../../../../components/ly/dx/DxOrderPayments.vue";
import LyOrderChat from "../../../../../components/ly/order/LyOrderChat.vue";
import SShopRowCustomerPendingPayment from "@selldone/components-vue/storefront/order/payment/rows/SShopRowCustomerPendingPayment.vue";
import SShopCustomerOrderWithdraw from "@selldone/components-vue/storefront/order/payment/withdraw/SShopCustomerOrderWithdraw.vue";
import LyIcon from "../../../../../components/ly/LyIcon.vue";
import SOrderBasketReturn from "@selldone/components-vue/storefront/order/basket/return/SOrderBasketReturn.vue";
import SShopServiceTasks from "@selldone/components-vue/storefront/product/service/SShopServiceTasks.vue";
import SShopShareOrderButton from "@selldone/components-vue/storefront/order/share-order/SShopShareOrderButton.vue";
import { productImage } from "../../../../../components/kalio/kalio-catalog";
import { t } from "../../../../../components/kalio/i18n/kalio-i18n";
import { ServiceTypes } from "@selldone/core-js/enums/product/ServiceTypes.ts";
import { dxAllReleased, dxAwaitsFee, dxLineAgreed, dxOrderAgreed, dxPayWhere, dxVisitType, dxClinicTime, dxDepositNote, dxIsVisit, dxLineNote, dxOrderAwaitsFee, dxMoney, dxReservation, dxVisitAnswers, dxVisitCalendar, dxVisitInstant, dxVisitStage, dxVisitWhen, dxVisitYourLine, dxVisitZoneWord } from "../../../../../components/ly/dx/dx-data";


export default {
  name: "StorefrontPageBasketOrderServiceDashboard",
  components: { DxOrderPayments, LyOrderChat, LyIcon, SShopShareOrderButton, SShopServiceTasks, SShopRowCustomerPendingPayment, SShopCustomerOrderWithdraw, SOrderBasketReturn },
  emits: ["request:refresh"],

  props: {
    basket: { type: Object, require: true },
  },

  data: () => ({ window }),

  computed: {
    shop() {
      return this.getShop();
    },
    /* the clinic could not take the booking (Selldone's reject reason on the order) */
    rejected() {
      return !!this.basket?.reject;
    },
    /* every reservation of the order was released: the visits will not take place */
    released() {
      return dxAllReleased(this.basket);
    },
    /* where the booking stands: the doctor's own steps when the order carries them (dx-data, dxVisitStage) */
    stage() {
      return dxVisitStage(this.basket);
    },
    /* cancelled, rejected, every time released, or closed by the doctor (did not come, could not take it): no step
       is shown as reached */
    cancelled() {
      return this.basket?.status === "Canceled" || this.rejected || this.released || !!this.stage.ended;
    },
    cancelledText() {
      if (this.stage.ended === "noShow" && this.basket?.status !== "Canceled" && !this.rejected) return t("dx.od.noShow", "The clinic recorded that this visit did not take place because the patient did not come. If that is not right, write to the clinic in the messages below.");
      if (this.rejected || this.stage.ended === "rejected") return t("dx.od.rejected", "The clinic could not take this booking. The visit will not take place.");
      if (this.basket?.status !== "Canceled" && this.released) return t("dx.od.releasedAll", "The clinic released the time of this booking. The visit will not take place.");
      return t("dx.od.cancelled", "This booking was cancelled. Nothing more will happen with it.");
    },
    /* the order waits for its payment: the request is not with the clinic yet */
    unpaid() {
      return this.basket?.status === "Reserved";
    },
    /* nothing was charged at booking and the clinic has not set the fee yet (a visit whose fee the clinic sets) */
    awaitsFees() {
      return dxOrderAwaitsFee(this.basket);
    },
    /* booked without a payment and not paid yet: the fee is paid to the clinic, so the order is not "pending" */
    paysClinic() {
      return this.awaitsFees || (this.unpaid && dxOrderAgreed(this.basket));
    },
    /* a line still waits for the clinic's own confirmation (manual review) */
    waitsReview() {
      return (this.basket?.items || []).some((it) => dxReservation(it)?.key === "pending");
    },
    /* Selldone's four stages in visit words: Review, Confirmation, Preparation, Delivered */
    steps() {
      const first = this.paysClinic
        ? this.waitsReview
          ? t("dx.od.stReceivedReview", "The clinic is reviewing your request.")
          : t("dx.pc.stReceived", "Your time is held. You pay the clinic at your visit.")
        : this.unpaid
        ? t("dx.od.stReceivedPay", "Your time is held while the payment is pending.")
        : this.waitsReview
          ? t("dx.od.stReceivedReview", "The clinic is reviewing your request.")
          : t("dx.od.stReceivedP", "Your booking is with the clinic.");
      return [
        { key: "review", icon: "cal", label: this.waitsReview ? t("dx.od.stReceived", "Request received") : t("dx.od.stBooked", "Booking received"), text: first },
        { key: "confirmed", icon: "check", label: t("dx.od.stConfirmed", "Confirmed"), text: t("dx.od.stConfirmedP", "The clinic has confirmed the visit.") },
        { key: "progress", icon: "clock", label: t("dx.od.stProgress", "Visit in progress"), text: t("dx.od.stProgressP", "The clinic has started on your visit.") },
        { key: "done", icon: "heart", label: t("dx.od.stCompleted", "Visit completed"), text: t("dx.od.stCompletedP", "The visit has taken place.") },
      ];
    },
    /* where the booking is among the four steps (an unknown state counts as the first) */
    step() {
      return Math.min(Math.max(this.stage.step, 0), 3);
    },
    /* the steps count as reached: the booking is with the clinic. An order that still waits for its online payment
       is not, unless the doctor has already taken a step on it; a visit paid at the clinic never waits for one. */
    reached() {
      return !this.unpaid || this.paysClinic || (this.stage.fromDoctor && this.stage.step > 0);
    },
    /** Bank transfers still waiting: their details and the receipt upload. */
    transfers() {
      return (this.basket?.transactions_pending || []).filter((x) => x.dir && x.status !== "Succeeded");
    },
    /* the lines Selldone's own service row still has something to show for: every line except a visit whose service
       type is the appointment alone (its only part is the time, which the Visits block shows) */
    stockLines() {
      return (this.basket?.items || []).filter((it) => {
        const form = (ServiceTypes as any)?.[it.product?.outputs?.type]?.form;
        return !(dxIsVisit(it) && Array.isArray(form) && form.length === 1 && form[0] === "reserve");
      });
    },
    /* the clinic's messages to the patient (the order's service_messages: { item_id, text, sent_at }); with several
       visits in one booking each message names its visit; the time is shown in the reader's own time zone */
    clinicNotes() {
      const list = Array.isArray(this.basket?.service_messages) ? this.basket.service_messages : [];
      const lines = this.basket?.items || [];
      const fmt = new Intl.DateTimeFormat(document.documentElement.lang || undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      return list
        .filter((m) => m && typeof m.text === "string" && m.text.trim())
        .map((m) => {
          const at = new Date(m.sent_at);
          const line = lines.length > 1 ? lines.find((it) => it.id === m.item_id) : null;
          return { text: m.text.trim(), at: String(m.sent_at || ""), when: isNaN(at.getTime()) ? "" : fmt.format(at), about: String(line?.product?.title || "") };
        });
    },
    /* an address is on the order only for a home visit */
    address() {
      const r = this.basket?.receiver_info;
      if (!r || Array.isArray(r) || !r.address) return "";
      return [r.address, r.no, r.city, r.state, r.postal].filter(Boolean).join(", ");
    },
    /* the vendor's name only when the lines come from different vendors (one vendor holding every visit is not named) */
    manyVendors() {
      return new Set((this.basket?.items || []).map((it) => it.vendor_id || 0)).size > 1;
    },
  },

  methods: {
    t,
    isVisit: dxIsVisit,
    reservationOf: dxReservation,
    whenOf(it) {
      return dxVisitWhen(it, this.shop?.name);
    },
    clinicTimeOf(it) {
      return dxClinicTime(it, this.shop?.name);
    },
    zoneOf(it) {
      return dxIsVisit(it) ? dxVisitZoneWord(it, this.shop?.name) : "";
    },
    yourOf(it) {
      return dxVisitYourLine(it, this.shop?.name);
    },
    /* a calendar file makes sense for a visit that is still to come */
    canCalendar(it) {
      if (this.cancelled || this.stage.step >= 3 || !dxIsVisit(it) || dxReservation(it)?.key === "released") return false;
      const at = dxVisitInstant(it, this.shop?.name);
      return Number.isFinite(at) && at > Date.now();
    },
    /* the visit as a calendar file (its real moment, so the patient's calendar shows it on their own clock) */
    addToCalendar(it) {
      const doctor = String(it.product?.title || "").trim();
      const ics = dxVisitCalendar(it, {
        shop: this.shop?.name,
        title: doctor ? t("dx.od.calTitle", "Visit with {name}", { name: doctor }) : t("dx.od.calTitleNone", "Clinic visit"),
        note: t("dx.od.calWhen", "At the clinic: {when} ({zone})", { when: dxVisitWhen(it, this.shop?.name).replace(/[\u00a0\u2060]/g, (c) => (c === "\u00a0" ? " " : "")), zone: dxVisitZoneWord(it, this.shop?.name) }),
        url: window.location.href.split("?")[0],
      });
      if (!ics) return;
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
      link.download = "visit-" + (it.id || "") + ".ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    },
    answersOf(it) {
      return dxVisitAnswers(it, this.shop?.name);
    },
    /* a visit booked with a deposit (the note the booking kept with the line) and the fee the profile showed then */
    depositOf: (it) => dxDepositNote(it, true),
    awaitsFee: dxAwaitsFee,
    whereOf(it) {
      return dxPayWhere(dxVisitType(it, this.$shop?.name));
    },
    feeLine(it) {
      const n = dxLineNote(it);
      if (n && dxLineAgreed(it)) return t("dx.pc.lineFee", "{fee} per {unit}", { fee: dxMoney(n.fee, n.currency || undefined), unit: n.unit || t("dx.card.visit", "visit") });
      return n ? t("dx.dep.lineFee", "visit fee from {fee} per {unit}", { fee: dxMoney(n.fee, n.currency || undefined), unit: n.unit || t("dx.card.visit", "visit") }) : "";
    },
    vendorOf(it) {
      /* each doctor is a vendor of their own since 23 Dec 2026: the vendor's name is the doctor's, so it is not said
         twice under the doctor's own name */
      const name = String(it.vendor?.name || "").trim();
      return this.manyVendors && name && name.toLowerCase() !== String(it.product?.title || "").trim().toLowerCase() ? name : "";
    },
    priceOf(it) {
      return dxMoney((Number(it.price) || 0) * (Number(it.count) || 1), it.currency || this.basket?.currency);
    },
    image(it) {
      return productImage(it.product || {}, true);
    },
    productTo(it) {
      const from = dxLineNote(it)?.item;
      return { name: window.$storefront.routes.PRODUCT_PAGE, params: { product_id: String(it.product_id) }, query: from ? { from: String(from) } : {} };
    },
  },
};
</script>
