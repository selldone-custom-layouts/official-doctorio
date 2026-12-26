<!--
  Doctorio – the specialist panel's first page: the month, and under it one day hour by hour.

  The month shows each day's bookings (a count per day; a day outside the visit's own week is quiet). It opens on
  today when today has a visit, else on the day of the first visit still ahead, so the page never opens on an empty
  day while a booking is waiting further on. The day's rows are the visit's own open hours (the product's appointment settings: the weekday's hours and the
  places per hour) with the bookings Selldone holds for each hour (the vendor's SERVICE orders, by the hour the
  patient picked). A free hour says how many places are still open. Beside it: what waits for the doctor (new
  bookings to confirm), the next visits, and the last 30 days of sales from the vendor dashboard. The day is the
  clinic's own (the visit's time zone), wherever the panel is opened.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.hello", "Hello, {name}", { name: vendorName }) }}</h1>
        <p>{{ longDay(today) }} · {{ todayLine }}</p>
      </div>
      <div class="dxp-top-acts">
        <router-link class="dxp-btn -line" to="/panel/hours">{{ t("dx.vp.seeHours", "My hours") }}</router-link>
        <router-link class="dxp-btn" to="/panel/bookings">{{ t("dx.vp.allBookings", "All bookings") }}</router-link>
      </div>
    </header>

    <!-- four figures, each one a way in: the day in the month below, the bookings that wait, the ones coming, the wallet -->
    <nav :aria-label="t('dx.vp.numbers', 'In numbers')" class="dxp-stats">
      <button class="dxp-stat -hl" type="button" @click="showToday">
        <span>{{ t("dx.vp.s.today", "Today's visits") }}</span>
        <b>{{ todayOpen.length }}</b>
        <small>{{ typeLine(todayOpen) }}</small>
        <ly-icon aria-hidden="true" name="right" />
      </button>
      <router-link class="dxp-stat" :to="{ path: '/panel/bookings', query: { show: 'waiting' } }">
        <span>{{ t("dx.vp.s.waiting", "Waiting for you") }}</span>
        <b>{{ waiting.length }}</b>
        <small>{{ waiting.length ? t("dx.vp.s.waitingSub2", "to confirm, or to mark after the visit") : t("dx.vp.s.waitingNone2", "nothing is waiting") }}</small>
        <ly-icon aria-hidden="true" name="right" />
      </router-link>
      <router-link class="dxp-stat" :to="{ path: '/panel/bookings', query: { show: 'coming' } }">
        <span>{{ t("dx.vp.s.week", "Next 7 days") }}</span>
        <b>{{ week.length }}</b>
        <small>{{ weekPlaces ? t("dx.vp.s.weekSub", "of {n} open places", { n: weekPlaces }) : t("dx.vp.s.weekNo", "booked visits") }}</small>
        <ly-icon aria-hidden="true" name="right" />
      </router-link>
      <router-link class="dxp-stat" to="/panel/earnings">
        <span>{{ t("dx.vp.s.wallet", "Wallet") }}</span>
        <b class="money">{{ walletText }}</b>
        <small>{{ accounts.length ? t("dx.vp.s.walletSub", "balance on Doctorio") : t("dx.vp.s.walletNone", "opens with your first paid visit") }}</small>
        <ly-icon aria-hidden="true" name="right" />
      </router-link>
    </nav>

    <!-- on a narrow window what waits for the doctor comes before the day -->
    <section v-if="waiting.length" class="dxp-card dxp-narrow">
      <h2>{{ t("dx.vp.s.waiting", "Waiting for you") }}</h2>
      <div class="dxp-list">
        <dx-panel-visit v-for="b in waiting.slice(0, 4)" :key="b.id" :booking="b" :vendor-id="vendorId" show-when @changed="$emit('changed')" />
        <router-link v-if="waiting.length > 4" class="dxp-link" :to="{ path: '/panel/bookings', query: { show: 'waiting' } }">{{ t("dx.vp.more", { one: "1 more", other: "{n} more" }, { n: waiting.length - 4 }) }}</router-link>
      </div>
    </section>

    <div class="dxp-cols">
      <section ref="cal" class="dxp-card">
        <h2>
          <span>{{ monthWord(month) }}</span>
          <span class="dxp-daynav">
            <button :aria-label="t('dx.vp.prevMonth', 'The month before')" :disabled="month <= firstMonth" type="button" @click="moveMonth(-1)"><ly-icon name="left" /></button>
            <button v-if="day !== today || month !== today.slice(0, 7)" class="dxp-link" type="button" @click="pick(today)">{{ t("dx.vp.n.today", "Today") }}</button>
            <button :aria-label="t('dx.vp.nextMonth', 'The next month')" :disabled="month >= lastMonth" type="button" @click="moveMonth(1)"><ly-icon name="right" /></button>
          </span>
        </h2>

        <!-- the month: each day's bookings (Selldone's vendor orders by the day the patient picked); a day outside
             the visit's own week is quiet -->
        <div :aria-label="monthWord(month)" class="dxp-cal" role="group">
          <span v-for="w in weekdays" :key="w" aria-hidden="true" class="dxp-cal-wd">{{ w }}</span>
          <template v-for="(c, i) in cells" :key="month + i">
            <span v-if="!c.date" aria-hidden="true"></span>
            <button
              v-else
              :aria-current="c.date === today ? 'date' : null"
              :aria-label="c.label"
              :aria-pressed="c.date === day ? 'true' : 'false'"
              :class="['dxp-cal-d', { on: c.date === day, '-today': c.date === today, '-off': c.off }]"
              type="button"
              @click="pick(c.date)"
            >
              <span>{{ c.n }}</span>
              <em v-if="c.count" :class="{ '-new': c.fresh }">{{ c.count }}</em>
            </button>
          </template>
        </div>
        <p class="dxp-cal-key">
          <span><i></i>{{ t("dx.vp.key.booked", "Booked visits") }}</span>
          <span><i class="-new"></i>{{ t("dx.vp.key.new", "Has a booking to confirm") }}</span>
          <span v-if="outputs"><i class="-off"></i>{{ t("dx.vp.key.off", "Grey date: no visit hours") }}</span>
        </p>

        <h3 class="dxp-cal-day">
          <span>{{ dayTitle }}</span>
          <small v-if="dayCount">{{ t("dx.vp.dayCount", { one: "1 visit", other: "{n} visits" }, { n: dayCount }) }}</small>
        </h3>
        <p v-if="loading && !bookings.length && !offers.length" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
        <p v-else-if="!slots.length" class="dxp-empty">{{ emptyLine }}</p>
        <div v-else class="dxp-tl">
          <div v-for="s in slots" :key="s.at" :class="['dxp-slot', { '-now': s.now }]">
            <time>{{ timeWord(s.at) }}</time>
            <div>
              <dx-panel-visit v-for="b in s.bookings" :key="b.id" :booking="b" :vendor-id="vendorId" @changed="$emit('changed')" />
              <p v-if="!s.bookings.length" class="dxp-free">{{ s.until ? t("dx.vp.freeUntil", "Free until {time}", { time: timeWord(s.until) }) : t("dx.vp.free", "Free") }}<template v-if="s.left"> · {{ t("dx.vp.places", { one: "1 place open", other: "{n} places open" }, { n: s.left }) }}</template></p>
              <p v-else-if="!s.past && s.left > 0 && s.inHours" class="dxp-free -more">{{ t("dx.vp.places", { one: "1 place open", other: "{n} places open" }, { n: s.left }) }}</p>
            </div>
          </div>
        </div>
      </section>

      <div class="dxp-stack">
        <section :class="['dxp-card', { 'dxp-wide': waiting.length }]">
          <h2>{{ t("dx.vp.s.waiting", "Waiting for you") }}</h2>
          <p v-if="!waiting.length" class="dxp-muted">{{ t("dx.vp.needsNone", "Nothing is waiting for you.") }}</p>
          <div v-else class="dxp-list">
            <dx-panel-visit v-for="b in waiting.slice(0, 4)" :key="b.id" :booking="b" :vendor-id="vendorId" show-when @changed="$emit('changed')" />
            <router-link v-if="waiting.length > 4" class="dxp-link" :to="{ path: '/panel/bookings', query: { show: 'waiting' } }">{{ t("dx.vp.more", { one: "1 more", other: "{n} more" }, { n: waiting.length - 4 }) }}</router-link>
          </div>
        </section>

        <section class="dxp-card">
          <h2>
            <span>{{ t("dx.vp.next", "Next visits") }}</span><router-link class="dxp-link" to="/panel/bookings">{{ t("dx.vp.seeAll", "See all") }}</router-link>
          </h2>
          <p v-if="!upcoming.length" class="dxp-muted">{{ t("dx.vp.nextNoneAhead", "No other confirmed visits ahead.") }}</p>
          <ul v-else class="dxp-rows">
            <li v-for="b in upcoming" :key="b.id">
              <router-link :to="'/panel/bookings/' + b.id"
                ><b>{{ whenOf(b) }}</b
                ><span><span data-shop-text>{{ patientName(b) }}</span> · {{ kindWord(b) }}</span></router-link
              >
            </li>
          </ul>
        </section>

        <section class="dxp-card">
          <h2>
            <span>{{ t("dx.vp.last30", "Last 30 days") }}</span><router-link class="dxp-link" to="/panel/earnings">{{ t("dx.vp.n.earnings", "Earnings") }}</router-link>
          </h2>
          <dx-panel-bars :days="chart" />
          <div class="dxp-sum">
            <span>{{ t("dx.vp.paidVisits", { one: "1 paid visit", other: "{n} paid visits" }, { n: paidCount }) }}</span
            ><b class="money">{{ salesText }}</b>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import DxPanelVisit from "./DxPanelVisit.vue";
