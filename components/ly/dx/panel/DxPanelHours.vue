<!--
  Doctorio – the specialist panel's "Hours and fee": the doctor's offer as Selldone keeps it.

  The vendor's inventory row of the visit (inventory.list): the fee (raw_price), whether the visit can be booked
  (enable), and the visit product's appointment settings (product.outputs: the week's hours, the time zone, the
  places per hour and whether a booking is approved by hand). Selldone lets a vendor change the hours only of a
  product the vendor owns: for such a visit the page is the editor (DxPanelHoursEdit: the week as "from … to …",
  breaks, patients per hour, days off); for a visit that belongs to the directory it shows the hours and says who
  changes them.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.n.hours", "Hours and fee") }}</h1>
        <p>{{ t("dx.vp.hoursSub", "What patients can book with you.") }}</p>
      </div>
      <span v-if="unsaved.on && unsaved.what === 'hours'" class="dxp-tag -lg -new" role="status">{{ t("dx.vp.notSaved", "Not saved") }}</span>
    </header>

    <p v-if="loading && !offers.length" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
    <div v-else-if="!rows.length" class="dxp-card">
      <p class="dxp-empty">{{ t("dx.vp.noOffer", "No visit is set up on this profile yet. Doctorio adds it for you.") }}</p>
    </div>

    <template v-for="o in rows" v-else :key="o.id">
      <!-- the doctor's own visit: the week is theirs to set -->
      <dx-panel-hours-edit v-if="o.own" :outputs="o.outputs" :product-id="o.productId" :vendor-id="vendorId" @saved="$emit('saved')" />

    <div v-else class="dxp-cols">
      <section class="dxp-card">
        <h2>
          <span>{{ t("dx.vp.weekHours", "Your week") }}</span><small v-if="o.timezone" class="dxp-muted">{{ t("dx.vp.tz", "Times in {timezone}", { timezone: o.timezone }) }}</small>
        </h2>
        <table class="dxp-week">
          <tbody>
            <tr v-for="d in o.week" :key="d.day" :class="{ '-off': !d.count }">
              <th scope="row">{{ dayWord(d.day) }}</th>
              <td>{{ d.count ? d.hours : t("dx.vp.closed", "Closed") }}</td>
              <td class="dxp-week-n">{{ d.count ? t("dx.vp.hoursN", { one: "1 hour", other: "{n} hours" }, { n: d.count }) : "" }}</td>
            </tr>
          </tbody>
        </table>
        <p class="dxp-muted -small">{{ t("dx.vp.hoursWho", "Doctorio keeps the visit's hours. To change a day, an hour or to take days off, write to Doctorio.") }}</p>
      </section>

      <div class="dxp-stack">
        <section class="dxp-card">
          <h2>{{ t("dx.vp.visit", "Visit") }}</h2>
          <dl class="dxp-dl -tight">
            <dt>{{ t("dx.vp.fee", "Fee") }}</dt>
            <dd class="money">{{ o.fee }}</dd>
            <template v-if="o.deposit">
              <dt>{{ t("dx.vp.deposit", "Paid at booking") }}</dt>
              <dd class="money">{{ o.deposit }}</dd>
            </template>
            <dt>{{ t("dx.vp.payHow", "Payment") }}</dt>
            <dd>{{ o.agreed ? t("dx.vp.payClinic", "At the clinic") : o.deposit ? t("dx.vp.payDeposit", "A deposit online, the rest at the clinic") : t("dx.vp.payOnline", "Online at booking") }}</dd>
            <dt>{{ t("dx.vp.perHour", "Patients per hour") }}</dt>
            <dd>{{ o.places }}</dd>
            <dt>{{ t("dx.vp.approval", "New bookings") }}</dt>
            <dd>{{ o.manual ? t("dx.vp.approvalManual", "Wait for your confirmation") : t("dx.vp.approvalAuto", "Take the hour at once") }}</dd>
            <dt>{{ t("dx.vp.bookable", "Open for booking") }}</dt>
            <dd>
              <span :class="['dxp-tag', o.enable ? '-progress' : '-declined']">{{ o.enable ? t("dx.vp.yes", "Yes") : t("dx.vp.no", "No") }}</span>
            </dd>
          </dl>
        </section>
        <section class="dxp-card">
          <h2>{{ t("dx.vp.more2", "More settings") }}</h2>
          <p class="dxp-muted">{{ t("dx.vp.moreText", "Team members, documents and the rest of your vendor account are in Selldone's own vendor panel.") }}</p>
          <a :href="selldonePanel" class="dxp-btn -line" rel="noopener" target="_blank"><ly-icon name="link" />{{ t("dx.vp.fullPanel2", "More settings on Selldone") }}</a>
        </section>
      </div>
    </div>

      <!-- the fee of the doctor's own visit, under the editor -->
      <section v-if="o.own" class="dxp-card dxp-hfee">
        <h2>{{ t("dx.vp.visit", "Visit") }}</h2>
        <dl class="dxp-dl -tight">
          <dt>{{ t("dx.vp.fee", "Fee") }}</dt>
          <dd class="money">{{ o.fee }}</dd>
          <dt>{{ t("dx.vp.payHow", "Payment") }}</dt>
          <dd>{{ o.agreed ? t("dx.vp.payClinic", "At the clinic") : o.deposit ? t("dx.vp.payDeposit", "A deposit online, the rest at the clinic") : t("dx.vp.payOnline", "Online at booking") }}</dd>
          <dt>{{ t("dx.vp.bookable", "Open for booking") }}</dt>
          <dd>
            <span :class="['dxp-tag', o.enable ? '-progress' : '-declined']">{{ o.enable ? t("dx.vp.yes", "Yes") : t("dx.vp.no", "No") }}</span>
          </dd>
        </dl>
      </section>
    </template>
  </div>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import DxPanelHoursEdit from "./DxPanelHoursEdit.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxMoney } from "../dx-data";
import { dayWord, weekRows } from "./dx-panel-data";
import { panelUnsaved } from "./dx-panel-unsaved";

export default {
  name: "DxPanelHours",
  components: { LyIcon, DxPanelHoursEdit },
  props: {
    vendorId: { type: [Number, String], default: "" },
    offers: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    selldonePanel: { type: String, default: "" },
  },
  emits: ["saved"],
  data() {
    return { unsaved: panelUnsaved };
  },
  computed: {
    rows() {
      return this.offers
        .filter((o) => o?.product)
        .map((o) => {
          const out = o.product.outputs && o.product.outputs.type === "APPOINTMENT" ? o.product.outputs : null;
          return {
            id: o.id,
            /* the visit is the doctor's own product (the frame asks Selldone): the hours can be set here */
            own: !!o.own && !!out,
            productId: o.product.id || o.product_id,
            outputs: out,
            fee: dxMoney(o.raw_price, o.currency),
            agreed: o.product.pricing === "AGREEMENT",
            /* a visit paid online may take only a part at booking (the offer's price under the fee) */
            deposit: o.product.pricing !== "AGREEMENT" && Number(o.price) > 0 && Number(o.price) < Number(o.raw_price) ? dxMoney(o.price, o.currency) : "",
            enable: !!o.enable,
            timezone: out?.timezone || "",
            places: Math.max(1, Number(out?.capacity?.hourly) || 1),
            manual: out?.capacity?.approval === "manual",
            week: weekRows(out),
          };
        });
    },
  },
  methods: { t, dayWord },
};
</script>
