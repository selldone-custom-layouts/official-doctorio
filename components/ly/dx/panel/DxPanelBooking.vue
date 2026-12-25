<!--
  Doctorio – one booking in the specialist panel.

  Read from the vendor order (orders.get: the label, the hour the patient picked, the answers with the form's own
  labels, the order's money state and the wallet rows it made) and its timeline. The doctor does what the Vendor
  API lets a vendor do, in plain steps: Confirm a new booking; once the visit's day has come, "Visit done" (the
  panel walks Selldone's delivery states for the doctor, since Selldone refuses to skip one) or "The patient did
  not come" (Selldone's reject, which can be undone); before the visit, "I cannot take it" with one of three
  reasons, one press each; and private notes. The fee, bills and cash payments
  are the marketplace's side of Selldone and are only shown here.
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
            ><template v-if="order.label"> · {{ t("dx.vp.bookingNo", "No. {label}", { label: String(order.label) }) }}</template>
          </p>
        </div>
        <span :class="['dxp-tag', '-lg', '-' + booking.kind]">{{ kindWord(booking) }}</span>
      </header>

      <!-- the four steps -->
      <ol v-if="booking.kind !== 'declined' && booking.kind !== 'canceled'" class="dxp-steps">
        <li v-for="(s, i) in steps" :key="s" :class="{ on: i <= at, now: i === at }">
          <i></i><span>{{ s }}</span>
        </li>
      </ol>
      <p v-else class="dxp-alert -soft">
        <template v-if="booking.kind === 'declined' && booking.rejected === noShowCode">{{ t("dx.vp.noShowLine", "You marked this visit: the patient did not come. Doctorio closes it with the patient.") }}</template>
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
            <dl v-if="buyerRows.length" class="dxp-dl">
              <template v-for="a in buyerRows" :key="a.k">
                <dt>{{ a.k }}</dt>
                <dd data-shop-text>{{ a.v }}</dd>
              </template>
            </dl>
            <p v-else class="dxp-muted">{{ t("dx.vp.guestLine", "Booked without an account. Selldone gives a vendor no name or contact for a guest: Doctorio has them and reaches the patient for you.") }}</p>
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

            <template v-else-if="booking.kind === 'done'">
              <p class="dxp-done"><ly-icon name="check" />{{ t("dx.vp.hint.done", "This visit is done. Nothing is left to do.") }}</p>
            </template>

            <template v-else>
              <p class="dxp-muted">{{ stepHint }}</p>
              <button v-if="acts.confirm" :disabled="busy" class="dxp-btn -big -full" type="button" @click="confirm">{{ t("dx.vp.do.confirm", "Confirm") }}</button>
              <button v-if="acts.done" :disabled="busy" class="dxp-btn -big -full" type="button" @click="done">{{ t("dx.vp.do.done", "Visit done") }}</button>
              <button v-if="acts.noShow" :disabled="busy" class="dxp-btn -line -full" type="button" @click="decline(noShowCode)">{{ t("dx.vp.do.noShowLong", "The patient did not come") }}</button>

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
            <p class="dxp-muted -small">{{ t("dx.vp.payNote", "The fee, bills and cash payments are recorded by Doctorio on the order. This panel shows what the order holds.") }}</p>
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
import { addNote, finishVisit, getBooking, listTimeline, setReject, setStep } from "./dx-panel-api";
import { DECLINE_REASONS, NO_SHOW, actionsOf, answersOf, kindWord, moneyOf, patientName, rejectWord, stamp, statesToDone, toBooking, visitType, whenOf } from "./dx-panel-data";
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
    buyerRows() {
      const b = this.order?.buyer;
      if (!b || typeof b !== "object") return [];
      const rows = [];
      if (b.name) rows.push({ k: t("dx.vp.name", "Name"), v: String(b.name) });
      if (b.email) rows.push({ k: t("dx.vp.email", "Email"), v: String(b.email) });
      if (b.phone) rows.push({ k: t("dx.vp.phone", "Phone"), v: String(b.phone) });
      return rows;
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
      if (a.confirm) return t("dx.vp.hint.new2", "Confirm that you take this visit at this hour.");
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
          return t("dx.vp.ev.done2", "Visit done");
        case "reject":
          return t("dx.vp.ev.reject2", "Marked as not taking place");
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
      if (timeline.status === "fulfilled") this.timeline = timeline.value;
      this.loading = false;
      this.timelineLoading = false;
    },
    async after() {
      this.$emit("changed");
      await this.load();
    },
    problem(e) {
      return (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.stepErr", "Selldone did not take this step. Try again.");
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
    done() {
      return this.run(() => finishVisit(this.vendorId, this.bookingId, statesToDone(this.booking), this.lines), t("dx.vp.said.done", "Visit marked as done."));
    },
    /* a reason sets Selldone's reject (a no-show is one of its reasons); null takes it back */
    decline(reason) {
      const said = !reason ? t("dx.vp.said.undone", "Taken back. The booking is open again.") : reason === NO_SHOW ? t("dx.vp.said.noShow", "Marked: the patient did not come.") : t("dx.vp.said.declined", "Done. Doctorio cancels this booking with the patient.");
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
