<!--
  Doctorio – one booking in the specialist panel.

  Read from the vendor order (orders.get: the number the patient was given, the time the patient picked, the
  answers with the form's own labels, who booked, the order's money state and the wallet rows it made) and its
  timeline. The doctor does what the Vendor API lets a vendor do, in plain steps: Confirm a new booking; once the
  visit's day has come, "Visit done" or "The patient did not come" (one call each on a confirmed booking, and
  five minutes to take either back); before the visit, "I cannot take it" with one of three reasons, one press
  each; private notes; a line the patient reads on their booking page (service/messages); and the visit's money as
  far as the marketplace lets a vendor keep it (service_billing: set the fee, put a bill on the patient's page,
  report cash received, which the marketplace then confirms). What service_billing does not allow is only shown.
-->
<template>
  <div class="dxp-page-in">
    <router-link class="dxp-crumb" to="/panel/bookings"><ly-icon name="back" />{{ t("dx.vp.n.bookings", "Bookings") }}</router-link>

    <p v-if="!booking && loading" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
    <div v-else-if="!booking" class="dxp-card">
      <p class="dxp-empty">{{ t("dx.vp.noBooking", "This booking is not on this profile.") }}</p>
    </div>

    <template v-else>
      <header class="dxp-top">
        <div>
          <h1 data-shop-text>{{ patientName(booking) }}</h1>
          <p>
            {{ whenOf(booking) }}<template v-if="type"> · <span data-shop-text>{{ type }}</span></template
            ><template v-if="number"> · {{ t("dx.vp.bookingNo", "No. {label}", { label: number }) }}</template>
          </p>
        </div>
        <span :class="['dxp-tag', '-lg', '-' + booking.kind]">{{ kindWord(booking) }}</span>
      </header>

      <!-- the four steps -->
      <ol v-if="booking.kind !== 'declined' && booking.kind !== 'canceled' && booking.kind !== 'noShow'" class="dxp-steps">
        <li v-for="(s, i) in steps" :key="s" :class="{ on: i <= at, now: i === at }">
          <i></i><span>{{ s }}</span>
        </li>
      </ol>
      <p v-else class="dxp-alert -soft">
        <template v-if="booking.kind === 'noShow'"
          >{{ t("dx.vp.noShowLine2", "You marked this visit: the patient did not come.") }}<template v-if="depositLine"> {{ depositLine }}</template></template
        >
        <template v-else-if="booking.kind === 'declined' && booking.rejected === noShowCode">{{ t("dx.vp.noShowLine", "You marked this visit: the patient did not come. Doctorio closes it with the patient.") }}</template>
        <template v-else-if="booking.kind === 'declined'">{{ t("dx.vp.declinedLine2", "You said you cannot take this booking: {reason}. Doctorio cancels it with the patient.", { reason: rejectWord(booking.rejected) }) }}</template>
        <template v-else>{{ t("dx.vp.canceledLine", "This booking was canceled.") }}</template>
      </p>

      <div class="dxp-cols -detail">
        <div class="dxp-stack">
          <section class="dxp-card">
            <h2>{{ t("dx.vp.told", "What the patient told you") }}</h2>
            <dl v-if="answers.length" class="dxp-dl">
              <template v-for="a in answers" :key="a.k">
                <dt data-shop-text>{{ a.k }}</dt>
                <dd data-shop-text>{{ a.v }}</dd>
              </template>
            </dl>
            <p v-else class="dxp-muted">{{ t("dx.vp.toldNone", "The patient left the booking form empty.") }}</p>
          </section>

          <section class="dxp-card">
            <h2>{{ t("dx.vp.patient", "Patient") }}</h2>
            <dl v-if="contactRows.length" class="dxp-dl">
              <template v-for="a in contactRows" :key="a.k">
                <dt>{{ a.k }}</dt>
                <dd data-shop-text><a v-if="a.href" :href="a.href" class="dxp-a">{{ a.v }}</a><template v-else>{{ a.v }}</template></dd>
              </template>
            </dl>
            <p v-if="contact.guest && hasContact" class="dxp-muted -small">{{ t("dx.vp.guestHas", "Booked without an account. These are the details the patient gave at checkout.") }}</p>
            <p v-else-if="contact.guest" class="dxp-muted">{{ t("dx.vp.guestNone", "Booked without an account. A guest's phone and email show here while the booking is open; this one carries none.") }}</p>
          </section>

          <section v-if="canMessage || messages.length" class="dxp-card">
            <h2>{{ t("dx.vp.msg.title", "Message to the patient") }}</h2>
            <ul v-if="messages.length" class="dxp-events">
              <li v-for="m in messages" :key="m.request_id || m.sent_at" class="-note">
                <b data-shop-text>{{ m.text }}</b><small>{{ t("dx.vp.msg.sent", "Sent {when}", { when: stamp(m.sent_at) }) }}</small>
              </li>
            </ul>
            <form v-if="canMessage" class="dxp-note" @submit.prevent="sendMessage">
              <label :for="'dxp-msg-' + bookingId">{{ t("dx.vp.msg.label", "Write to the patient") }}</label>
              <textarea :id="'dxp-msg-' + bookingId" v-model="message" :placeholder="t('dx.vp.msg.ph', 'For example: please come ten minutes early')" class="dxp-in" maxlength="1000" rows="2"></textarea>
              <div class="dxp-note-foot">
                <small>{{ t("dx.vp.msg.hint", "The patient reads it on their booking page. No email or text message is sent.") }}</small>
                <button :disabled="messageBusy || !message.trim()" class="dxp-btn -sm" type="submit"><ly-icon name="send" />{{ t("dx.vp.msg.send", "Send to the patient") }}</button>
              </div>
              <p v-if="messageError" class="dxp-v-err" role="alert">{{ messageError }}</p>
            </form>
          </section>

          <section class="dxp-card">
            <h2>{{ t("dx.vp.history", "Notes and history") }}</h2>
            <ul v-if="events.length" class="dxp-events">
              <li v-for="e in events" :key="e.id" :class="'-' + e.type">
                <b v-if="e.type === 'note'" data-shop-text>{{ e.text }}</b><b v-else>{{ e.text }}</b>
                <small>{{ e.when }}<template v-if="e.by"> · <span data-shop-text>{{ e.by }}</span></template></small>
              </li>
            </ul>
            <p v-else-if="!timelineLoading" class="dxp-muted">{{ t("dx.vp.historyNone", "Nothing recorded yet.") }}</p>
            <form class="dxp-note" @submit.prevent="saveNote">
              <label :for="'dxp-note-' + bookingId">{{ t("dx.vp.noteLabel", "Add a private note") }}</label>
              <textarea :id="'dxp-note-' + bookingId" v-model="note" :placeholder="t('dx.vp.notePh', 'For example: bring last year\'s results')" class="dxp-in" maxlength="1000" rows="2"></textarea>
              <div class="dxp-note-foot">
                <small>{{ t("dx.vp.noteHint", "Seen by you, your team and Doctorio. Not by the patient.") }}</small>
                <button :disabled="noteBusy || !note.trim()" class="dxp-btn -sm -line" type="submit">{{ t("dx.vp.noteAdd", "Add note") }}</button>
              </div>
              <p v-if="noteError" class="dxp-v-err" role="alert">{{ noteError }}</p>
            </form>
          </section>
        </div>

        <div class="dxp-stack">
          <section v-if="booking.kind !== 'canceled'" class="dxp-card -act">
            <h2>{{ t("dx.vp.nextStep", "Next step") }}</h2>

            <!-- said "cannot take it" or "did not come": the one thing left is to take it back -->
            <template v-if="booking.kind === 'declined'">
              <p class="dxp-muted">{{ t("dx.vp.hint.declined", "Pressed by mistake? You can take it back.") }}</p>
              <button :disabled="busy" class="dxp-btn -line -full" type="button" @click="decline(null)">{{ t("dx.vp.undo", "Undo") }}</button>
            </template>

            <!-- closed as done or as a no-show: Selldone lets the doctor take it back for five minutes -->
            <template v-else-if="booking.kind === 'done' || booking.kind === 'noShow'">
              <p class="dxp-done">
                <ly-icon name="check" />{{ booking.kind === "done" ? t("dx.vp.hint.done", "This visit is done. Nothing is left to do.") : t("dx.vp.hint.noShow", "Marked: the patient did not come. Nothing is left to do.") }}
              </p>
              <template v-if="mayUndo">
                <p class="dxp-muted">{{ t("dx.vp.hint.undoUntil", "Pressed by mistake? You can take it back until {time}.", { time: undoTime }) }}</p>
                <button :disabled="busy" class="dxp-btn -line -full" type="button" @click="undo">{{ t("dx.vp.undo", "Undo") }}</button>
              </template>
            </template>

            <template v-else>
              <p class="dxp-muted">{{ stepHint }}</p>
              <button v-if="acts.confirm" :disabled="busy" class="dxp-btn -big -full" type="button" @click="confirm">{{ t("dx.vp.do.confirm", "Confirm") }}</button>
              <button v-if="acts.done" :disabled="busy" class="dxp-btn -big -full" type="button" @click="done">{{ t("dx.vp.do.done", "Visit done") }}</button>
              <button v-if="acts.noShow" :disabled="busy" class="dxp-btn -line -full" type="button" @click="noShow">{{ t("dx.vp.do.noShowLong", "The patient did not come") }}</button>

              <template v-if="acts.decline">
                <button v-if="!declining" class="dxp-link -quiet" type="button" @click="declining = true">{{ t("dx.vp.cannot", "I cannot take this visit") }}</button>
                <div v-else class="dxp-decline">
                  <p class="dxp-decline-q">{{ t("dx.vp.declineWhy2", "Why not? Pick one:") }}</p>
                  <button v-for="r in reasons" :key="r" :disabled="busy" class="dxp-btn -line -full" type="button" @click="decline(r)">{{ rejectWord(r) }}</button>
                  <button class="dxp-link" type="button" @click="declining = false">{{ t("dx.vp.keep2", "Keep the booking") }}</button>
                </div>
              </template>
            </template>
            <p v-if="error" class="dxp-v-err" role="alert">{{ error }}</p>
          </section>

          <section class="dxp-card">
            <h2>{{ t("dx.vp.payment", "Payment") }}</h2>
            <div class="dxp-pay">
              <span>{{ money.word }}</span><b v-if="money.amount" class="money">{{ money.amount }}</b>
            </div>

            <!-- the doctor's side of the money, as far as the marketplace allows it on this booking -->
            <template v-if="billing">
              <p v-if="billing.cash_status === 'pending'" class="dxp-alert -soft">{{ t("dx.vp.bill.cashPending", "You reported {amount} received in cash. Doctorio checks it, then the visit reads as paid.", { amount: billAmount }) }}</p>
              <p v-else-if="billing.cash_status === 'received'" class="dxp-done"><ly-icon name="check" />{{ t("dx.vp.bill.cashOk", "Paid in cash: {amount}. Doctorio confirmed it.", { amount: billAmount }) }}</p>
              <p v-else-if="billing.cash_status === 'declined'" class="dxp-alert -soft">{{ t("dx.vp.bill.cashNo", "Doctorio did not confirm the cash payment of {amount}. Write to Doctorio.", { amount: billAmount }) }}</p>
              <p v-else-if="billing.bill" class="dxp-muted">{{ t("dx.vp.bill.sent", "A bill of {amount} is on the patient's booking page.", { amount: billAmount }) }}</p>

              <form v-if="canBill" class="dxp-bill" @submit.prevent="settle(true)">
                <label v-if="!billing.bill" class="dxp-field">
                  <span>{{ t("dx.vp.bill.fee", "Fee for this visit ({currency})", { currency: billing.currency || order.currency || "USD" }) }}</span>
                  <input v-model.number="fee" class="dxp-in" inputmode="decimal" min="0" step="0.01" type="number" />
                </label>
                <button :disabled="billBusy || !(feeNow > 0)" class="dxp-btn -full" type="submit"><ly-icon name="cash" />{{ billBusy ? t("dx.vp.bill.busy", "Recording… a few seconds") : t("dx.vp.bill.cash", "The patient paid me {amount} in cash", { amount: feeWord }) }}</button>
                <button v-if="!billing.bill" :disabled="billBusy || !(feeNow > 0)" class="dxp-btn -line -full" type="button" @click="settle(false)">{{ t("dx.vp.bill.send", "Put the bill on the patient's page") }}</button>
                <p class="dxp-muted -small">{{ t("dx.vp.bill.hint", "Cash: Doctorio confirms what you report. A bill: the patient sees it on their booking page and can pay it there.") }}</p>
                <p v-if="billError" class="dxp-v-err" role="alert">{{ billError }}</p>
              </form>
            </template>
            <dl class="dxp-dl -tight">
              <template v-if="order.reserved_at">
                <dt>{{ t("dx.vp.bookedAt", "Booked") }}</dt>
                <dd>{{ stamp(order.reserved_at) }}</dd>
              </template>
              <template v-if="order.payment_at">
                <dt>{{ t("dx.vp.paidAt", "Paid") }}</dt>
                <dd>{{ stamp(order.payment_at) }}</dd>
              </template>
              <template v-if="order.delivery_at">
                <dt>{{ t("dx.vp.doneAt2", "Visit done") }}</dt>
                <dd>{{ stamp(order.delivery_at) }}</dd>
              </template>
              <template v-for="tx in wallet" :key="tx.id">
                <dt>{{ t("dx.vp.toWallet", "To your wallet") }}</dt>
                <dd class="money">{{ dxMoney(tx.amount, tx.currency) }}</dd>
              </template>
            </dl>
            <p v-if="!billing" class="dxp-muted -small">{{ t("dx.vp.payNote", "The fee, bills and cash payments are recorded by Doctorio on the order. This panel shows what the order holds.") }}</p>
          </section>
        </div>
      </div>
    </template>
  </div>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxMoney } from "../dx-data";