import DxPanelBars from "./DxPanelBars.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxMoney } from "../dx-data";
import {
  addDays,
  addMonths,
  dayWord,
  hourWord,
  isOpen,
  kindWord,
  needsDoctor,
  longDay,
  monthCells,
  monthWord,
  nowMinutesIn,
  openHours,
  patientName,
  placesAt,
  timeKey,
  timeWord,
  todayIn,
  visitType,
  weekdayHeads,
  weekdayOf,
  whenOf,
} from "./dx-panel-data";

export default {
  name: "DxPanelToday",
  components: { LyIcon, DxPanelVisit, DxPanelBars },
  props: {
    bookings: { type: Array, default: () => [] },
    offers: { type: Array, default: () => [] },
    data: { type: Object, default: null },
    loading: { type: Boolean, default: false },
    vendorId: { type: [Number, String], required: true },
  },
  emits: ["changed"],
  data() {
    /* picked: the day the doctor chose in the month ("" = the panel's own pick); shown: the month on screen */
    return { picked: "", shown: "", weekdays: weekdayHeads() };
  },
  watch: {
    vendorId() {
      this.picked = "";
      this.shown = "";
    },
  },
  computed: {
    vendorName() {
      return this.data?.vendor?.name || "";
    },
    outputs() {
      const offer = this.offers.find((o) => o?.product?.outputs?.type === "APPOINTMENT");
      return offer ? offer.product.outputs : null;
    },
    timezone() {
      return this.outputs?.timezone || this.bookings.find((b) => b.timezone)?.timezone || "";
    },
    today() {
      return todayIn(this.timezone);
    },
    /* Until the doctor picks a day: today when it has a visit, else the day of the first visit still ahead, so
       the month opens where the first booked hour is and the day under it is never an empty one by default. */
    firstDay() {
      if (this.live.some((b) => b.date === this.today)) return this.today;
      const ahead = this.live.filter((b) => isOpen(b) && b.date > this.today).sort(this.byTime)[0];
      return ahead ? ahead.date : this.today;
    },
    day() {
      return this.picked || this.firstDay;
    },
    month() {
      return this.shown || this.day.slice(0, 7);
    },
    firstMonth() {
      return addMonths(this.today.slice(0, 7), -12);
    },
    lastMonth() {
      return addMonths(this.today.slice(0, 7), 12);
    },
    cells() {
      const byDay = {};
      this.live.forEach((b) => {
        const d = byDay[b.date] || (byDay[b.date] = { count: 0, fresh: 0 });
        d.count++;
        if (b.kind === "new") d.fresh++;
      });
      return monthCells(this.month).map((date) => {
        if (!date) return { date: "" };
        const d = byDay[date] || { count: 0, fresh: 0 };
        const off = !!this.outputs && !openHours(this.outputs, date).hours.length;
        const parts = [longDay(date)];
        if (d.count) parts.push(t("dx.vp.dayCount", { one: "1 visit", other: "{n} visits" }, { n: d.count }));
        if (d.fresh) parts.push(t("dx.vp.dayFresh", "{n} to confirm", { n: d.fresh }));
        if (off && !d.count) parts.push(t("dx.vp.dayOff", "no visit hours"));
        return { date, n: Number(date.slice(8)), count: d.count, fresh: d.fresh, off, label: parts.join(", ") };
      });
    },
    dayTitle() {
      if (this.day === this.today) return t("dx.vp.n.today", "Today");
      if (this.day === addDays(this.today, 1)) return t("dx.vp.tomorrow", "Tomorrow");
      return longDay(this.day);
    },
    dayCount() {
      return this.live.filter((b) => b.date === this.day).length;
    },
    emptyLine() {
      if (this.day < this.today || !this.outputs) return t("dx.vp.noneThatDay", "No bookings on this day.");
      if (this.open.hours.length) return t("dx.vp.dayOver", "No more visit hours today.");
      return t("dx.vp.closedDay", "No visit hours on {day}s, and no bookings.", { day: dayWord(weekdayOf(this.day)) });
    },
    live() {
      return this.bookings.filter((b) => b.date && b.kind !== "declined" && b.kind !== "canceled");
    },
    todayOpen() {
      return this.live.filter((b) => b.date === this.today);
    },
    todayLine() {
      const n = this.todayOpen.length;
      if (!n) return t("dx.vp.noneToday", "no visits today");
      const first = Math.min(...this.todayOpen.map((b) => b.at));
      return t("dx.vp.visitsToday", { one: "1 visit today, at {hour}", other: "{n} visits today, the first at {hour}" }, { n, hour: timeWord(first) });
    },
    waiting() {
      return this.bookings.filter(needsDoctor).sort(this.byTime);
    },
    week() {
      const end = addDays(this.today, 6);
      return this.live.filter((b) => b.date >= this.today && b.date <= end);
    },
    weekPlaces() {
      if (!this.outputs) return 0;
      let n = 0;
      for (let i = 0; i < 7; i++) {
        const date = addDays(this.today, i);
        for (const at of openHours(this.outputs, date).times) n += placesAt(this.outputs, date, at);
      }
      return n;
    },
    open() {
      return openHours(this.outputs, this.day);
    },
    /* the chosen day, time by time: each time a patient can pick (by the visit's length) and each booked time */
    slots() {
      const mine = this.live.filter((b) => b.date === this.day);
      const times = Array.from(new Set([...this.open.times, ...mine.map((b) => b.at)]))
        .filter((at) => at >= 0)
        .sort((a, b) => a - b);
      const isToday = this.day === this.today;
      const nowAt = isToday ? nowMinutesIn(this.timezone) : -1;
      const gone = this.day < this.today;
      const length = this.open.length;
      const rows = times
        .map((at) => {
          const bookings = mine.filter((b) => b.at === at);
          const inHours = this.open.times.includes(at);
          const past = gone || (isToday && at + length <= nowAt);
          const places = inHours ? placesAt(this.outputs, this.day, at) : 0;
          return {
            at,
            until: 0,
            bookings,
            inHours,
            left: inHours && !past ? Math.max(0, places - bookings.length) : 0,
            past,
            now: isToday && at <= nowAt && nowAt < at + length,
          };
        })
        /* a time that has passed with no booking, or one the calendar closed, says nothing: it is left out */
        .filter((s) => s.bookings.length || (!s.past && s.left > 0));
      if (length >= 60) return rows;
      /* short visits: free times in a row read as one line ("Free until 10:30 · 6 places open") */
      const out = [];
      for (const s of rows) {
        const last = out[out.length - 1];
        if (last && !last.bookings.length && !s.bookings.length && !s.now && !last.now && (last.until || last.at + length) === s.at) {
          last.until = s.at + length;
          last.left += s.left;
        } else out.push({ ...s });
      }
      return out;
    },
    upcoming() {
      return this.live
        /* what waits for the doctor has its own list, and the chosen day's visits are listed under the month */
        .filter((b) => isOpen(b) && !needsDoctor(b) && b.date >= this.today && b.date !== this.day)
        .sort(this.byTime)
        .slice(0, 5);
    },
    accounts() {
      return Array.isArray(this.data?.vendor?.accounts) ? this.data.vendor.accounts : [];
    },
    walletText() {
      if (!this.accounts.length) return dxMoney(0, this.currency);
      return this.accounts.map((a) => dxMoney(a.balance, a.currency)).join(" · ");
    },
    currency() {
      return this.offers[0]?.currency || this.accounts[0]?.currency || "USD";
    },
    sales() {
      const list = this.data?.performance?.overview?.sales?.currencies;
      return Array.isArray(list) ? list : [];
    },
    salesText() {
      return this.sales.length ? this.sales.map((s) => dxMoney(s.sales, s.currency)).join(" · ") : dxMoney(0, this.currency);
    },
    paidCount() {
      return this.sales.reduce((n, s) => n + (Number(s.orders) || 0), 0);
    },
    chart() {
      const a = this.data?.performance?.analytics;
      return { start: a?.start_date || "", end: a?.end_date || "", values: Array.isArray(a?.daily_values) ? a.daily_values : [] };
    },
  },
  methods: {
    t,
    longDay,
    hourWord,
    timeWord,
    whenOf,
    kindWord,
    patientName,
    monthWord,
    pick(date) {
      this.picked = date;
      this.shown = date.slice(0, 7);
    },
    /* the first figure: the month goes to today and comes into view */
    showToday() {
      this.pick(this.today);
      const el = this.$refs.cal;
      if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    moveMonth(n) {
      this.shown = addMonths(this.month, n);
    },
    byTime(a, b) {
      return timeKey(a).localeCompare(timeKey(b));
    },
    typeLine(list) {
      if (!list.length) return t("dx.vp.s.todayNone", "a free day so far");
      const counts = {};
      list.forEach((b) => {
        const k = visitType(b) || t("dx.vp.visit", "Visit");
        counts[k] = (counts[k] || 0) + 1;
      });
      return Object.keys(counts)
        .map((k) => `${counts[k]} ${k}`)
        .join(" · ");
    },
  },
};
</script>
