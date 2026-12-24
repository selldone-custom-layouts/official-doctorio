<!--
  Doctorio – one booking as a card of the specialist panel (Today's hours, the bookings list).

  Who (the buyer's name when the patient was signed in; a guest booking has none in the Vendor API, so it reads
  "Guest patient"), what the patient wrote, where it stands, the visit type, the money state, and the one step the
  doctor takes next (Selldone's delivery state: Confirm → Start visit → Complete visit). Declining lives on the
  booking's own page.
-->
<template>
  <article :class="['dxp-v', '-' + booking.kind]">
    <router-link :to="'/panel/bookings/' + booking.id" class="dxp-v-main">
      <b
        ><span v-if="showWhen" class="dxp-v-when">{{ when }}</span
        ><span data-shop-text>{{ name }}</span></b
      >
      <p v-if="note" data-shop-text>{{ note }}</p>
      <span class="dxp-tags">
        <span :class="['dxp-tag', '-' + booking.kind]">{{ word }}</span>
        <span v-if="type" class="dxp-tag" data-shop-text>{{ type }}</span>
        <span v-if="money.word" :class="['dxp-tag', '-m' + money.tone]">{{ money.word }}<template v-if="money.amount"> · {{ money.amount }}</template></span>
      </span>
    </router-link>
    <div v-if="step" class="dxp-v-acts">
      <button :class="['dxp-btn', '-sm', { '-line': booking.kind === 'confirmed' }]" :disabled="busy" type="button" @click="go">{{ step.label }}</button>
    </div>
    <p v-if="error" class="dxp-v-err" role="alert">{{ error }}</p>
  </article>
</template>

<script>
import { t } from "../../../kalio/i18n/kalio-i18n";
import { setStep } from "./dx-panel-api";
import { kindWord, moneyOf, nextStep, patientName, patientNote, visitType, whenOf } from "./dx-panel-data";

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
    step() {
      return nextStep(this.booking);
    },
    when() {
      return whenOf(this.booking);
    },
  },
  methods: {
    async go() {
      if (!this.step || this.busy) return;
      this.busy = true;
      this.error = "";
      try {
        const lines = (this.booking.raw.items || []).map((it) => Number(it.id)).filter(Boolean);
        await setStep(this.vendorId, this.booking.id, this.step.to, lines);
        this.$emit("changed");
      } catch (e) {
        this.error = (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.stepErr", "Selldone did not take this step. Try again.");
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
