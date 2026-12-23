<!--
  The pending-payment pill (owner, 4 Dec 2026, Webino "Model A"): in place of Selldone's orange circle, a pill at
  the bottom-left (bottom-right in Arabic; full width on phones) for every payment still open in Selldone's own
  gateway queue: a ring in the theme colour with the time left and the gateway's line art, "Payment open · mm:ss
  left", the gateway's name (and the amount and order code only when the queue item carries them), Resume payment
  (Selldone's TryToPayOrder, as the circle's click) and × to collapse it to the ring and the time. The last two
  minutes warn; at 0 it says the payment expired and offers another way (force reset). Two or more: one pill with
  the count and the nearest end, opening a list. Stripe's return (?redirect_status=…): failed, processing,
  succeeded (6 s). Never on an order page: the Payment box's band says it there (LyPayBand).
-->
<template>
  <div v-if="shown" :class="['ly', 'ly-pp-wrap', { rtl }]" :dir="rtl ? 'rtl' : 'ltr'">
    <!-- several open: the list above the pill -->
    <div v-if="many && listOpen" :id="listId" class="ly-pp-list" role="region" :aria-label="t('at.pp.listAria', 'Open payments')">
      <div v-for="it in live" :key="it.id" :class="['ly-pp-it', stateOf(it)]">
        <span :style="ringStyle(it)" aria-hidden="true" class="ly-pp-ring sm"><ly-pay-art :kind="kindOf(it)" /></span>
        <span class="ly-pp-grow">
          <span class="ly-pp-l1">{{ line2(it, true) || it.gateway.name }}</span>
          <span class="ly-pp-l2"
            ><template v-if="line2(it, true)">{{ it.gateway.name }} · </template><span class="ly-pp-tm">{{ leftText(it.left) }}</span> {{ t("at.pp.left", "left") }}</span
          >
        </span>
        <button class="ly-pp-btn sm" type="button" @click="resume(it)">{{ t("at.pp.resumeShort", "Resume") }}</button>
      </div>
    </div>

    <!-- succeeded (Stripe's return): 6 s -->
    <div v-if="okShow" class="ly-pp ok" role="status">
      <span aria-hidden="true" class="ly-pp-ring"><ly-pay-art kind="tick" /></span>
      <span class="ly-pp-txt"
        ><span class="ly-pp-l1">{{ t("at.pp.ok", "Payment received") }}</span
        ><span class="ly-pp-l2">{{ t("at.pp.okP", "Your order is now paid") }}</span></span
      >
    </div>

    <!-- several open: one pill -->
    <div v-else-if="many" class="ly-pp" :class="{ warn: first.left <= WARN }">
      <span :style="ringStyle(first)" aria-hidden="true" class="ly-pp-ring"><ly-pay-art kind="list" /></span>
      <span class="ly-pp-txt"
        ><span class="ly-pp-l1">{{ t("at.pp.many", "{n} payments open", { n: live.length }) }}</span
        ><span class="ly-pp-l2">{{ t("at.pp.next", "Next ends in") }} <span class="ly-pp-tm">{{ leftText(first.left) }}</span></span></span
      >
      <button :aria-controls="listId" :aria-expanded="listOpen ? 'true' : 'false'" :aria-label="listOpen ? t('at.pp.closeList', 'Close the list') : t('at.pp.openList', 'Show the open payments')" class="ly-pp-x" type="button" @click="listOpen = !listOpen">
        <ly-icon :name="listOpen ? 'down' : 'up'" />
      </button>
    </div>

    <!-- one -->
    <template v-else-if="one">
      <button
        v-if="mini"
        :aria-label="t('at.pp.miniAria', 'Payment open, {time} left. Show it', { time: leftWords(one.left) })"
        :class="['ly-pp', 'mini', stateOf(one)]"
        type="button"
        @click="setMini(false)"
      >
        <span :style="ringStyle(one)" aria-hidden="true" class="ly-pp-ring"><ly-pay-art :kind="kindOf(one)" /></span>
        <span class="ly-pp-tm">{{ one.left ? leftText(one.left) : "00:00" }}</span>
      </button>
      <div v-else :class="['ly-pp', stateOf(one)]">
        <span :class="['ly-pp-ring', { spin: state === 'proc' }]" :style="ringStyle(one)" aria-hidden="true"><ly-pay-art :kind="state === 'fail' ? 'cardx' : state === 'dead' ? 'clock' : kindOf(one)" /></span>
        <span class="ly-pp-txt">
          <span class="ly-pp-l1">
            <template v-if="state === 'dead'">{{ t("at.pp.dead", "This payment has expired") }}</template>
            <template v-else-if="state === 'fail'">{{ t("at.pp.fail", "Your bank didn’t approve it") }}</template>
            <template v-else-if="state === 'proc'">{{ t("at.pp.proc", "Payment processing") }}</template>
            <template v-else-if="state === 'warn'"
              >{{ t("at.pp.warn", "Almost out of time") }} · <span class="ly-pp-tm">{{ leftText(one.left) }}</span></template
            >
            <template v-else
              >{{ kindOf(one) === "card" ? t("at.pp.openCard", "Card payment open") : t("at.pp.open", "Payment open") }} · <span class="ly-pp-tm">{{ leftText(one.left) }}</span>
              {{ " " }}<span class="ly-pp-lft">{{ t("at.pp.left", "left") }}</span></template
            >
            <em v-if="one.test" class="ly-pp-test">{{ t("at.pp.test", "TEST") }}</em>
          </span>
          <span class="ly-pp-l2">
            <template v-if="state === 'fail'"
              >{{ decline || t("at.pp.declined", "Card was declined") }} · <span class="ly-pp-tm">{{ leftText(one.left) }}</span> {{ t("at.pp.toRetry", "left to retry") }}</template
            >
            <template v-else-if="state === 'proc'">{{ t("at.pp.procP", "Your bank is moving it · we’ll email you") }}</template>
            <template v-else>{{ line2(one) }}</template>
          </span>
        </span>
        <template v-if="state === 'dead'">
          <button class="ly-pp-btn ghost" type="button" @click="another(one)">{{ t("at.pp.another", "Choose another way") }}</button>
          <button :aria-label="t('at.pp.dismiss', 'Dismiss')" class="ly-pp-x" type="button" @click="dismiss(one)"><ly-icon name="close" /></button>
        </template>
        <template v-else-if="state === 'fail'">
          <button class="ly-pp-btn" type="button" @click="resume(one)">{{ t("at.pp.retry", "Try again") }}</button>
          <button class="ly-pp-btn ghost" type="button" @click="another(one)">{{ t("at.pp.anotherCard", "Another card") }}</button>
        </template>
        <template v-else-if="state === 'proc'">
          <button :aria-label="t('at.pp.hide', 'Hide')" class="ly-pp-x" type="button" @click="setMini(true)"><ly-icon name="close" /></button>
        </template>
        <template v-else>
          <button class="ly-pp-btn" type="button" @click="resume(one)">
            <span class="ly-pp-full">{{ t("at.pp.resume", "Resume payment") }}</span><span class="ly-pp-short">{{ t("at.pp.resumeShort", "Resume") }}</span>
          </button>
          <button :aria-label="t('at.pp.minimise', 'Minimise')" class="ly-pp-x" type="button" @click="setMini(true)"><ly-icon name="close" /></button>
        </template>
      </div>
    </template>

    <!-- said once, when a payment first shows (never every second) -->
    <span class="ly-sr" aria-live="polite" role="status">{{ announce }}</span>
  </div>
</template>

<script>
import LyIcon from "../LyIcon.vue";
import LyPayArt from "./LyPayArt.vue";
import { clock, gatewayKind, lastDecline, leftText, leftWords, onOrderPage, payItems, redirectStatus, remember, remembered, setFast, useClock, WARN_SECONDS } from "./ly-pay";
import { isRtl } from "../../region-switcher/region";
import { money } from "../ly";
import { t } from "../../kalio/i18n/kalio-i18n";

export default {
  name: "LyPendingPay",
  components: { LyIcon, LyPayArt },
  data: () => ({ WARN: WARN_SECONDS, listOpen: false, listId: "ly-pp-list", seen: {}, announce: "", okUntil: 0, flags: 0, decline: "" }),
  computed: {
    rtl() {
      return isRtl();
    },
    all() {
      void this.flags;
      return payItems(this.$store, this.$store.getters.getShop, clock.now);
    },
    /* open ones, and the ones that ran out while this tab watched them (until dismissed) */
    live() {
      return this.all.filter((it) => !remembered("gone", it.id) && (it.left > 0 || this.seen[it.id]));
    },
    open() {
      return this.live.filter((it) => it.left > 0);
    },
    many() {
      return this.open.length >= 2;
    },
    one() {
      return this.many ? null : this.open[0] || this.live[0] || null;
    },
    first() {
      return this.open[0];
    },
    redirect() {
      return redirectStatus(this.$route);
    },
    okShow() {
      return this.redirect === "succeeded" && clock.now < this.okUntil;
    },
    state() {
      const it = this.one;
      if (!it) return "";
      return this.stateOf(it);
    },
    mini() {
      void this.flags;
      return !!this.one && remembered("min", this.one.id) && !["dead", "fail"].includes(this.state);
    },
    fast() {
      return this.live.some((it) => it.left > 0 && it.left < 3600) || this.okShow;
    },
    shown() {
      if (onOrderPage(this.$route)) return false;
      return this.okShow || this.many || !!this.one;
    },
  },
  watch: {
    /* a new payment: said once, and remembered as seen (so its end shows as expired, not as nothing) */
    open: {
      handler(list) {
        for (const it of list) {
          if (!this.seen[it.id]) {
            this.seen = { ...this.seen, [it.id]: true };
            this.announce = t("at.pp.announce", "Payment open with {gateway}, {time} left.", { gateway: it.gateway.name, time: leftWords(it.left) });
          }
        }
      },
      immediate: true,
    },
    /* every second only while a payment has less than an hour left */
    fast: {
      handler(on) {
        setFast(this, on);
      },
      immediate: true,
    },
    shown: {
      handler(on) {
        document.documentElement.classList.toggle("ly-pp-on", !!on);
      },
      immediate: true,
    },
    redirect: {
      handler(v) {
        if (v === "succeeded") this.okUntil = Date.now() + 6000;
        if (v === "failed") this.$nextTick(() => (this.decline = lastDecline()));
      },
      immediate: true,
    },
  },
  created() {
    this.stopClock = useClock();
  },
  beforeUnmount() {
    setFast(this, false);
    this.stopClock && this.stopClock();
    document.documentElement.classList.remove("ly-pp-on");
  },
  methods: {
    t,
    leftText,
    leftWords,
    kindOf(it) {
      return gatewayKind(it.gateway);
    },
    stateOf(it) {
      if (it.left <= 0) return "dead";
      if (this.redirect === "failed") return "fail";
      if (this.redirect === "processing" || it.status === "Processing") return "proc";
      if (it.left <= WARN_SECONDS) return "warn";
      return "open";
    },
    ringStyle(it) {
      return { "--p": it ? (it.left > 0 ? it.ratio : 0) : 1 };
    },
    line2(it, short = false) {
      const parts = short ? [] : [it.gateway.name];
      if (it.amount != null) parts.push(money(it.amount));
      if (it.orderCode) parts.push(t("at.pp.order", "Order {code}", { code: it.orderCode }));
      return parts.join(" · ");
    },
    resume(it) {
      this.TryToPayOrder(it.code, it.id, it.orderId);
    },
    another(it) {
      remember("gone", it.id, true);
      this.flags++;
      this.TryToPayOrder(it.code, it.id, it.orderId, true);
    },
    dismiss(it) {
      remember("gone", it.id, true);
      this.flags++;
    },
    setMini(on) {
      if (!this.one) return;
      remember("min", this.one.id, on);
      this.flags++;
    },
  },
};
</script>