import { addNote, closeVisit, createVisitBill, getBooking, listTimeline, reportCash, sendPatientMessage, setReject, setStep, setVisitPrice, undoOutcome } from "./dx-panel-api";
import { DECLINE_REASONS, NO_SHOW, actionsOf, answersOf, canUndo, contactOf, kindWord, moneyOf, patientName, patientWhen, refusalWord, rejectWord, stamp, toBooking, visitType, whenOf } from "./dx-panel-data";
import { say } from "./dx-panel-toast";

export default {
  name: "DxPanelBooking",
  components: { LyIcon },
  props: {
    bookingId: { type: Number, required: true },
    bookings: { type: Array, default: () => [] },
    vendorId: { type: [Number, String], required: true },
  },
  emits: ["changed"],
  data() {
    return {
      full: null, // orders.get's basket
      loading: true,
      timeline: [],
      timelineLoading: true,
      busy: false,
      error: "",
      declining: false,
      note: "",
      noteBusy: false,
      noteError: "",
      message: "",
      messageBusy: false,
      messageError: "",
      fee: 0,
      feeSet: false,
      billBusy: false,
      billError: "",
      now: Date.now(),
      clock: 0,
    };
  },
  computed: {
    reasons() {
      return DECLINE_REASONS;
    },
    noShowCode() {
      return NO_SHOW;
    },
    /* the full order once it is here; the list's row meanwhile (it already has the hour, the answers, the state) */
    order() {
      return this.full || this.bookings.find((b) => b.id === this.bookingId)?.raw || null;
    },
    booking() {
      return this.order ? toBooking(this.order) : null;
    },
    product() {
      return this.booking?.line?.product || null;
    },
    type() {
      return this.booking ? visitType(this.booking) : "";
    },
    answers() {
      return this.booking ? answersOf(this.booking, this.product) : [];
    },
    /* the number the patient was given (SS-61); the doctor's own number of the order when Selldone sent none */
    number() {
      return this.booking?.label || (this.order?.label ? String(this.order.label) : "");
    },
    contact() {
      return contactOf(this.order);
    },
    hasContact() {
      return !!(this.contact.name || this.contact.phone || this.contact.email);
    },
    contactRows() {
      const c = this.contact;
      const rows = [];
      if (c.name) rows.push({ k: t("dx.vp.name", "Name"), v: c.name });
      if (c.phone) rows.push({ k: t("dx.vp.phone", "Phone"), v: c.phone, href: "tel:" + c.phone.replace(/[^\d+]/g, "") });
      if (c.email) rows.push({ k: t("dx.vp.email", "Email"), v: c.email, href: "mailto:" + c.email });
      if (this.booking?.label) rows.push({ k: t("dx.vp.bookingNumber", "Booking number"), v: this.booking.label });
      /* the patient booked from another time zone: the visit on their own clock */
      const theirs = this.booking ? patientWhen(this.booking) : "";
      if (theirs) rows.push({ k: t("dx.vp.patientTime", "Patient’s own time"), v: theirs });
      return rows;
    },
    /* what the doctor wrote to the patient (Selldone keeps up to 30 lines per booking) */
    messages() {
      return Array.isArray(this.full?.customer_messages) ? this.full.customer_messages : [];
    },
    canMessage() {
      return Array.isArray(this.full?.customer_messages) && this.booking.kind !== "canceled" && this.messages.length < 30;
    },
    /* Selldone's word on what this vendor may do with the booking's money (absent: the marketplace keeps it) */
    billing() {
      const b = this.full?.service_billing;
      return b && typeof b === "object" ? b : null;
    },
    canBill() {
      const b = this.billing;
      return !!b && !b.cash_status && (b.can_price || b.can_bill || b.can_cash) && this.booking.kind !== "canceled";
    },
    feeNow() {
      return this.billing?.bill ? Number(this.billing.bill.price) : Number(this.fee);
    },
    feeWord() {
      return this.feeNow > 0 ? dxMoney(this.feeNow, this.billing?.currency || this.order?.currency) : "";
    },
    billAmount() {
      const b = this.billing;
      return dxMoney(b?.bill ? b.bill.price : b?.price, b?.bill?.currency || b?.currency || this.order?.currency);
    },
    mayUndo() {
      return !!this.booking && canUndo(this.booking, this.now);
    },
    undoTime() {
      const d = new Date(String(this.booking?.outcome?.undo_until || ""));
      return isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" }).format(d);
    },
    /* what Selldone recorded about a deposit on a no-show (it moves no money by itself); said only when the
       patient paid something */
    depositLine() {
      if (this.order?.status !== "Payed") return "";
      const policy = this.booking?.outcome?.deposit_policy;
      if (policy === "keep") return t("dx.vp.depositKeep", "By Doctorio's rule the deposit is kept; Doctorio settles it.");
      if (policy === "refund_review") return t("dx.vp.depositReview", "Doctorio reviews whether the deposit goes back to the patient.");
      return "";
    },
    steps() {
      return [t("dx.vp.sp.booked", "Booked"), t("dx.vp.st.confirmed", "Confirmed"), t("dx.vp.sp.done", "Visit done")];
    },
    at() {
      return { new: 0, confirmed: 1, progress: 1, done: 2 }[this.booking.kind] ?? 0;
    },
    acts() {
      return actionsOf(this.booking);
    },
    stepHint() {
      const a = this.acts;
      if (a.confirm) return t("dx.vp.hint.new3", "Confirm that you take this visit at this time.");
      if (a.done && a.noShow) return t("dx.vp.hint.after", "After the visit, say how it went.");
      if (a.done) return t("dx.vp.hint.day", "When the visit is over, mark it as done.");
      return t("dx.vp.hint.wait", "Nothing to do until the visit. Come back here on the day.");
    },
    lines() {
      return (this.order.items || []).map((it) => Number(it.id)).filter(Boolean);
    },
    money() {
      return moneyOf(this.booking);
    },
    wallet() {
      return Array.isArray(this.full?.transactions) ? this.full.transactions : [];
    },
    events() {
      return this.timeline
        .map((e) => ({ id: e.id, type: String(e.type || ""), text: this.eventText(e), when: stamp(e.created_at), by: e.by?.name || "" }))
        .filter((e) => e.text);
    },
  },
  created() {
    this.load();
    /* the five minutes of an Undo run out while the page is open */
    this.clock = window.setInterval(() => (this.now = Date.now()), 15000);
  },
  beforeUnmount() {
    window.clearInterval(this.clock);
  },
  methods: {
    t,
    dxMoney,
    stamp,
    whenOf,
    kindWord,
    patientName,
    rejectWord,
    eventText(e) {
      const d = e.data && !Array.isArray(e.data) ? e.data : {};
      switch (e.type) {
        case "note":
          return String(d.message || "");
        case "payment":
          return d.payment ? t("dx.vp.ev.payment", "{amount} went to your wallet", { amount: dxMoney(d.payment.amount, d.payment.currency) }) : t("dx.vp.ev.paid", "Payment recorded");
        case "confirm":
          return t("dx.vp.ev.confirm", "Booking confirmed");
        case "prepare":
          return t("dx.vp.ev.prepare", "Visit started");
        case "send":
        case "deliver":
        case "delivery":
        case "delivered":
          return t("dx.vp.ev.done2", "Visit done");
        case "service-outcome":
          return d.state === "CustomerNoShow" ? t("dx.vp.ev.noShow", "Marked: the patient did not come") : t("dx.vp.ev.done2", "Visit done");
        case "reject":
        case "reject-order":
          return t("dx.vp.ev.reject2", "Marked as not taking place");
        case "reject-order-clear":
          return t("dx.vp.ev.rejectClear", "Taken back: the booking is open again");
        default:
          return String(e.type || "")
            .replace(/[-_]/g, " ")
            .replace(/^./, (c) => c.toUpperCase());
      }
    },
    async load() {
      this.loading = true;
      this.timelineLoading = true;
      const [full, timeline] = await Promise.allSettled([getBooking(this.vendorId, this.bookingId), listTimeline(this.vendorId, this.bookingId)]);
      if (full.status === "fulfilled" && full.value) this.full = full.value;
      this.now = Date.now();
      /* the fee field starts at what the order holds: its price, else the fee the visit was booked at */
      if (!this.feeSet && this.full) {
        const line = toBooking(this.full).line;
        this.fee = Number(this.full.service_billing?.price) || Number(line?.preferences?.dx_deposit?.fee) || Number(line?.vendor_price) || Number(this.full.price) || 0;
        this.feeSet = true;
      }
      if (timeline.status === "fulfilled") this.timeline = timeline.value;
      this.loading = false;
      this.timelineLoading = false;
    },
    async after() {
      this.$emit("changed");
      await this.load();
    },
    problem(e) {
      return refusalWord(e && e.reason) || (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.stepErr", "Selldone did not take this step. Try again.");
    },
    /* one step: the call, the line that says it was taken, the booking read again */
    async run(work, said) {
      if (this.busy) return;
      this.busy = true;
      this.error = "";
      try {
        await work();
        say(said);
      } catch (e) {
        this.error = this.problem(e);
      } finally {
        this.declining = false;
        await this.after();
        this.busy = false;
      }
    },
    confirm() {
      return this.run(() => setStep(this.vendorId, this.bookingId, "OrderConfirm", this.lines), t("dx.vp.said.confirmed", "Booking confirmed."));
    },
    /* "Visit done" or "Did not come": one call on a confirmed booking (a new one is confirmed first) */
    done() {
      return this.run(() => closeVisit(this.vendorId, this.bookingId, "ToCustomer", this.booking.kind === "new", this.lines), t("dx.vp.said.done", "Visit marked as done."));
    },
    noShow() {
      return this.run(() => closeVisit(this.vendorId, this.bookingId, "CustomerNoShow", this.booking.kind === "new", this.lines), t("dx.vp.said.noShow", "Marked: the patient did not come."));
    },
    undo() {
      const o = this.booking.outcome;
      if (!o) return;
      return this.run(() => undoOutcome(this.vendorId, this.bookingId, o.outcome_id), t("dx.vp.said.undone", "Taken back. The booking is open again."));
    },
    /* the visit's money in one press: the fee when it changed, the bill, and (with cash) the report that the
       patient paid at the clinic. Selldone takes them one by one; a step that fails says so and the page reads
       the booking again, so the next press goes on from where it stopped. */
    async settle(withCash) {
      const b = this.billing;
      if (!b || this.billBusy || !(this.feeNow > 0)) return;
      const currency = b.currency || this.order.currency || "USD";
      const price = this.feeNow;
      this.billBusy = true;
      this.billError = "";
      try {
        let bill = b.bill;
        if (!bill) {
          if (b.can_price && price !== Number(b.price)) await setVisitPrice(this.vendorId, this.bookingId, this.booking.line.id, price, currency);
          bill = await createVisitBill(this.vendorId, this.bookingId, price, currency);
        }
        if (withCash && bill) await reportCash(this.vendorId, this.bookingId, bill.id, Number(bill.price), bill.currency || currency);
        say(withCash ? t("dx.vp.said.cash", "Reported: {amount} received in cash.", { amount: dxMoney(price, currency) }) : t("dx.vp.said.bill", "The bill is on the patient's booking page."));
      } catch (e) {
        this.billError = this.problem(e);
      } finally {
        await this.after();
        this.billBusy = false;
      }
    },
    async sendMessage() {
      const text = this.message.trim();
      if (!text || this.messageBusy) return;
      this.messageBusy = true;
      this.messageError = "";
      try {
        const row = await sendPatientMessage(this.vendorId, this.bookingId, text);
        if (row && this.full) this.full = { ...this.full, customer_messages: [...this.messages, row] };
        this.message = "";
        say(t("dx.vp.said.msg", "Sent. The patient sees it on their booking page."));
      } catch (e) {
        this.messageError = (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.msg.err", "The message was not sent. Try again.");
      } finally {
        this.messageBusy = false;
      }
    },
    /* a reason sets Selldone's reject ("I cannot take it"); null takes it back */
    decline(reason) {
      const said = !reason ? t("dx.vp.said.undone", "Taken back. The booking is open again.") : t("dx.vp.said.declined", "Done. Doctorio cancels this booking with the patient.");
      return this.run(() => setReject(this.vendorId, this.bookingId, reason), said);
    },
    async saveNote() {
      const message = this.note.trim();
      if (!message || this.noteBusy) return;
      this.noteBusy = true;
      this.noteError = "";
      try {
        const row = await addNote(this.vendorId, this.bookingId, message);
        if (row) this.timeline = [row, ...this.timeline];
        this.note = "";
      } catch (e) {
        this.noteError = t("dx.vp.noteErr", "The note was not saved. Try again.");
      } finally {
        this.noteBusy = false;
      }
    },
  },
};
</script>
