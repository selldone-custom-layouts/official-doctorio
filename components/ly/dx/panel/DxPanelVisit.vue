<!--
  Doctorio – one booking as a card of the specialist panel (Today's hours, the bookings list).

  Who (the buyer's name when the patient was signed in, the guest's when Selldone shares it, else "Guest patient"),
  what the patient wrote, where it stands, the visit type, the money state, and what the doctor does now, in one
  press each: Confirm a new booking; once the visit's day has come, "Visit done" or "Did not come" (Selldone's
  ToCustomer and CustomerNoShow, one call on a confirmed booking). Both can be taken back for five minutes: the
  line of feedback carries the Undo, and so does the card while Selldone still allows it.
  Saying "I cannot take it" before the visit lives on the booking's own page.
-->
<template>
  <article :class="['dxp-v', '-' + booking.kind, { '-two': acts.done && acts.noShow }]">
    <router-link :to="'/panel/bookings/' + booking.id" class="dxp-v-main">
      <b
        ><span v-if="showWhen" class="dxp-v-when">{{ when }}<template v-if="booking.label"> · {{ booking.label }}</template></span
        ><span data-shop-text>{{ name }}</span></b
      >
      <p v-if="note" data-shop-text>{{ note }}</p>
      <span class="dxp-tags">
        <span :class="['dxp-tag', '-' + booking.kind]">{{ word }}</span>
        <span v-if="type" class="dxp-tag" data-shop-text>{{ type }}</span>
        <span v-if="money.word" :class="['dxp-tag', '-m' + money.tone]">{{ money.word }}<template v-if="money.amount"> · {{ money.amount }}</template></span>
      </span>
    </router-link>
    <div v-if="acts.confirm || acts.done || acts.undo" class="dxp-v-acts">
      <button v-if="acts.undo" :disabled="busy" class="dxp-btn -sm -line" type="button" @click="undo">{{ t("dx.vp.undo", "Undo") }}</button>
      <button v-else-if="acts.confirm" :disabled="busy" class="dxp-btn -sm" type="button" @click="confirm">{{ t("dx.vp.do.confirm", "Confirm") }}</button>
      <template v-else>
        <button :disabled="busy" class="dxp-btn -sm" type="button" @click="done">{{ t("dx.vp.do.done", "Visit done") }}</button>
        <button v-if="acts.noShow" :disabled="busy" class="dxp-btn -sm -line" type="button" @click="noShow">{{ t("dx.vp.do.noShow", "Did not come") }}</button>
      </template>
    </div>
    <p v-if="error" class="dxp-v-err" role="alert">{{ error }}</p>
  </article>
</template>

<script>
import { t } from "../../../kalio/i18n/kalio-i18n";
import { closeVisit, setStep, undoOutcome } from "./dx-panel-api";
import { actionsOf, kindWord, moneyOf, patientName, patientNote, refusalWord, visitType, whenOf } from "./dx-panel-data";
import { say } from "./dx-panel-toast";

export default {
  name: "DxPanelVisit",
  props: {
    booking: { type: Object, required: true },
    vendorId: { type: [Number, String], required: true },
    showWhen: { type: Boolean, default: false },
  },
  emits: ["changed"],
  data() {
    return { busy: false, error: "" };
  },
  computed: {
    name() {
      return patientName(this.booking);
    },
    note() {
      return patientNote(this.booking);
    },
    word() {
      return kindWord(this.booking);
    },
    type() {
      return visitType(this.booking);
    },
    money() {
      return moneyOf(this.booking);
    },
    acts() {
      return actionsOf(this.booking);
    },
    when() {
      return whenOf(this.booking);
    },
    lines() {
      return (this.booking.raw.items || []).map((it) => Number(it.id)).filter(Boolean);
    },
  },
  methods: {
    t,
    /* one step: the call, the line that says it was taken (with its Undo when the step gave one), the lists
       read again */
    async run(work, said) {
      if (this.busy) return;
      this.busy = true;
      this.error = "";
      try {
        const undo = await work();
        say(said, typeof undo === "function" ? undo : null);
      } catch (e) {
        this.error = refusalWord(e && e.reason) || (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.stepErr", "Selldone did not take this step. Try again.");
      } finally {
        this.busy = false;
        this.$emit("changed");
      }
    },
    confirm() {
      return this.run(() => setStep(this.vendorId, this.booking.id, "OrderConfirm", this.lines), t("dx.vp.said.confirmed", "Booking confirmed."));
    },
    /* "Visit done" or "Did not come": Selldone answers how it ended, and that answer is what an Undo names */
    close(how, said) {
      const v = this.vendorId;
      const id = this.booking.id;
      return this.run(async () => {
        const outcome = await closeVisit(v, id, how, this.booking.kind === "new", this.lines);
        return outcome && outcome.outcome_id ? () => undoOutcome(v, id, outcome.outcome_id) : null;
      }, said);
    },
    done() {
      return this.close("ToCustomer", t("dx.vp.said.done", "Visit marked as done."));
    },
    noShow() {
      return this.close("CustomerNoShow", t("dx.vp.said.noShow", "Marked: the patient did not come."));
    },
    undo() {
      const o = this.booking.outcome;
      if (!o) return;
      return this.run(() => undoOutcome(this.vendorId, this.booking.id, o.outcome_id).then(() => null), t("dx.vp.said.undone", "Taken back. The booking is open again."));
    },
  },
};
</script>
