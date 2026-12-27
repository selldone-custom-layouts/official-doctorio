<!--
  Doctorio – the Payments block of a visit's order page ("My visits" detail), 1.1.1.

  A visit is paid in parts: what was charged at booking (a booking deposit when the visit was booked in deposit
  mode, see dx-data "Booking deposit"; otherwise the visit's fee) and the bills the clinic issues on the order
  afterwards for the rest of the fee and any extra services (Selldone's service bills: basket.bills, each with
  id, price, currency, status PENDING / PAYED / CANCELED and, once paid online, its payment).

  The first row is the base's Payment card in one line (LyOrderPay / KalioOrderReceipt read Selldone's payment
  and open transactions: Paid, To pay, Pay now, Use another way to pay, and the open payment's band). Each bill
  follows with its amount and state. A pending bill is paid with the platform's own bill payment
  (ShowPaymentDialogBill → Selldone's payment dialog → POST …/basket/{id}/bills/{bill}/pay/{gateway}); as on the
  stock order page the earliest pending bill is paid first. "Pay online" shows only when the shop has an online
  way to pay in the bill's currency; otherwise the bill says it is paid at the clinic. Nothing here is typed in:
  every amount and state is the order's.

  A request (1.1.10; dx-data dxOrderAgreed): Selldone takes no payment of the order itself, the clinic sets the fee
  on the order and collects it with bills (seen on SS-29, 23 Dec 2026: fee $75, one bill of $75 confirmed as paid in
  cash by the clinic, the order became Payed with no payment of its own). So the first row is the fee as a figure
  A bill the doctor reported as paid in cash waits for the marketplace's confirmation (Selldone's
  bills[].cash_review_pending / cash_receipt_status "pending", since 26 Dec 2026; read on the shop 27 Dec): it
  reads "Paid at the clinic · being confirmed", cannot be paid online meanwhile and is not counted as still to pay.
  (Pay at the clinic / To pay / Partly paid / Paid, from the paid bills; before the clinic puts the fee on the
  order, the fee the visit was booked at) and never a payment: "Paid so far" is the bills'.
-->
<template>
  <section :aria-label="t('dx.pay.title', 'Payments')" class="dx-box dx-pays">
    <h2 class="dx-t">{{ t("dx.pay.title", "Payments") }}</h2>
    <ul class="dx-pay-list">
      <!-- what was charged at booking -->
      <li :class="['dx-pay-row', '-' + first.state]">
        <span aria-hidden="true" class="dx-pay-ic"><ly-icon :name="first.icon" /></span>
        <div class="dx-pay-tx">
          <b>{{ first.label }}</b>
          <small v-if="first.how" data-shop-text>{{ first.how }}</small>
          <small v-for="card in basket.gift_cards || []" :key="card.number">{{ t("ly.od.giftCard", "Gift card {number}", { number: lastFour(card.number) }) }} · <span class="money">{{ money(card.amount, card.currency) }}</span></small>
          <small v-if="basket.cashback_order">{{ t("ly.od.cashback", "{amount} comes back to you", { amount: money(basket.cashback_order.amount_cashback, basket.cashback_order.currency) }) }}</small>
        </div>
        <b v-if="first.amount != null" class="dx-pay-am money">{{ money(first.amount, first.currency) }}</b>
        <span :class="['dx-pay-st', '-' + first.state]">{{ first.word }}</span>
        <div v-if="!cancelled && !agreedOrder && (pay.canPay || pay.canSwitch)" class="dx-pay-acts">
          <button v-if="pay.canPay" class="dx-btn" type="button" @click="payNow"><ly-icon name="lock" />{{ t("ly.od.payNow", "Pay now") }}</button>
          <button v-if="pay.canSwitch" class="dx-textbtn" type="button" @click="switchWay">{{ t("ly.od.payOther", "Use another way to pay") }}</button>
        </div>
        <!-- the open payment's band (time left, Resume; declined, expired, processing; TEST when it is not live) -->
        <ly-pay-band :basket="basket" />
      </li>

      <!-- the clinic's bills, oldest first -->
      <li v-for="row in billRows" :key="row.bill.id" :class="['dx-pay-row', '-' + row.state]">
        <span aria-hidden="true" class="dx-pay-ic"><ly-icon :name="row.icon" /></span>
        <div class="dx-pay-tx">
          <b>{{ row.label }}</b>
          <small v-if="row.how" data-shop-text>{{ row.how }}</small>
        </div>
        <b class="dx-pay-am money">{{ money(row.bill.price, row.bill.currency) }}</b>
        <span :class="['dx-pay-st', '-' + row.state]">{{ row.word }}</span>
        <div v-if="row.action" class="dx-pay-acts">
          <button v-if="row.action === 'pay'" class="dx-btn" type="button" @click="payBill(row.bill)"><ly-icon name="lock" />{{ t("dx.pay.online", "Pay online") }}</button>
          <span v-else class="dx-note">{{ row.action === "later" ? t("dx.pay.earlierFirst", "Pay the earlier bill first.") : t("dx.pay.atClinicP", "You pay this bill at the clinic.") }}</span>
        </div>
      </li>
    </ul>

    <dl v-if="sums" class="dx-pay-sum">
      <div>
        <dt>{{ t("dx.pay.paidSoFar", "Paid so far") }}</dt>
        <dd class="money">{{ money(sums.paid) }}</dd>
      </div>
      <div v-if="sums.review > 0">
        <dt>{{ t("dx.pay.inReview", "Cash being confirmed") }}</dt>
        <dd class="money">{{ money(sums.review) }}</dd>
      </div>
      <div v-if="sums.due > 0" class="-due">
        <dt>{{ t("dx.pay.stillDue", "Still to pay") }}</dt>
        <dd class="money">{{ money(sums.due) }}</dd>
      </div>
    </dl>

    <!-- a cancelled booking still lists what was paid; what happens to that money is the clinic's to say -->
    <p v-if="cancelled && sums && sums.paid > 0" class="dx-note">{{ t("dx.pay.cancelledPaid", "This booking was cancelled. What was paid is listed above; write to the clinic in the messages below about a refund.") }}</p>
    <p v-else-if="!cancelled && agreedOrder" class="dx-note">{{ t("dx.req.billsNote", "The clinic bills the visit fee and any extra services. Each bill appears here.") }}</p>
    <p v-else-if="!cancelled && isDeposit && !bills.length" class="dx-note">{{ t("dx.pay.billsLater", "The clinic bills the rest of the visit and any extra services. Each bill appears here.") }}</p>
    <p v-else-if="!cancelled && bills.length" class="dx-note">{{ t("dx.pay.billsNote", "Bills are issued by the clinic for the rest of the visit and any extra services.") }}</p>
  </section>
</template>

<script>
import LyOrderPay from "../order/LyOrderPay.vue";
import LyPayBand from "../pay/LyPayBand.vue";
import LyIcon from "../LyIcon.vue";
import { t } from "../../kalio/i18n/kalio-i18n";
import { dxAllReleased, dxDepositLines, dxLineAgreed, dxLineExpected, dxOrderAgreed, dxOrderAwaitsFee, dxPayWhere, dxVisitType } from "./dx-data";

export default {
  name: "DxOrderPayments",
  extends: LyOrderPay,
  components: { LyPayBand, LyIcon },
  emits: ["request:refresh"],
  computed: {
    /* cancelled, rejected by the clinic, or every reserved time released */
    cancelled() {
      return this.basket?.status === "Canceled" || !!this.basket?.reject || dxAllReleased(this.basket);
    },
    /* Selldone's payment of the booking went through (it stays on the order when the order is cancelled later) */
    paidRecord() {
      const p = this.basket?.payment;
      return !!p && (!p.status || p.status === "Succeeded");
    },
    /* the booking's own amount was paid: the order is paid, or it was cancelled after its payment. A request has
       no payment of its own (its fee is collected with bills). */
    firstPaid() {
      if (this.agreedOrder) return false;
      return this.basket?.status === "Payed" || (this.basket?.status === "Canceled" && this.paidRecord);
    },
    /* every visit of this order was booked with a deposit (the note the booking kept with each line) */
    isDeposit() {
      return !this.agreedOrder && dxDepositLines(this.basket?.items || [], true) === "all";
    },
    /* a visit of this order has its fee set by the clinic (nothing is charged at booking), and whether the clinic
       has still to set it */
    agreedOrder() {
      return dxOrderAgreed(this.basket);
    },
    /* what the bills have collected and what they still ask for (the order's currency only; see sums) */
    billsPaid() {
      return this.fix(this.bills.filter((x) => x.status === "PAYED").reduce((s, x) => s + (Number(x.price) || 0), 0));
    },
    /* waiting bills the patient still has to pay: not the ones the doctor already reported as paid in cash */
    billsPending() {
      return this.fix(this.bills.filter((x) => x.status === "PENDING" && !this.inReview(x)).reduce((s, x) => s + (Number(x.price) || 0), 0));
    },
    /* cash the doctor reported, waiting for the marketplace's confirmation */
    billsReview() {
      return this.fix(this.bills.filter((x) => this.inReview(x)).reduce((s, x) => s + (Number(x.price) || 0), 0));
    },
    /* a request's fee still to collect */
    feeDue() {
      return this.agreedOrder && !this.awaitsFee ? Math.max(this.fix(Number(this.total) - this.billsPaid - this.billsReview), 0) : 0;
    },
    awaitsFee() {
      return dxOrderAwaitsFee(this.basket);
    },
    /* the fee is paid to the clinic: the shop has no online way to take it */
    clinicPay() {
      return this.agreedOrder && !this.cancelled && this.onlineWays(this.basket?.currency).length === 0;
    },
    /* "Pay at the clinic" (a video visit: "Pay the clinic directly"), or "To pay" when a bill can be paid online */
    dueWord() {
      if (!this.clinicPay) return t("ly.od.toPay", "To pay");
      const visit = (this.basket?.items || []).find((it) => dxLineAgreed(it)) || (this.basket?.items || [])[0];
      return dxPayWhere(dxVisitType(visit, this.$shop?.name));
    },
    /* the fee the visits were booked at (what each line kept), while the clinic has not put it on the order */
    expected() {
      let sum = 0;
      for (const it of this.basket?.items || []) {
        if (!dxLineAgreed(it)) continue;
        const n = dxLineExpected(it);
        const c = it.preferences?.dx_deposit?.currency;
        if (n == null || (c && this.basket?.currency && c !== this.basket.currency)) return null;
        sum += n;
      }
      return sum > 0 ? this.fix(sum) : null;
    },
    firstLabel() {
      return this.isDeposit ? t("dx.dep.label", "Booking deposit") : this.agreedOrder ? t("dx.req.payLabel", "Visit fee") : t("dx.pay.atBooking", "Payment at booking");
    },
    /* the clinic's bills, oldest first */
    bills() {
      const list = Array.isArray(this.basket?.bills) ? this.basket.bills : [];
      return [...list].sort((a, b) => Number(a.id) - Number(b.id));
    },
    /* the shop's online ways to pay a bill in this currency (a cash gateway is not one) */
    onlineWays() {
      const ways = Array.isArray(this.$shop?.gateways) ? this.$shop.gateways : [];
      return (currency) => ways.filter((g) => g && g.enable !== false && !g.cod && g.type !== "cod" && (!currency || g.currency === currency));
    },
    /* What was charged at booking: Selldone's payment when there is one (with the order's gift cards), else the
       order's own total. */
    firstAmount() {
      const b = this.basket || {};
      const p = b.payment;
      if (this.firstPaid && p && Number.isFinite(Number(p.amount)) && (!p.currency || p.currency === b.currency))
        return this.fix(Number(p.amount) + (b.gift_cards || []).reduce((s, c) => s + (Number(c.amount) || 0), 0));
      return this.total;
    },
    first() {
      const paid = this.firstPaid;
      const state = paid ? "ok" : this.pay.tone === "off" || this.cancelled ? "off" : this.pay.tone === "busy" ? "busy" : "wait";
      /* cancelled after its payment: the base's card only knows "cancelled"; the payment itself is still a fact */
      if (paid && this.basket?.status === "Canceled") {
        const p = this.basket.payment;
        const at = p.payment_at || p.created_at;
        return {
          state,
          icon: "check",
          label: this.firstLabel,
          how: [p.gateway?.name ? t("order.pay.paidWith", "Paid with {gateway}", { gateway: p.gateway.name }) : t("order.pay.paidWithCard", "Paid with card"), at ? this.when(at) : ""].filter(Boolean).join(" · "),
          word: t("ly.od.paid", "Paid"),
          amount: this.firstAmount,
          currency: this.basket?.currency,
        };
      }
      /* booked without a payment, and the clinic has not put the fee on the order yet: the fee the visit was booked at */
      if (this.awaitsFee && !this.cancelled)
        return {
          state: "wait",
          icon: "doc",
          label: this.firstLabel,
          how: t("dx.pc.payHow", "Nothing was charged at booking. You pay the clinic at your visit."),
          word: this.dueWord,
          amount: this.expected,
          currency: this.basket?.currency,
        };
      /* a request the clinic has priced: the fee, and how much of it the bills have collected */
      if (this.agreedOrder) {
        const due = this.feeDue;
        const part = due > 0 && this.billsPaid > 0;
        /* the whole fee is covered, part of it by cash the marketplace has still to confirm */
        const review = !this.cancelled && due <= 0 && this.billsReview > 0;
        return {
          state: this.cancelled ? "off" : review ? "busy" : due > 0 ? "wait" : "ok",
          icon: this.cancelled ? "close" : review ? "cash" : due > 0 ? "doc" : "check",
          label: this.firstLabel,
          how: this.cancelled
            ? ""
            : review
              ? t("dx.pay.cashFee", "Paid in cash at the clinic. The payment is being confirmed.")
              : part
              ? t("dx.req.feePart", "{amount} still to pay", { amount: this.money(due) })
              : due > 0
                ? t("dx.pc.payHow", "Nothing was charged at booking. You pay the clinic at your visit.")
                : t("dx.req.feePaid", "Collected by the clinic’s bills below."),
          word: this.cancelled ? t("dx.pay.cancelled", "Cancelled") : review ? t("dx.pay.checking", "Being confirmed") : part ? t("dx.req.partPaid", "Partly paid") : due > 0 ? this.dueWord : t("ly.od.paid", "Paid"),
          amount: this.total,
          currency: this.basket?.currency,
        };
      }
      return {
        state,
        icon: this.lineIcon,
        label: this.firstLabel,
        /* a paid order without a payment record (nothing was left to charge) has no "how" */
        how: paid && !this.basket.payment ? "" : [this.pay.title, this.lineText].filter(Boolean).join(" · "),
        word: state === "off" && this.pay.tone !== "off" ? t("dx.pay.cancelled", "Cancelled") : this.bigWord,
        amount: this.firstAmount,
        currency: this.basket?.currency,
      };
    },
    billRows() {
      const firstPending = this.bills.find((b) => b.status === "PENDING" && !b.payment && !this.inReview(b));
      return this.bills.map((bill, i) => {
        const label = t("dx.pay.bill", "Clinic bill {n}", { n: i + 1 });
        const issued = bill.created_at ? t("dx.pay.issued", "Issued {date}", { date: this.day(bill.created_at) }) : "";
        if (bill.status === "PAYED") {
          const p = bill.payment;
          /* the clinic confirmed the bill as paid in cash (Selldone's cash gateway): not an online payment */
          const cash = bill.payment_type === "cash" || bill.payment_type === "cod" || !!p?.gateway?.cash || !!p?.gateway?.cod;
          const way = cash
            ? t("dx.pay.paidCash", "Paid in cash at the clinic")
            : p
            ? p.gateway?.name
              ? t("dx.pay.paidWith", "Paid online with {gateway}", { gateway: p.gateway.name })
              : t("dx.pay.paidOnline", "Paid online")
            : bill.gift_cards?.length
              ? t("dx.pay.paidGift", "Paid with a gift card")
              : t("dx.pay.paidClinic", "Paid at the clinic");
          const at = p?.payment_at ? this.day(p.payment_at) : "";
          return { bill, label, state: "ok", icon: p && !cash ? "check" : "cash", word: t("ly.od.paid", "Paid"), how: [way, at].filter(Boolean).join(" · "), action: "" };
        }
        if (bill.status === "CANCELED") return { bill, label, state: "off", icon: "close", word: t("dx.pay.cancelled", "Cancelled"), how: issued, action: "" };
        /* the doctor reported this bill as paid in cash; the marketplace has still to confirm it: nothing to pay */
        if (this.inReview(bill)) return { bill, label, state: "busy", icon: "cash", word: t("dx.pay.checking", "Being confirmed"), how: t("dx.pay.cashReview", "Paid in cash at the clinic. The clinic recorded it and it is being confirmed."), action: "" };
        /* a payment already attached to a waiting bill is being confirmed: nothing to press */
        if (bill.payment) return { bill, label, state: "busy", icon: "clock", word: t("dx.pay.checking", "Being confirmed"), how: issued, action: "" };
        const online = this.onlineWays(bill.currency).length > 0;
        return {
          bill,
          label,
          state: "wait",
          icon: "doc",
          word: t("ly.od.toPay", "To pay"),
          how: issued,
          action: this.cancelled ? "" : !online ? "clinic" : bill === firstPending ? "pay" : "later",
        };
      });
    },
    /* Paid so far and what still waits, when every amount is in the order's currency (never a mixed sum). */
    sums() {
      const b = this.basket || {};
      if (this.bills.some((x) => x.currency && x.currency !== b.currency)) return null;
      /* a request: the bills are the only payments; what is still due is the rest of the fee, or the waiting
         bills when they ask for more (extra services) */
      if (this.agreedOrder) return { paid: this.billsPaid, review: this.cancelled ? 0 : this.billsReview, due: this.cancelled ? 0 : this.awaitsFee ? Math.max(this.fix((this.expected || 0) - this.billsReview), this.billsPending, 0) : Math.max(this.feeDue, this.billsPending) };
      const live = this.bills.filter((x) => x.status !== "CANCELED");
      const paidFirst = this.firstPaid ? this.firstAmount : 0;
      const dueFirst = !this.firstPaid && this.first.state !== "off" ? this.firstAmount : 0;
      const paid = paidFirst + live.filter((x) => x.status === "PAYED").reduce((s, x) => s + (Number(x.price) || 0), 0);
      const due = dueFirst + live.filter((x) => x.status === "PENDING" && !this.inReview(x)).reduce((s, x) => s + (Number(x.price) || 0), 0);
      return { paid: this.fix(paid), review: this.cancelled ? 0 : this.billsReview, due: this.cancelled ? 0 : this.fix(due) };
    },
  },
  methods: {
    t,
    /* a waiting bill whose cash the doctor reported (Selldone marks it until the marketplace confirms or declines) */
    inReview(bill) {
      return bill?.status === "PENDING" && (bill.cash_review_pending === true || bill.cash_receipt_status === "pending");
    },
    day(at) {
      const d = new Date(at);
      return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString(this.$i18n?.locale || "en", { month: "short", day: "numeric", year: "numeric" });
    },
    /* Selldone's own bill payment: its dialog lists the shop's ways to pay and sends the payment; the order is
       read again when it ends. `code` is the order's guest code (a guest pays a bill with it). */
    payBill(bill) {
      this.ShowPaymentDialogBill(this.basket.code, this.basket, bill, () => this.$emit("request:refresh"));
    },
  },
};
</script>
