<!--
  Doctorio – the specialist panel's hours editor: a doctor sets their own week.

  Selldone keeps a visit's hours on the product (outputs, type APPOINTMENT): for each weekday a list of whole hours
  (days), the places of each hour (capacity.hourly), whether a booking waits for a confirmation
  (capacity.approval), and dates that are closed (disabled). A vendor may write them only on a product the vendor
  owns (products.outputs.set), so this editor is shown for such a visit and the page stays read-only otherwise.

  The doctor does not see lists of hours: each day is "from … to …", once or several times; the gap between two
  stretches is a break (lunch). Since Selldone's update of 26 Dec 2026 the product also keeps the length of a visit
  (slot_minutes: 15, 20, 30, 45 or 60; Selldone's own dashboard locks it while visits are booked ahead, and so does
  this editor), how late a patient may still book (min_notice_minutes) and how far ahead (max_days_ahead); a patient
  then picks an exact time (10:30), and "patients at the same time" (capacity.hourly, per time) says how many may
  share one. Everything else on the product's outputs is sent back as it came.

  The clinic's time zone (outputs.timezone, an IANA name) is the doctor's to choose too (1.3.2): the hours are
  clock times in it and patients read it when they book. Selldone takes today's IANA names only (422 "must be a
  valid zone" for "Asia/Calcutta", which a browser still lists; dx-zones' zoneNow renames those). Since Selldone's
  update of 26 Dec 2026 (tried on the shop 27 Dec) the zone can change while visits are booked ahead: each booking
  keeps the zone it was booked in and its real moment, so a booked visit reads another hour on the new clock; the
  editor says so. The length of a visit is still kept while a visit is booked ahead. After a save that changed
  the zone, the same zone is written on the doctor's vendor profile (service_timezone, what a new visit of this
  doctor starts with).

  Confirming by hand (capacity.approval "manual") is the doctor's choice again (1.4.0): since the same update the
  doctor's Confirm on a booking also confirms the patient's reservation (tried on the shop 27 Dec 2026: the
  patient's line went from "pending" to "confirmed"), so the patient is told.
-->
<template>
  <form class="dxp-hours" @submit.prevent="save">
    <section class="dxp-card">
      <h2>
        <span>{{ t("dx.vp.weekHours", "Your week") }}</span>
      </h2>

      <!-- the clinic's time zone: the hours below are in it, and patients see it when they book -->
      <label class="dxp-field dxp-hzone">
        <span>{{ t("dx.vp.h.zone", "Time zone of your clinic") }}</span>
        <select v-model="zone" class="dxp-in">
          <option v-if="!zone" disabled value="">{{ t("dx.vp.h.zonePick", "Choose a time zone") }}</option>
          <optgroup v-if="zoneTop.length" :label="t('dx.vp.h.zoneTop', 'Suggested')">
            <option v-for="z in zoneTop" :key="'top-' + z.id" :value="z.id">{{ z.word }}</option>
          </optgroup>
          <optgroup v-for="g in zoneGroups" :key="g.region" :label="zoneRegionWord(g.region)">
            <option v-for="z in g.zones" :key="z.id" :value="z.id">{{ z.word }}</option>
          </optgroup>
        </select>
        <small v-if="zoneMoved && locked" class="dxp-muted -small">{{ t("dx.vp.h.zoneBooked", { one: "Your hours do not move: 9:00 AM stays 9:00 AM, now in {city} time. The 1 visit already booked stays at its real moment, so it will show at another hour on this clock.", other: "Your hours do not move: 9:00 AM stays 9:00 AM, now in {city} time. The {n} visits already booked stay at their real moment, so they will show at another hour on this clock." }, { n: upcoming, city: zoneCityWord }) }}</small>
        <small v-else-if="zoneMoved" class="dxp-muted -small">{{ t("dx.vp.h.zoneMoved", "Your hours do not move: 9:00 AM stays 9:00 AM, now in {city} time. Patients see this after you save.", { city: zoneCityWord }) }}</small>
        <small v-else class="dxp-muted -small">{{ t("dx.vp.h.zoneHint", "The hours below are in this time zone. Patients see it when they book.") }}</small>
      </label>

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
        <h2>{{ t("dx.vp.h.length", "Length of a visit") }}</h2>
        <div :aria-label="t('dx.vp.h.length', 'Length of a visit')" class="dxp-seg" role="group">
          <button v-for="n in lengths" :key="n" :aria-pressed="slot === n" :class="{ on: slot === n }" :disabled="locked && slot !== n" type="button" @click="slot = n">
            {{ n === 60 ? t("dx.vp.h.len60", "1 hour") : t("dx.vp.h.lenN", "{n} min", { n: String(n) }) }}
          </button>
        </div>
        <p v-if="locked" class="dxp-muted -small">{{ t("dx.vp.h.lenLocked", { one: "1 visit is booked ahead. The length can change once no visit is waiting.", other: "{n} visits are booked ahead. The length can change once no visit is waiting." }, { n: upcoming }) }}</p>
        <p v-else-if="sample" class="dxp-muted -small">{{ t("dx.vp.h.lenSample", "Patients pick one of these times on {day}: {times}", { day: dayWord(firstOpen), times: sample }) }}</p>
      </section>

      <section class="dxp-card">
        <h2>{{ t("dx.vp.h.together", "Patients at the same time") }}</h2>
        <div class="dxp-step">
          <button :aria-label="t('dx.vp.h.fewer', 'One fewer')" :disabled="hourly <= 1" type="button" @click="hourly--"><ly-icon name="minus" /></button>
          <b aria-live="polite">{{ hourly }}</b>
          <button :aria-label="t('dx.vp.h.oneMore', 'One more')" :disabled="hourly >= 12" type="button" @click="hourly++"><ly-icon name="plus" /></button>
          <span>{{ hourly === 1 ? t("dx.vp.h.oneEach", "one patient per time") : t("dx.vp.h.nEach", "{n} patients can pick the same time", { n: String(hourly) }) }}</span>
        </div>
        <p v-if="hourly > 1 && slot === 60" class="dxp-muted -small">{{ t("dx.vp.h.splitHint", "To give each patient a time of their own, choose a shorter visit above and set this to 1.") }}</p>
        <p v-else class="dxp-muted -small">{{ t("dx.vp.h.togetherHint", "Keep 1 when you see one patient at a time.") }}</p>
      </section>

      <section class="dxp-card">
        <h2>{{ t("dx.vp.h.rules", "When patients can book") }}</h2>
        <label class="dxp-field">
          <span>{{ t("dx.vp.h.notice", "The latest a patient can book") }}</span>
          <select v-model.number="notice" class="dxp-in">
            <option v-for="o in noticeOptions" :key="o.v" :value="o.v">{{ o.t }}</option>
          </select>
        </label>
        <label class="dxp-field">
          <span>{{ t("dx.vp.h.ahead", "How far ahead a patient can book") }}</span>
          <select v-model.number="ahead" class="dxp-in">
            <option v-for="o in aheadOptions" :key="o.v" :value="o.v">{{ o.t }}</option>
          </select>
        </label>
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

      <section v-if="canApprove" class="dxp-card">
        <h2>{{ t("dx.vp.approval", "New bookings") }}</h2>
        <label class="dxp-radio"><input v-model="approval" type="radio" value="automatic" /><span><b>{{ t("dx.vp.h.auto", "Booked at once") }}</b><small>{{ t("dx.vp.h.autoHint", "The patient gets the time right away.") }}</small></span></label>
        <label class="dxp-radio"><input v-model="approval" type="radio" value="manual" /><span><b>{{ t("dx.vp.h.manual", "I confirm each one") }}</b><small>{{ t("dx.vp.h.manualHint3", "The time is held and the patient reads “waiting for the clinic” until you press Confirm on the booking.") }}</small></span></label>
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
import { zoneRegionWord } from "../dx-zones";
import { saveHours, saveVendorZone } from "./dx-panel-api";
import { SLOT_LENGTHS, WEEKDAYS, dayWord, deviceZone, hourWord, hoursToRanges, longDay, rangesToHours, slotLength, slotStarts, timeWord, todayIn, zoneCity, zoneList, zoneWord } from "./dx-panel-data";
import { say } from "./dx-panel-toast";
import { freeUnsaved, holdUnsaved } from "./dx-panel-unsaved";

const read = (outputs) => ({
  days: WEEKDAYS.map((day) => ({ day, ranges: hoursToRanges(outputs?.days?.[day]) })),
  hourly: Math.min(12, Math.max(1, Number(outputs?.capacity?.hourly) || 1)),
  /* the length of a visit, the notice in minutes (0: none) and the days ahead (-1: no limit; Selldone's 0 is "today only") */
  slot: slotLength(outputs),
  notice: Math.max(0, Number(outputs?.min_notice_minutes) || 0),
  ahead: outputs?.max_days_ahead == null || outputs.max_days_ahead === "" ? -1 : Math.max(0, Number(outputs.max_days_ahead) || 0),
  approval: outputs?.capacity?.approval === "manual" ? "manual" : "automatic",
  off: Array.isArray(outputs?.disabled) ? outputs.disabled.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d))).sort() : [],
  /* the clinic's time zone, an IANA name (outputs.timezone) */
  zone: typeof outputs?.timezone === "string" ? outputs.timezone : "",
});

