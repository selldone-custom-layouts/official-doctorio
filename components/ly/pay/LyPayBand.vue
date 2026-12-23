<!--
  The order page's payment band (owner, 4 Dec 2026, Webino "Model A"): inside Selldone's Payment box, under the
  amount, one tinted chip (Awaiting payment / Not approved / Paid; TEST when the payment is not live) in place of
  Selldone's coloured chips, and, while the order waits for its payment, a band in the family tint: the gateway's
  line art, "Your <gateway> is still open" with the time left, Resume payment and a thin meter. Variants: the last
  two minutes, expired (Choose another way), the bank did not approve (Stripe's return, ?redirect_status=failed:
  Try again / Use another way), processing (no time, no button), received (Stripe's return, 6 s).
  Everything else Selldone shows in the box (the table, the bank-transfer receipt upload) stays.
  Placed by the order dashboards just before Selldone's payment widget; on mount it moves itself inside it.
-->
<template>
  <div :dir="rtl ? 'rtl' : 'ltr'" class="ly ly-pay-host">
    <p v-if="chip" class="ly-pay-chips">
      <span :class="['ly-pay-chip', chip.k]"><span aria-hidden="true" class="ly-pay-dot"></span>{{ chip.label }}</span>
      <span v-if="test" class="ly-pay-chip test">{{ t("at.pp.test", "TEST") }}</span>
    </p>
    <div v-if="band" :class="['ly-pay-band', band]" role="status">
      <span aria-hidden="true" class="ly-pay-ic"><ly-pay-art :kind="art" /></span>
      <span class="ly-pay-tx">
        <b>{{ title }}</b>
        <span v-if="sub" class="ly-pay-sub">
          <template v-if="band === 'fail' && decline"
            >{{ t("at.pb.lastTry", "Last try:") }} <i>{{ decline }}</i>
          </template>
          {{ sub }}<template v-if="showTime">
            <span class="ly-pay-tm">{{ leftText(item.left) }}</span>{{ subEnd }}</template
          >
        </span>
      </span>
      <span v-if="buttons.length" class="ly-pay-btns">
        <button v-for="b in buttons" :key="b.k" :class="['ly-pp-btn', { ghost: b.ghost }]" type="button" @click="b.go()">{{ b.label }}</button>
      </span>
      <span v-if="meter" aria-hidden="true" class="ly-pay-meter"><i :style="{ width: Math.round((item ? item.ratio : 0) * 100) + '%' }"></i></span>
    </div>
  </div>
</template>

<script>
import LyPayArt from "./LyPayArt.vue";
import { clock, gatewayKind, lastDecline, leftText, payItems, setFast, redirectStatus, useClock, WARN_SECONDS } from "./ly-pay";
import { isRtl } from "../../region-switcher/region";
import { t } from "../../kalio/i18n/kalio-i18n";

export default {
  name: "LyPayBand",
  components: { LyPayArt },
  props: { basket: { type: Object, required: true } },
  data: () => ({ okUntil: 0, decline: "" }),
  computed: {
    rtl() {
      return isRtl();
    },
    paid() {
      return this.basket?.status === "Payed";
    },
    pending() {
      return this.basket?.transactions_pending || [];
    },
    item() {
      return payItems(this.$store, this.$store.getters.getShop, clock.now).find((it) => Number(it.orderId) === Number(this.basket?.id)) || null;
    },
    tx() {
      return this.pending.find((x) => x && x.status === "RequireAction") || this.pending.find((x) => x && x.status === "Processing") || this.pending[0] || null;
    },
    gateway() {
      const code = this.item?.code || this.tx?.gateway_code || this.basket?.payment?.gateway_code;
      return (this.$store.getters.getShop?.gateways || []).find((g) => g && g.code === code) || null;
    },
    gname() {
      return this.gateway?.name || t("at.pb.payment", "payment");
    },
    redirect() {
      return redirectStatus(this.$route);
    },
    test() {
      if (this.basket?.payment && typeof this.basket.payment.livemode === "boolean") return !this.basket.payment.livemode;
      if (this.tx && typeof this.tx.livemode === "boolean") return !this.tx.livemode;
      return !!this.item?.test;
    },
    band() {
      if (this.paid) return this.redirect === "succeeded" && clock.now < this.okUntil ? "ok" : "";
      if (this.redirect === "failed" || this.tx?.status === "Canceled") return "fail";
      if (this.redirect === "processing" || this.tx?.status === "Processing" || this.item?.status === "Processing") return "proc";
      if (this.item) return this.item.left <= 0 ? "dead" : this.item.left <= WARN_SECONDS ? "warn" : "open";
      if (this.tx?.status === "RequireAction") return "open";
      return "";
    },
    chip() {
      if (this.paid) return { k: "paid", label: t("at.pb.paid", "Paid") };
      if (this.band === "fail") return { k: "bad", label: t("at.pb.notApproved", "Not approved") };
      if (this.band === "dead") return { k: "bad", label: t("at.pb.expired", "Expired") };
      if (this.band === "proc") return { k: "wait", label: t("at.pb.processing", "Processing") };
      if (this.band) return { k: "wait", label: t("at.pb.awaiting", "Awaiting payment") };
      return null;
    },
    art() {
      if (this.band === "ok") return "tick";
      if (this.band === "fail") return "cardx";
      if (this.band === "dead") return "clock";
      return gatewayKind(this.gateway);
    },
    title() {
      switch (this.band) {
        case "ok":
          return t("at.pp.ok", "Payment received");
        case "fail":
          return t("at.pb.fail", "Your bank didn’t approve the payment");
        case "proc":
          return t("at.pp.proc", "Payment processing");
        case "dead":
          return t("at.pp.dead", "This payment has expired");
        case "warn":
          return t("at.pp.warn", "Almost out of time");
        default:
          return t("at.pb.open", "Your {gateway} is still open", { gateway: this.gname.toLowerCase() });
      }
    },
    showTime() {
      return !!this.item && this.item.left > 0 && ["open", "warn", "fail"].includes(this.band);
    },
    sub() {
      switch (this.band) {
        case "ok":
          return t("at.pb.okP", "Thank you — this order is now paid.");
        case "proc":
          return t("at.pp.procP", "Your bank is moving it · we’ll email you");
        case "dead":
          return t("at.pb.deadP", "Choose another way to pay for this order.");
        case "fail":
          return this.showTime ? t("at.pb.retryFor", "You can retry for ") : t("at.pb.retry", "You can try again or use another way.");
        default:
          return this.showTime ? t("at.pb.finish", "Finish it within ") : t("at.pb.finish0", "Finish the payment to confirm the order.");
      }
    },
    subEnd() {
      return this.band === "fail" ? "." : t("at.pb.finishEnd", ", or the order goes back to unpaid.");
    },
    fast() {
      return (!!this.item && this.item.left > 0 && this.item.left < 3600) || this.band === "ok";
    },
    meter() {
      return !!this.item && ["open", "warn", "fail"].includes(this.band);
    },
    ref() {
      const code = this.item?.code || this.tx?.gateway_code || this.gateway?.code;
      const id = this.item?.id || this.tx?.id;
      return code && id ? { code, id } : null;
    },
    buttons() {
      const r = this.ref;
      if (!r) return [];
      const resume = () => this.TryToPayOrder(r.code, r.id, this.basket.id);
      const another = () => this.TryToPayOrder(r.code, r.id, this.basket.id, true);
      switch (this.band) {
        case "open":
        case "warn":
          return [{ k: "r", label: t("at.pp.resume", "Resume payment"), go: resume }];
        case "fail":
          return [
            { k: "r", label: t("at.pp.retry", "Try again"), go: resume },
            { k: "a", label: t("at.pb.another", "Use another way"), go: another, ghost: true },
          ];
        case "dead":
          return [{ k: "a", label: t("at.pp.another", "Choose another way"), go: another }];
        default:
          return [];
      }
    },
  },
  watch: {
    /* every second only while less than an hour is left */
    fast: {
      handler(on) {
        setFast(this, on);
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
  mounted() {
    this.place();
  },
  updated() {
    this.place();
  },
  beforeUnmount() {
    setFast(this, false);
    this.stopClock && this.stopClock();
  },
  methods: {
    t,
    leftText,
    /* into Selldone's Payment box (the next sibling), under its amount line */
    place() {
      const el = this.$el;
      if (!el || el.dataset.placed) return;
      const box = el.nextElementSibling;
      if (!box || !box.classList.contains("widget")) return;
      const anchor = box.querySelector(":scope > .text-start");
      if (anchor) anchor.after(el);
      else box.appendChild(el);
      el.dataset.placed = "1";
      box.classList.add("ly-pay-box");
    },
  },
};
</script>
