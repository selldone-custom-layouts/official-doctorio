<!--
  Doctorio – the specialist panel's hours editor: a doctor sets their own week.

  Selldone keeps a visit's hours on the product (outputs, type APPOINTMENT): for each weekday a list of whole hours
  (days), the places of each hour (capacity.hourly), whether a booking waits for a confirmation
  (capacity.approval), and dates that are closed (disabled). A vendor may write them only on a product the vendor
  owns (products.outputs.set), so this editor is shown for such a visit and the page stays read-only otherwise.

  The doctor does not see lists of hours: each day is "from … to …", once or several times; the gap between two
  stretches is a break (lunch). Selldone has no visit shorter than its hour: a patient picks an hour, and "patients
  per hour" says how many share it, which the editor says in plain words. Everything else on the product's outputs
  is sent back as it came.
-->
<template>
  <form class="dxp-hours" @submit.prevent="save">
    <section class="dxp-card">
      <h2>
        <span>{{ t("dx.vp.weekHours", "Your week") }}</span><small v-if="timezone" class="dxp-muted">{{ t("dx.vp.tz", "Times in {timezone}", { timezone }) }}</small>
      </h2>

      <div v-for="d in days" :key="d.day" :class="['dxp-hday', { '-off': !d.ranges.length }]">
        <b>{{ dayWord(d.day) }}</b>
        <div class="dxp-hday-body">
          <p v-if="!d.ranges.length" class="dxp-muted">{{ t("dx.vp.closed", "Closed") }}</p>
          <div v-for="(r, i) in d.ranges" :key="i" class="dxp-hrange">
            <select v-model.number="r[0]" :aria-label="t('dx.vp.h.from', '{day}: from', { day: dayWord(d.day) })" class="dxp-in" @change="fix(d, i)">
              <option v-for="h in fromHours" :key="h" :value="h">{{ hourWord(h) }}</option>
            </select>
            <span>{{ t("dx.vp.h.to", "to") }}</span>
            <select v-model.number="r[1]" :aria-label="t('dx.vp.h.until', '{day}: until', { day: dayWord(d.day) })" class="dxp-in">
              <option v-for="h in untilHours(r[0])" :key="h" :value="h">{{ hourWord(h % 24) }}</option>
            </select>
            <button :aria-label="t('dx.vp.h.remove', 'Remove these hours')" class="dxp-hx" type="button" @click="d.ranges.splice(i, 1)"><ly-icon name="close" /></button>
          </div>
          <button v-if="d.ranges.length < 4" class="dxp-link" type="button" @click="add(d)">
            {{ d.ranges.length ? t("dx.vp.h.more", "Add hours after a break") : t("dx.vp.h.open", "Open this day") }}
          </button>
        </div>
      </div>

      <button class="dxp-btn -sm -line" type="button" @click="copyFirst">{{ t("dx.vp.h.copy", "Use {day}'s hours on every open day", { day: dayWord(firstOpen) }) }}</button>
      <p class="dxp-muted -small">{{ t("dx.vp.h.breakHint", "For a break (lunch, a rest), end the hours before it and add hours after it.") }}</p>
    </section>

    <div class="dxp-stack">
      <section class="dxp-card">
        <h2>{{ t("dx.vp.perHour", "Patients per hour") }}</h2>
        <div class="dxp-step">
          <button :aria-label="t('dx.vp.h.fewer', 'One fewer')" :disabled="hourly <= 1" type="button" @click="hourly--"><ly-icon name="minus" /></button>
          <b aria-live="polite">{{ hourly }}</b>
          <button :aria-label="t('dx.vp.h.oneMore', 'One more')" :disabled="hourly >= 12" type="button" @click="hourly++"><ly-icon name="plus" /></button>
          <span>{{ t("dx.vp.h.about", "about {n} minutes each", { n: String(Math.round(60 / hourly)) }) }}</span>
        </div>
        <p class="dxp-muted -small">{{ t("dx.vp.h.hourHint", "A patient picks an hour (10:00 to 11:00), not a minute. This number is how many patients can pick the same hour.") }}</p>
      </section>

      <section class="dxp-card">
        <h2>{{ t("dx.vp.h.daysOff", "Days off") }}</h2>
        <div class="dxp-hoff">
          <input v-model="offDate" :aria-label="t('dx.vp.h.offDate', 'A day you are away')" :min="today" class="dxp-in" type="date" />
          <button :disabled="!offDate || off.includes(offDate)" class="dxp-btn -sm -line" type="button" @click="addOff">{{ t("dx.vp.h.offAdd", "Add") }}</button>
        </div>
        <p v-if="!off.length" class="dxp-muted -small">{{ t("dx.vp.h.offNone", "No days off. Add a date and patients cannot book it.") }}</p>
        <ul v-else class="dxp-chips">
          <li v-for="date in off" :key="date">
            {{ longDate(date) }}<button :aria-label="t('dx.vp.h.offRemove', 'Remove {date}', { date: longDate(date) })" type="button" @click="off.splice(off.indexOf(date), 1)"><ly-icon name="close" /></button>
          </li>
        </ul>
      </section>

      <section class="dxp-card">
        <h2>{{ t("dx.vp.approval", "New bookings") }}</h2>
        <label class="dxp-radio"><input v-model="approval" type="radio" value="automatic" /><span><b>{{ t("dx.vp.h.auto", "Booked at once") }}</b><small>{{ t("dx.vp.h.autoHint", "The patient gets the hour right away.") }}</small></span></label>
        <label class="dxp-radio"><input v-model="approval" type="radio" value="manual" /><span><b>{{ t("dx.vp.h.manual", "I confirm each one") }}</b><small>{{ t("dx.vp.h.manualHint", "The hour is held until you press Confirm.") }}</small></span></label>
      </section>
    </div>

    <!-- at rest: one quiet line at the end of the page. With changes: a filled bar that follows the window, so the
         doctor cannot miss that patients still see the old hours -->
    <div :aria-live="dirty ? 'polite' : 'off'" :class="['dxp-savebar', { on: dirty }]">
      <i v-if="dirty" aria-hidden="true" class="dxp-savebar-dot"></i>
      <span v-if="error" role="alert">{{ error }}</span>
      <span v-else-if="dirty"
        ><b>{{ t("dx.vp.h.unsavedB", "Not saved yet.") }}</b> {{ t("dx.vp.h.unsavedT", "Patients still see your old hours.") }}</span
      >
      <span v-else><ly-icon name="check" />{{ t("dx.vp.h.saved", "Everything is saved.") }}</span>
      <button v-if="dirty" :disabled="busy" class="dxp-btn -sm -ghost" type="button" @click="reset">{{ t("dx.vp.h.discard2", "Undo my changes") }}</button>
      <button v-if="dirty" :disabled="busy" class="dxp-btn -inv" type="submit">{{ busy ? t("dx.vp.saving", "Saving…") : t("dx.vp.h.save", "Save my hours") }}</button>
    </div>
  </form>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { saveHours } from "./dx-panel-api";