export default {
  name: "DxPanelHoursEdit",
  components: { LyIcon },
  props: {
    vendorId: { type: [Number, String], required: true },
    productId: { type: [Number, String], required: true },
    outputs: { type: Object, default: null },
    /* visits of this product that are booked ahead: Selldone keeps the length of a visit while there are any */
    upcoming: { type: Number, default: 0 },
    /* whether a booking is confirmed by hand is the product owner's setting (the doctor's own visit) */
    canApprove: { type: Boolean, default: true },
  },
  emits: ["saved"],
  data() {
    /* base: the hours Selldone has (as the page gave them, or as the last Save sent them) */
    return { ...read(this.outputs), base: this.outputs, offDate: "", busy: false, error: "", fromHours: Array.from({ length: 23 }, (_, i) => i + 1) };
  },
  computed: {
    today() {
      return todayIn(this.zone);
    },
    /* every zone the browser knows, under its part of the world (built once: the list does not change) */
    zoneGroups() {
      return zoneList(read(this.base).zone);
    },
    /* on top: the zone the visit has, and the zone of this device when it is another one */
    zoneTop() {
      const known = new Set(this.zoneGroups.flatMap((g) => g.zones.map((z) => z.id)));
      const was = read(this.base).zone;
      const here = deviceZone();
      const top = [];
      if (was) top.push({ id: was, word: zoneWord(was, true) });
      if (here && here !== was && known.has(here)) top.push({ id: here, word: t("dx.vp.h.zoneHere", "{zone}: this device's time zone", { zone: zoneWord(here, true) }) });
      return top;
    },
    zoneMoved() {
      return !!this.zone && this.zone !== read(this.base).zone;
    },
    zoneCityWord() {
      return this.zone === "UTC" ? "UTC" : zoneCity(this.zone);
    },
    firstOpen() {
      return (this.days.find((d) => d.ranges.length) || this.days[0]).day;
    },
    lengths() {
      return SLOT_LENGTHS;
    },
    wasManual() {
      return this.base?.capacity?.approval === "manual";
    },
    locked() {
      return this.upcoming > 0;
    },
    /* the first times of the first open day, as a patient will read them */
    sample() {
      const day = this.days.find((d) => d.ranges.length);
      if (!day) return "";
      const times = slotStarts(rangesToHours(day.ranges), this.slot);
      const shown = times.slice(0, 5).map((m) => timeWord(m));
      return shown.join(", ") + (times.length > shown.length ? " …" : "");
    },
    noticeOptions() {
      const list = [
        { v: 0, t: t("dx.vp.h.n0", "Right up to the visit's time") },
        { v: 60, t: t("dx.vp.h.n60", "1 hour before") },
        { v: 120, t: t("dx.vp.h.n120", "2 hours before") },
        { v: 240, t: t("dx.vp.h.n240", "4 hours before") },
        { v: 720, t: t("dx.vp.h.n720", "12 hours before") },
        { v: 1440, t: t("dx.vp.h.n1440", "The day before (24 hours)") },
        { v: 2880, t: t("dx.vp.h.n2880", "2 days before") },
      ];
      const was = read(this.base).notice;
      if (!list.some((o) => o.v === was)) list.push({ v: was, t: t("dx.vp.h.nOther", "{n} minutes before", { n: String(was) }) });
      return list.sort((a, b) => a.v - b.v);
    },
    aheadOptions() {
      const list = [
        { v: -1, t: t("dx.vp.h.a0", "No limit") },
        { v: 7, t: t("dx.vp.h.a7", "1 week") },
        { v: 14, t: t("dx.vp.h.a14", "2 weeks") },
        { v: 30, t: t("dx.vp.h.a30", "1 month") },
        { v: 60, t: t("dx.vp.h.a60", "2 months") },
        { v: 90, t: t("dx.vp.h.a90", "3 months") },
        { v: 180, t: t("dx.vp.h.a180", "6 months") },
      ];
      const was = read(this.base).ahead;
      if (!list.some((o) => o.v === was)) list.push({ v: was, t: was === 0 ? t("dx.vp.h.aToday", "Today only") : t("dx.vp.h.aOther", "{n} days", { n: String(was) }) });
      return list.sort((a, b) => a.v - b.v);
    },
    /* what would be sent: the product's outputs as they came, with the week, the places, the approval and the days off */
    next() {
      const days = {};
      for (const d of this.days) {
        const hours = rangesToHours(d.ranges);
        if (hours.length) days[d.day] = hours;
      }
      const out = { ...(this.base || {}), type: "APPOINTMENT", days, capacity: { ...(this.base?.capacity || {}), hourly: this.hourly, approval: this.canApprove ? this.approval : this.base?.capacity?.approval || this.approval } };
      if (this.off.length || Array.isArray(this.base?.disabled)) out.disabled = [...this.off];
      /* the length is written once it is not Selldone's default hour (or the product already carries it) */
      if (this.slot !== 60 || this.base?.slot_minutes != null) out.slot_minutes = this.slot;
      if (this.notice > 0 || this.base?.min_notice_minutes != null) out.min_notice_minutes = this.notice;
      if (this.ahead >= 0) out.max_days_ahead = this.ahead;
      else delete out.max_days_ahead;
      if (this.zone) out.timezone = this.zone;
      return out;
    },
    dirty() {
      const was = read(this.base);
      const key = (v) => JSON.stringify({ d: v.days.map((d) => rangesToHours(d.ranges)), h: v.hourly, a: v.approval, o: v.off, s: v.slot, n: v.notice, f: v.ahead, z: v.zone });
      return key(was) !== key({ days: this.days, hourly: this.hourly, approval: this.approval, off: this.off, slot: this.slot, notice: this.notice, ahead: this.ahead, zone: this.zone });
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
    /* the first part of a zone's name ("America") as the head of its group */
    zoneRegionWord,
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
        const zoneWas = read(this.base).zone;
        await saveHours(this.vendorId, this.productId, sent);
        /* the doctor's vendor profile keeps the same zone for a new visit (Selldone's service_timezone); the hours
           are saved either way, so a refusal here is not the doctor's problem */
        if (sent.timezone && sent.timezone !== zoneWas) saveVendorZone(this.vendorId, sent.timezone).catch(() => {});
        /* saved: what was sent is what Selldone has, before the page has read it again */
        this.base = sent;
        say(t("dx.vp.said.hours", "Your hours are saved. Patients see them now."));
        this.$emit("saved", sent);
        return true;
      } catch (e) {
        /* a visit was booked ahead since the page was read: Selldone keeps the length of a visit then */
        const held = e && e.status === 422 && /upcoming reservations/i.test(String(e.message || "")) && this.slot !== read(this.base).slot;
        /* a zone this browser lists and Selldone does not know */
        const unknown = e && e.status === 422 && this.zoneMoved && /valid zone/i.test(String(e.message || ""));
        this.error = held
          ? t("dx.vp.h.heldErr2", "Nothing was saved: a visit is booked ahead, so the length of a visit cannot change yet. Put the length back and save again.")
          : unknown
            ? t("dx.vp.h.zoneErr", "Nothing was saved: this time zone is not known to Doctorio. Choose a nearby city with the same time.")
            : (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.h.saveErr", "The hours were not saved. Try again.");
        return this.error;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
