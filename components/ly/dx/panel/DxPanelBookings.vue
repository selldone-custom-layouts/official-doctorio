<!--
  Doctorio – the specialist panel's bookings: every SERVICE order of the vendor (paid, pay at the clinic and
  canceled), grouped by where it stands for the doctor. New ones first, then by the hour the patient picked.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.n.bookings", "Bookings") }}</h1>
        <p>{{ t("dx.vp.bookingsSub", { one: "1 booking in all", other: "{n} bookings in all" }, { n: bookings.length }) }}</p>
      </div>
    </header>

    <div :aria-label="t('dx.vp.filter', 'Show')" class="dxp-seg" role="tablist">
      <button v-for="f in filters" :key="f.key" :aria-selected="String(filter === f.key)" :class="{ on: filter === f.key }" role="tab" type="button" @click="filter = f.key">{{ f.label }}<em v-if="f.count">{{ f.count }}</em></button>
    </div>

    <section class="dxp-card">
      <p v-if="loading && !bookings.length" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
      <p v-else-if="!rows.length" class="dxp-empty">{{ emptyText }}</p>
      <div v-else class="dxp-list">
        <dx-panel-visit v-for="b in rows" :key="b.id" :booking="b" :vendor-id="vendorId" show-when @changed="$emit('changed')" />
      </div>
    </section>
  </div>
</template>

<script>
import DxPanelVisit from "./DxPanelVisit.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";

const key = (b) => (b.date || "9999-99-99") + String(Math.max(0, b.hour)).padStart(2, "0");

export default {
  name: "DxPanelBookings",
  components: { DxPanelVisit },
  props: {
    bookings: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    vendorId: { type: [Number, String], required: true },
  },
  emits: ["changed"],
  data() {
    return { filter: "open" };
  },
  computed: {
    groups() {
      const g = { new: [], going: [], done: [], off: [] };
      for (const b of this.bookings) {
        if (b.kind === "new") g.new.push(b);
        else if (b.kind === "confirmed" || b.kind === "progress") g.going.push(b);
        else if (b.kind === "done") g.done.push(b);
        else g.off.push(b);
      }
      return g;
    },
    filters() {
      const g = this.groups;
      return [
        { key: "open", label: t("dx.vp.f.open", "To do"), count: g.new.length + g.going.length },
        { key: "new", label: t("dx.vp.f.new", "New"), count: g.new.length },
        { key: "done", label: t("dx.vp.f.done", "Completed"), count: g.done.length },
        { key: "off", label: t("dx.vp.f.off", "Declined or canceled"), count: g.off.length },
        { key: "all", label: t("dx.vp.f.all", "All"), count: 0 },
      ];
    },
    rows() {
      const g = this.groups;
      const up = (a, b) => key(a).localeCompare(key(b));
      const down = (a, b) => key(b).localeCompare(key(a));
      if (this.filter === "new") return [...g.new].sort(up);
      if (this.filter === "done") return [...g.done].sort(down);
      if (this.filter === "off") return [...g.off].sort(down);
      if (this.filter === "all") return [...[...g.new].sort(up), ...[...g.going].sort(up), ...[...g.done].sort(down), ...[...g.off].sort(down)];
      return [...[...g.new].sort(up), ...[...g.going].sort(up)];
    },
    emptyText() {
      if (!this.bookings.length) return t("dx.vp.noBookings", "No bookings yet. A booking shows here as soon as a patient picks one of your hours.");
      if (this.filter === "open") return t("dx.vp.noOpen", "Nothing to do: every booking is completed, declined or canceled.");
      return t("dx.vp.noneHere", "No bookings here.");
    },
  },
  methods: { t },
};
</script>