import { WEEKDAYS, dayWord, hourWord, hoursToRanges, longDay, rangesToHours, todayIn } from "./dx-panel-data";
import { say } from "./dx-panel-toast";
import { freeUnsaved, holdUnsaved } from "./dx-panel-unsaved";

const read = (outputs) => ({
  days: WEEKDAYS.map((day) => ({ day, ranges: hoursToRanges(outputs?.days?.[day]) })),
  hourly: Math.min(12, Math.max(1, Number(outputs?.capacity?.hourly) || 1)),
  approval: outputs?.capacity?.approval === "manual" ? "manual" : "automatic",
  off: Array.isArray(outputs?.disabled) ? outputs.disabled.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))).sort() : [],
});

export default {
  name: "DxPanelHoursEdit",
  components: { LyIcon },
  props: {
    vendorId: { type: [Number, String], required: true },
    productId: { type: [Number, String], required: true },
    outputs: { type: Object, default: null },
  },
  emits: ["saved"],
  data() {
    /* base: the hours Selldone has (as the page gave them, or as the last Save sent them) */
    return { ...read(this.outputs), base: this.outputs, offDate: "", busy: false, error: "", fromHours: Array.from({ length: 23 }, (_, i) => i + 1) };
  },
  computed: {
    timezone() {
      return this.outputs?.timezone || "";
    },
    today() {
      return todayIn(this.timezone);
    },
    firstOpen() {
      return (this.days.find((d) => d.ranges.length) || this.days[0]).day;
    },
    /* what would be sent: the product's outputs as they came, with the week, the places, the approval and the days off */
    next() {
      const days = {};
      for (const d of this.days) {
        const hours = rangesToHours(d.ranges);
        if (hours.length) days[d.day] = hours;
      }
      const out = { ...(this.base || {}), type: "APPOINTMENT", days, capacity: { ...(this.base?.capacity || {}), hourly: this.hourly, approval: this.approval } };
      if (this.off.length || Array.isArray(this.base?.disabled)) out.disabled = [...this.off];
      return out;
    },
    dirty() {
      const was = read(this.base);
      const key = (v) => JSON.stringify({ d: v.days.map((d) => rangesToHours(d.ranges)), h: v.hourly, a: v.approval, o: v.off });
      return key(was) !== key({ days: this.days, hourly: this.hourly, approval: this.approval, off: this.off });
    },
  },
  watch: {
    /* the hours came again from Selldone (after a Save, or the page read them again): they are the base now. Work
       the doctor has not saved stays on the form. */
    outputs(now) {
      const held = this.dirty;
      this.base = now;
      if (!held && !this.busy) this.reset();
    },
    /* the page frame asks before the doctor leaves with unsaved hours, and warns when the tab is closed */
    dirty: {
      immediate: true,
      handler(on) {
        if (on) holdUnsaved("hours", () => this.save());
        else freeUnsaved("hours");
      },
    },
  },
  beforeUnmount() {
    freeUnsaved("hours");
  },
  methods: {
    t,
    dayWord,
    hourWord,
    longDate(date) {
      return longDay(date) + ", " + date.slice(0, 4);
    },
    untilHours(from) {
      return Array.from({ length: 24 - from }, (_, i) => from + 1 + i);
    },
    /* an end at or before its start moves to one hour after it */
    fix(d, i) {
      const r = d.ranges[i];
      if (r[1] <= r[0]) r[1] = Math.min(24, r[0] + 1);
    },
    add(d) {
      const last = d.ranges[d.ranges.length - 1];
      const from = last ? Math.min(22, last[1] + 1) : 9;
      d.ranges.push([from, Math.min(24, last ? from + 3 : 17)]);
    },
    copyFirst() {
      const from = this.days.find((d) => d.day === this.firstOpen);
      for (const d of this.days) if (d !== from && d.ranges.length) d.ranges = from.ranges.map((r) => [r[0], r[1]]);
    },
    addOff() {
      if (!this.offDate || this.off.includes(this.offDate)) return;
      this.off = [...this.off, this.offDate].sort();
      this.offDate = "";
    },
    reset() {
      Object.assign(this, read(this.base));
      this.error = "";
    },
    /* true when Selldone took the hours; otherwise the sentence the doctor reads (also shown in the bar) */
    async save() {
      if (!this.dirty) return true;
      if (this.busy) return t("dx.vp.h.busy", "Your hours are being saved. Wait a moment.");
      this.busy = true;
      this.error = "";
      try {
        const sent = this.next;
        await saveHours(this.vendorId, this.productId, sent);
        /* saved: what was sent is what Selldone has, before the page has read it again */
        this.base = sent;
        say(t("dx.vp.said.hours", "Your hours are saved. Patients see them now."));
        this.$emit("saved", sent);
        return true;
      } catch (e) {
        this.error = (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.h.saveErr", "The hours were not saved. Try again.");
        return this.error;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
