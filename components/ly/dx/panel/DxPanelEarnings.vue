<!--
  Doctorio – the specialist panel's earnings: the vendor's wallet on the marketplace.

  The balance of each wallet account (vendor.accounts), the last 30 days against the 30 before (the vendor
  dashboard's performance: sales per currency, paid visits per day), the wallet's ledger (accounts' transactions:
  an order's credit, a payout's debit) and the payouts Doctorio has made (payments.list). A payout is made by the
  marketplace: Selldone's Vendor API has no request for one, so there is no button for it.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.n.earnings", "Earnings") }}</h1>
        <p>{{ period }}</p>
      </div>
    </header>

    <section :aria-label="t('dx.vp.numbers', 'In numbers')" class="dxp-stats">
      <div class="dxp-stat -hl">
        <span>{{ t("dx.vp.s.wallet", "Wallet") }}</span>
        <b class="money">{{ walletText }}</b>
        <small>{{ accounts.length ? t("dx.vp.e.walletSub", "held for you by Doctorio") : t("dx.vp.s.walletNone", "opens with your first paid visit") }}</small>
      </div>
      <div class="dxp-stat">
        <span>{{ t("dx.vp.e.sales", "Paid visits, 30 days") }}</span>
        <b class="money">{{ salesText }}</b>
        <small>{{ t("dx.vp.e.before", "{amount} in the 30 days before", { amount: previousText }) }}</small>
      </div>
      <div class="dxp-stat">
        <span>{{ t("dx.vp.e.count", "Visits paid") }}</span>
        <b>{{ paidCount }}</b>
        <small>{{ t("dx.vp.e.countBefore", "{n} in the 30 days before", { n: previousCount }) }}</small>
      </div>
      <div class="dxp-stat">
        <span>{{ t("dx.vp.e.paidOut", "Paid out to you") }}</span>
        <b class="money">{{ payoutText }}</b>
        <small>{{ t("dx.vp.e.paidOutSub", "in these 30 days") }}</small>
      </div>
    </section>

    <div class="dxp-cols">
      <div class="dxp-stack">
        <section class="dxp-card">
          <h2>{{ t("dx.vp.e.perDay", "Paid visits per day") }}</h2>
          <dx-panel-bars :days="chart" />
        </section>

        <section class="dxp-card">
          <h2>{{ t("dx.vp.e.ledger", "Wallet history") }}</h2>
          <p v-if="ledgerLoading || (loading && !data)" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
          <p v-else-if="!ledger.length" class="dxp-muted">{{ t("dx.vp.e.ledgerNone", "No money has moved yet.") }}</p>
          <table v-else class="dxp-table">
            <thead>
              <tr>
                <th scope="col">{{ t("dx.vp.e.when", "Date") }}</th>
                <th scope="col">{{ t("dx.vp.e.what", "What") }}</th>
                <th class="dxp-num" scope="col">{{ t("dx.vp.e.amount", "Amount") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="r in ledger" :key="r.id">
                <td>{{ stamp(r.created_at) }}</td>
                <td>
                  <router-link v-if="r.vendor_order_id" :to="'/panel/bookings/' + r.vendor_order_id">{{ t("dx.vp.e.booking", "Booking {id}", { id: String(r.vendor_order_id) }) }}</router-link>
                  <template v-else>{{ sourceWord(r.source) }}</template>
                </td>
                <td class="dxp-num money">{{ dxMoney(r.amount, r.currency) }}</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>

      <div class="dxp-stack">
        <section class="dxp-card">
          <h2>{{ t("dx.vp.e.payouts", "Payouts") }}</h2>
          <p v-if="!payouts.length" class="dxp-muted">{{ t("dx.vp.e.payoutsNone", "Doctorio has not paid out to you yet.") }}</p>
          <ul v-else class="dxp-rows">
            <li v-for="p in payouts" :key="p.id">
              <div>
                <b class="money">{{ dxMoney(p.amount != null ? p.amount : p.price, p.currency) }}</b
                ><span>{{ stamp(p.payment_at || p.created_at) }}<template v-if="p.status"> · {{ p.status }}</template></span>
              </div>
            </li>
          </ul>
          <p class="dxp-muted -small">{{ t("dx.vp.e.payoutsNote", "Doctorio pays out your wallet. There is nothing to request here.") }}</p>
        </section>

        <section v-for="b in balances" :key="b.currency" class="dxp-card">
          <h2>{{ t("dx.vp.e.moves", "These 30 days, {currency}", { currency: b.currency }) }}</h2>
          <dl class="dxp-dl -tight">
            <dt>{{ t("dx.vp.e.opening", "At the start") }}</dt>
            <dd class="money">{{ dxMoney(b.opening_balance, b.currency) }}</dd>
            <dt>{{ t("dx.vp.e.credits", "From visits") }}</dt>
            <dd class="money">{{ dxMoney(b.order_credits, b.currency) }}</dd>
            <dt>{{ t("dx.vp.e.debits", "Paid out") }}</dt>
            <dd class="money">{{ dxMoney(b.payout_debits, b.currency) }}</dd>
            <dt>{{ t("dx.vp.e.closing", "Now") }}</dt>
            <dd class="money"><b>{{ dxMoney(b.closing_balance, b.currency) }}</b></dd>
          </dl>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import DxPanelBars from "./DxPanelBars.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { dxDayLabel, dxMoney } from "../dx-data";
import { listPayouts, listTransactions } from "./dx-panel-api";
import { stamp } from "./dx-panel-data";

export default {
  name: "DxPanelEarnings",
  components: { DxPanelBars },
  props: {
    data: { type: Object, default: null },
    loading: { type: Boolean, default: false },
    vendorId: { type: [Number, String], required: true },
  },
  data() {
    return { ledger: [], ledgerLoading: true, payouts: [], run: 0 };
  },
  computed: {
    accounts() {
      return Array.isArray(this.data?.vendor?.accounts) ? this.data.vendor.accounts : [];
    },
    overview() {
      return this.data?.performance?.overview || {};
    },
    sales() {
      return Array.isArray(this.overview.sales?.currencies) ? this.overview.sales.currencies : [];
    },
    balances() {
      return Array.isArray(this.overview.wallet?.balances) ? this.overview.wallet.balances : [];
    },
    currency() {
      return this.accounts[0]?.currency || this.sales[0]?.currency || "USD";
    },
    walletText() {
      return this.accounts.length ? this.accounts.map((a) => dxMoney(a.balance, a.currency)).join(" · ") : dxMoney(0, this.currency);
    },
    salesText() {
      return this.sales.length ? this.sales.map((s) => dxMoney(s.sales, s.currency)).join(" · ") : dxMoney(0, this.currency);
    },
    previousText() {
      return this.sales.length ? this.sales.map((s) => dxMoney(s.previous_sales, s.currency)).join(" · ") : dxMoney(0, this.currency);
    },
    paidCount() {
      return this.sales.reduce((n, s) => n + (Number(s.orders) || 0), 0);
    },
    previousCount() {
      return this.sales.reduce((n, s) => n + (Number(s.previous_orders) || 0), 0);
    },
    payoutText() {
      return this.balances.length ? this.balances.map((b) => dxMoney(b.payout_debits, b.currency)).join(" · ") : dxMoney(0, this.currency);
    },
    chart() {
      const a = this.data?.performance?.analytics;
      return { start: a?.start_date || "", end: a?.end_date || "", values: Array.isArray(a?.daily_values) ? a.daily_values : [] };
    },
    period() {
      const p = this.overview.period;
      return p?.start_date && p?.end_date ? t("dx.vp.e.period", "{from} to {to}", { from: dxDayLabel(p.start_date), to: dxDayLabel(p.end_date) }) : t("dx.vp.last30", "Last 30 days");
    },
    accountKey() {
      return this.accounts.map((a) => a.id).join(",");
    },
  },
  watch: {
    accountKey: { immediate: true, handler: "loadLedger" },
    vendorId: { immediate: true, handler: "loadPayouts" },
  },
  methods: {
    t,
    dxMoney,
    stamp,
    sourceWord(source) {
      if (source === "ORDER") return t("dx.vp.e.srcOrder", "A booking");
      return String(source || "")
        .toLowerCase()
        .replace(/[-_]/g, " ")
        .replace(/^./, (c) => c.toUpperCase());
    },
    async loadLedger() {
      const run = ++this.run;
      this.ledgerLoading = true;
      const lists = await Promise.allSettled(this.accounts.map((a) => listTransactions(this.vendorId, a.id)));
      if (run !== this.run) return;
      this.ledger = lists
        .flatMap((l) => (l.status === "fulfilled" ? l.value : []))
        .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
      this.ledgerLoading = false;
    },
    async loadPayouts() {
      try {
        this.payouts = await listPayouts(this.vendorId);
      } catch (e) {
        this.payouts = [];
      }
    },
  },
};
</script>
