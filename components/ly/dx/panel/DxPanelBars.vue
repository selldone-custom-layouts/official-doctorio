<!--
  Doctorio – the specialist panel's 30-day sales bars (the vendor dashboard's performance.analytics.daily_values:
  one value per day that had paid visits, per currency).

  One series, so no legend: a bar per day in the action colour, thin, rounded at the top and standing on the
  baseline, a 2 px gap between neighbours; the first and last day are named under the plot. A bar says its day and
  amount on hover and on keyboard focus (the hit area is the whole column, taller than a small bar), and the same
  days are a table for a screen reader. Days without paid visits stay empty: nothing is filled in. With more than
  one currency the bars are the first one's and the line under the plot says so.
-->
<template>
  <figure class="dxp-bars-fig">
    <div v-if="!total" class="dxp-bars-none">{{ t("dx.vp.barsNone", "No paid visits in these 30 days.") }}</div>
    <template v-else>
      <div :aria-label="label" class="dxp-bars" role="img">
        <span v-for="d in cols" :key="d.date" :class="['dxp-bar', { '-on': d.value > 0, '-hot': hot === d.date }]" :tabindex="d.value > 0 ? 0 : -1" @blur="hot = ''" @focus="hot = d.date" @mouseenter="hot = d.date" @mouseleave="hot = ''">
          <i :style="{ height: d.h + '%' }"></i>
          <span v-if="hot === d.date" :class="['dxp-tip', d.side]" role="tooltip"><b class="money">{{ money(d.value) }}</b>{{ dayLabel(d.date) }}</span>
        </span>
      </div>
      <figcaption class="dxp-bars-axis">
        <span>{{ dayLabel(cols[0].date) }}</span>
        <span v-if="others">{{ t("dx.vp.barsCur", "Amounts in {currency}", { currency }) }}</span>
        <span>{{ dayLabel(cols[cols.length - 1].date) }}</span>
      </figcaption>
      <table class="dxp-sr">
        <caption>
          {{
            label
          }}
        </caption>
        <tbody>
          <tr v-for="d in cols.filter((c) => c.value > 0)" :key="'t' + d.date">
            <th scope="row">{{ dayLabel(d.date) }}</th>
            <td>{{ money(d.value) }}</td>
          </tr>
        </tbody>
      </table>
    </template>
  </figure>
</template>

<script>
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxDayLabel, dxMoney } from "../dx-data";
import { addDays } from "./dx-panel-data";

export default {
  name: "DxPanelBars",
  props: {
    days: { type: Object, default: () => ({ start: "", end: "", values: [] }) },
  },
  data() {
    return { hot: "" };
  },
  computed: {
    currency() {
      return this.days.values[0]?.currency || "USD";
    },
    others() {
      return this.days.values.some((v) => v.currency && v.currency !== this.currency);
    },
    cols() {
      const byDay = {};
      for (const v of this.days.values) if (!v.currency || v.currency === this.currency) byDay[v.date] = (byDay[v.date] || 0) + (Number(v.value) || 0);
      const dates = Object.keys(byDay).sort();
      const end = this.days.end || dates[dates.length - 1] || "";
      const start = this.days.start || (end ? addDays(end, -30) : "");
      if (!start || !end) return [];
      const out = [];
      for (let d = start, i = 0; d <= end && i < 200; d = addDays(d, 1), i++) out.push({ date: d, value: byDay[d] || 0, h: 0, side: "" });
      const max = Math.max(...out.map((c) => c.value), 0);
      out.forEach((c, i) => {
        c.h = max > 0 && c.value > 0 ? Math.max(6, Math.round((c.value / max) * 100)) : 0;
        c.side = i < 4 ? "-start" : i > out.length - 5 ? "-end" : "";
      });
      return out;
    },
    total() {
      return this.cols.reduce((n, c) => n + c.value, 0);
    },
    label() {
      return t("dx.vp.barsLabel", "Paid visits per day, {from} to {to}: {total} in all", {
        from: this.cols.length ? dxDayLabel(this.cols[0].date) : "",
        to: this.cols.length ? dxDayLabel(this.cols[this.cols.length - 1].date) : "",
        total: this.money(this.total),
      });
    },
  },
  methods: {
    t,
    money(v) {
      return dxMoney(v, this.currency);
    },
    dayLabel(d) {
      return dxDayLabel(d);
    },
  },
};
</script>
