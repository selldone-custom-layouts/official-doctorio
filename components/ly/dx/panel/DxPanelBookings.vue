<!--
  Doctorio – the specialist panel's bookings: every SERVICE order of the vendor (paid, pay at the clinic and
  canceled), grouped the way a doctor asks: what waits for me (to confirm, or to mark after the visit), who is
  coming, what is done, what did not take place. The first figures of Today open this page on a group (?show=).
  A patient who calls quotes the number they were given (SS-61): the search finds a booking by that number
  (customer_label), by the patient's name, phone or email, in every group at once.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.n.bookings", "Bookings") }}</h1>
        <p>{{ t("dx.vp.bookingsSub", { one: "1 booking in all", other: "{n} bookings in all" }, { n: bookings.length }) }}</p>
      </div>
    </header>

    <label class="dxp-find">
      <ly-icon name="search" />
      <input v-model.trim="find" :aria-label="t('dx.vp.find', 'Find a booking')" :placeholder="t('dx.vp.findPh', 'Find a patient: booking number, name or phone')" class="dxp-in" type="search" />
    </label>

    <div v-if="!find" :aria-label="t('dx.vp.filter', 'Show')" class="dxp-seg" role="tablist">
      <button v-for="f in filters" :key="f.key" :aria-selected="String(filter === f.key)" :class="{ on: filter === f.key }" role="tab" type="button" @click="chosen = f.key">{{ f.label }}<em v-if="f.count">{{ f.count }}</em></button>
    </div>

    <section class="dxp-card">
      <p v-if="loading && !bookings.length" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
      <p v-else-if="!rows.length" class="dxp-empty">{{ emptyText }}</p>
      <template v-else>
        <p v-if="find" class="dxp-muted -small">{{ t("dx.vp.found", { one: "1 booking found", other: "{n} bookings found" }, { n: rows.length }) }}</p>
        <div class="dxp-list">
          <dx-panel-visit v-for="b in rows" :key="b.id" :booking="b" :vendor-id="vendorId" show-when @changed="$emit('changed')" />
        </div>
      </template>
    </section>
  </div>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import DxPanelVisit from "./DxPanelVisit.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { matches, needsDoctor, timeKey as key } from "./dx-panel-data";

export default {
  name: "DxPanelBookings",
  components: { DxPanelVisit, LyIcon },
  props: {
    bookings: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    vendorId: { type: [Number, String], required: true },
  },
  emits: ["changed"],
  data() {
    /* "" = the page's own pick: what waits for the doctor when something does, else who is coming */
    return { chosen: "", find: "" };
  },
  computed: {
    groups() {
      const g = { waiting: [], coming: [], done: [], off: [] };
      for (const b of this.bookings) {
        if (needsDoctor(b)) g.waiting.push(b);
        else if (b.kind === "confirmed" || b.kind === "progress") g.coming.push(b);
        else if (b.kind === "done") g.done.push(b);
        /* declined, canceled, and a patient who did not come */
        else g.off.push(b);
      }
      return g;
    },
    filter() {
      const asked = this.chosen || String(this.$route.query.show || "");
      if (["waiting", "coming", "done", "off", "all"].includes(asked)) return asked;
      return this.groups.waiting.length || !this.groups.coming.length ? "waiting" : "coming";
    },
    filters() {
      const g = this.groups;
      return [
        { key: "waiting", label: t("dx.vp.s.waiting", "Waiting for you"), count: g.waiting.length },
        { key: "coming", label: t("dx.vp.f.coming", "Coming up"), count: g.coming.length },
        { key: "done", label: t("dx.vp.f.done2", "Done"), count: 0 },
        { key: "off", label: t("dx.vp.f.off2", "Did not take place"), count: 0 },
        { key: "all", label: t("dx.vp.f.all", "All"), count: 0 },
      ];
    },
    rows() {
      const g = this.groups;
      const up = (a, b) => key(a).localeCompare(key(b));
      const down = (a, b) => key(b).localeCompare(key(a));
      /* a search looks in every group, the newest visit first */
      if (this.find) return this.bookings.filter((b) => matches(b, this.find)).sort(down);
      if (this.filter === "coming") return [...g.coming].sort(up);
      if (this.filter === "done") return [...g.done].sort(down);
      if (this.filter === "off") return [...g.off].sort(down);
      if (this.filter === "all") return [...[...g.waiting].sort(up), ...[...g.coming].sort(up), ...[...g.done].sort(down), ...[...g.off].sort(down)];
      return [...g.waiting].sort(up);
    },
    emptyText() {
      if (this.find) return t("dx.vp.notFound", "No booking matches. Try the number on the patient's booking (SS-…), or a part of the name or phone.");
      if (!this.bookings.length) return t("dx.vp.noBookings", "No bookings yet. A booking shows here as soon as a patient picks one of your times.");
      if (this.filter === "waiting") return t("dx.vp.noWaiting", "Nothing is waiting for you.");
      if (this.filter === "coming") return t("dx.vp.noComing", "No confirmed visits ahead.");
      return t("dx.vp.noneHere", "No bookings here.");
    },
  },
  watch: {
    /* a figure of Today pressed again while this page is open */
    "$route.query.show"() {
      this.chosen = "";
    },
  },
  methods: { t },
};
</script>
