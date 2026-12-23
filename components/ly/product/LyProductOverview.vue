<!--
  The top of the product page (design/product-b.html,
  src/pages-product.js productRender()): the gallery on the left (the pastry
  on its plate with the −25% roundel, one row of thumbnails: Selldone's own
  photos of the product); the buy column on the right, which stays in view
  while the page scrolls: the collection, the name, "Per <unit> · No
  reviews yet" (the reviews' count once there are some; never stars without
  reviews), the price with the struck was-price and "Save $x · n%", the
  deal's own clock only when the deal has a real end date (Selldone's rule),
  the stock, the options (only when the product has real variants: tiles
  with their own photo, the chosen one ringed inside and tinted, no tick;
  Selldone's own picker in the same dress when the variants differ in more
  than one way), "Add to bag" (then − n + in place) beside Compare, and the
  shop's delivery, pickup and payment lines with their icons on one edge.

  On a phone, once the Add box has scrolled away, a buy bar at the foot.

  Every behaviour is Selldone's SProductOverview (through Kalio's): the
  chosen variant, the store, the basket line. A product that needs more than
  a count (a service, a valuation form, extra pricing, a subscription) keeps
  Selldone's own buy section here.
-->
<template>
  <section :aria-label="$product.title" class="pd dx-pd">
    <div class="wrap dx-pd-in">
      <div class="dx-pd-main">
        <!-- who: the portrait, the name, the pro's own line and facts -->
        <header class="dx-box dx-pd-head">
          <div class="dx-pd-av">
            <img v-if="photos[0]" :alt="$product.title" :src="photos[0].src" decoding="async" height="240" loading="eager" width="240" />
          </div>
          <div class="dx-pd-id">
            <router-link v-if="cat" :to="catTo(cat)" class="dx-pd-cat"><bdi>{{ catName }}</bdi></router-link>
            <h1 class="pd-h dx-pd-h">{{ $product.title }}</h1>
            <p v-if="proLine" class="dx-pd-line"><bdi>{{ proLine }}</bdi></p>
            <ul v-if="proFacts.length" class="dx-pd-facts">
              <li v-for="f in proFacts" :key="f[0]"><span>{{ f[0] }}</span><b><bdi>{{ f[1] }}</bdi></b></li>
            </ul>
            <a v-if="rated" class="pd-rv dx-pd-rv" href="#tabs" @click.prevent="goReviews">{{ reviewsWord }}</a>
          </div>
        </header>

        <!-- the pro's own words (the marketplace vendor's text) -->
        <section v-if="vendorText" class="dx-box dx-pd-about">
          <h2 class="dx-pd-t">{{ t("dx.pd.about", "About") }}</h2>
          <p data-shop-text><bdi>{{ vendorText }}</bdi></p>
        </section>

        <!-- work photos: the product's other photos -->
        <ul v-if="photos.length > 1" :aria-label="t('ly.pd.photos', 'Photos')" :class="['dx-pd-work', 'n' + Math.min(photos.length - 1, 4)]">
          <li v-for="ph in photos.slice(1, 5)" :key="ph.src"><img :alt="ph.alt" :src="ph.src" decoding="async" loading="lazy" /></li>
        </ul>

        <!-- services and prices: the product's options, one row each -->
        <section v-if="tiles.length" class="dx-box dx-pd-svc">
          <h2 id="dx-svc-h" class="dx-pd-t">{{ t("dx.pd.services", "Services and prices") }}</h2>
          <div aria-labelledby="dx-svc-h" class="dx-svc-g" role="radiogroup">
            <button
              v-for="tl in tiles"
              :key="tl.v.id"
              :aria-checked="current_variant && current_variant.id === tl.v.id ? 'true' : 'false'"
              :class="['dx-svc', { '-out': !(tl.v.quantity > 0) }]"
              role="radio"
              type="button"
              @click="current_variant = tl.v"
            >
              <span class="dx-svc-n"><bdi>{{ tl.label }}</bdi></span>
              <span v-if="tl.price !== null" class="dx-svc-p money">{{ money(tl.price) }}</span>
              <span aria-hidden="true" class="dx-svc-b">{{ current_variant && current_variant.id === tl.v.id ? t("dx.pd.selected", "Selected") : t("dx.pd.select", "Select") }}</span>
            </button>
          </div>
        </section>
        <div v-else-if="product_variants.length" class="dx-box opts ly-sd-variants">
          <s-product-section-variants
            v-model:current-variant="current_variant"
            v-model:filter="filter"
            v-model:selection-values="selection_values"
          ></s-product-section-variants>
        </div>

        <slot />
      </div>

      <!-- reserve: the chosen service, the calendar, the price, the button -->
      <aside id="book" :aria-label="t('dx.pd.bookAria', 'Book this service')" class="dx-box dx-pd-book pd-buy">
        <div class="dx-book-hd">
          <h2 class="dx-pd-t">{{ isBooking ? t("dx.pd.reserve", "Reserve a date") : isAppointment ? t("dx.pd.pickTime", "Choose a day and time") : t("dx.pd.order", "Book this service") }}</h2>
        </div>

        <div v-if="currentLabel" class="dx-book-sel">
          <span>{{ t("dx.card.service", "Service") }}</span>
          <b><bdi>{{ currentLabel }}</bdi></b>
        </div>

        <div v-if="isSubscription" class="opts ly-sd-sub">
          <s-subscription-price-select
            v-model="selected_subscription_price"
            :disabled="!$product.quantity"
            :subscription-prices="subscription_prices"
            return-object
          ></s-subscription-price-select>
        </div>

        <div class="ly-sd-more dx-book-form">
          <s-product-section-service ref="dxSvc" v-model:preferences="preferences"></s-product-section-service>
          <s-product-section-valuation
            v-if="preferences && preferences.valuation"
            :correspondingBasketItem="corresponding_basket_item"
            :current-variant="current_variant"
            :preferences="preferences"
          ></s-product-section-valuation>
          <s-product-section-extra-pricings
            :current-variant="current_variant"
            :preferences="preferences"
            :quantity="corresponding_basket_item?.count"
            :selected-vendor-product="selected_vendor_product"
            @select="(val) => $refs.buy_section?.triggerBuyButton(val.min)"
          ></s-product-section-extra-pricings>
        </div>

        <div v-if="!isSubscription" class="dx-book-sum">
          <div v-if="currentLabel" class="dx-book-row"><span><bdi>{{ currentLabel }}</bdi></span><span class="money">{{ money(pv.now) }}</span></div>
          <div class="dx-book-row -total">
            <span>{{ t("ly.card.per", "Per {unit}", { unit }) }}</span>
            <span class="pd-price"><s v-if="pv.was" class="was money">{{ money(pv.was) }}</s><span class="now money">{{ money(pv.now) }}</span></span>
          </div>
          <p v-if="dealEndsAt" class="pd-stock ly-pd-deal"><ly-icon name="clock" />{{ t("ly.pd.dealEnds", "Deal ends in") }}{{ " " }}<bakini-deal-clock :end="dealEndsAt" mode="bare" /></p>
        </div>
        <s-product-section-tax></s-product-section-tax>

        <p v-if="stock <= 0" class="pd-stock out"><span aria-hidden="true" class="dot"></span>{{ t("dx.pd.unavailable", "Not available to book right now") }}</p>
        <p v-else-if="!isService && stock <= 5" class="pd-stock low"><span aria-hidden="true" class="dot"></span>{{ t("ly.card.onlyLeftCap", "Only {n} left", { n: stock }) }}</p>

        <p v-if="dxNeedTime && isAppointment && !dxHasTime" class="pd-stock out" role="alert"><span aria-hidden="true" class="dot"></span>{{ t("dx.pd.needTime", "Choose a day and an hour for the visit first") }}</p>

        <div id="pd-acts" ref="add" class="pd-acts dx-book-acts">
          <div class="pd-add">
            <ly-pd-add v-if="simple" :needs-choice="needsChoice" :product="$product" :variant="current_variant" />
            <s-product-section-buy-button
              v-else
              ref="buy_section"
              :can-buy="canBuy"
              :current-variant="current_variant"
              :hss-sticky-but-button="false"
              :preferences="preferences"
              :quick-buy-mode="quickBuyMode"
              :selected-subscription-price="selected_subscription_price"
              :selected-vendor-product="selected_vendor_product"
              class="ly-sd-buy"
            ></s-product-section-buy-button>
          </div>
        </div>

        <p v-if="payLine" class="dx-book-note"><ly-icon name="cash" />{{ payLine }}</p>
        <p v-if="vendorName && vendorName !== $product.title" class="dx-book-note"><ly-icon name="user" />{{ t("dx.pd.soldBy", "Provided by {name}", { name: vendorName }) }}</p>
      </aside>
    </div>

    <!-- The phone's buy bar, once the Add box has scrolled away. -->
    <teleport to="body">
      <div class="ly ly-layers">
        <div :aria-hidden="barOn ? undefined : 'true'" :class="['buybar', { on: barOn }]">
          <div class="wrap bb-in">
            <span class="bb-pl"><img v-if="photos[0]" :src="photos[0].thumb" alt="" /></span>
            <span class="bb-tx"
              ><b>{{ $product.title }}</b
              ><span
                ><span class="now money">{{ money(pv.now) }}</span><template v-if="pv.was">{{ " " }}<s class="was money">{{ money(pv.was) }}</s></template></span
              ></span
            >
            <div class="bb-a">
              <ly-pd-add v-if="simple" :needs-choice="needsChoice" :product="$product" :variant="current_variant" />
              <button v-else class="btn sm" type="button" @click="toAdd">{{ isBooking ? t("dx.pd.reserveBtn", "Reserve") : t("ly.add.add", "Add to bag") }}</button>
            </div>
          </div>
        </div>
      </div>
    </teleport>
  </section>
</template>

<script>
import KalioProductOverview from "../../kalio/product/KalioProductOverview.vue";
import BakiniDealClock from "../../bakini/BakiniDealClock.vue";
import LyIcon from "../LyIcon.vue";
import LyIcLine from "../ui/LyIcLine.vue";
import LyPdAdd from "./LyPdAdd.vue";
import { catOf, catTitle, catTo, ly, money, payName, priceView, shopFacts, unitOf } from "../ly";
import { lineOf, specOf } from "../dx/dx";
import { deliveryLines, galleryOf, isEnglish, plural } from "./pd";
import { colourName, dealEnd, moneyOf, swatchBg, variantDimension } from "../../bakini/bakini";
import { currentCurrency } from "../../region-switcher/region";
import { fitInCircle } from "../../bakini/fit-in-circle";
import { fitOnResize } from "../ly-fit";
import { t } from "../../kalio/i18n/kalio-i18n";

export default {
  name: "LyProductOverview",
  extends: KalioProductOverview,
  components: { BakiniDealClock, LyIcon, LyIcLine, LyPdAdd },
  emits: ["reviews"],

  data() {
    return { at: 0, barOn: false, ly, dxNeedTime: false };
  },

  computed: {
    currency() {
      return currentCurrency();
    },
    cat() {
      return this.$product?.category || catOf(this.$product?.category_id);
    },
    catName() {
      return catTitle(this.cat);
    },
    unit() {
      return unitOf(this.$product);
    },
    pv() {
      void this.currency;
      return priceView(this.shop || this.$shop, this.$product, this.current_variant);
    },
    dealEndsAt() {
      return dealEnd(this.$product, this.current_variant);
    },
    photos() {
      return galleryOf(this.$product, this.current_variant);
    },
    photo() {
      return this.photos[Math.min(this.at, this.photos.length - 1)] || null;
    },
    stock() {
      const n = this.current_variant ? this.current_variant.quantity : this.$product.quantity;
      return Number(n) || 0;
    },
    stockLine() {
      const n = this.stock;
      if (isEnglish()) return t("ly.pd.inStockUnits", "In stock · {n} {units} ready", { n, units: plural(this.unit, n) });
      return t("ly.pd.inStockN", "In stock · {n} ready", { n });
    },
    reviewsWord() {
      const n = Number(this.$product.rate_count) || 0;
      return n ? t("ly.pd.reviewsN", { one: "{n} review", other: "{n} reviews" }, { n }) : t("ly.pd.noReviews", "No reviews yet");
    },
    lines() {
      return deliveryLines(this.shop || this.$shop);
    },
    /* ── Doctorio: the pro's page ── */
    isBooking() {
      return this.isService && this.$product?.outputs?.type === "BOOKING";
    },
    /* Selldone's appointment request: a day and an hour in the pro's timezone */
    isAppointment() {
      const o = this.$product?.outputs;
      return this.isService && ["APPOINTMENT", "DEMAND"].includes(o?.type) && !!o?.timezone;
    },
    dxHasTime() {
      return !!this.preferences?.appointment?.date;
    },
    rated() {
      return Number(this.$product.rate_count) > 0;
    },
    /* the pro's own line, with the business name when the shop gives one */
    proLine() {
      return [String(this.$product.brand || "").trim(), lineOf(this.$product)].filter(Boolean).join(" · ");
    },
    /* a few facts in the shop's own spec words (each only when the product has it) */
    proFacts() {
      const p = this.$product;
      return [
        [t("dx.pd.fExperience", "Experience"), specOf(p, "Experience")],
        [t("dx.pd.fArea", "Service area"), specOf(p, "Service area")],
        [t("dx.pd.fHours", "Working hours"), specOf(p, "Working hours")],
      ].filter((x) => x[1]);
    },
    /* the marketplace vendor behind the chosen offer (Selldone picks the first offer of the chosen option:
       SProductOverview.assignVendor; a pro has exactly one), and the vendor's own description */
    vendorOf() {
      const offers = this.$product?.vendor_products || [];
      return this.selected_vendor_product?.vendor || (offers.length && new Set(offers.map((o) => o.vendor_id)).size === 1 ? offers[0].vendor : null) || null;
    },
    vendorName() {
      return String(this.vendorOf?.name || "").trim();
    },
    vendorText() {
      return String(this.vendorOf?.description || "").trim();
    },
    /* the way to pay, in the Layout's words (no delivery lines on a service) */
    payLine() {
      const f = shopFacts(this.shop || this.$shop);
      return f.ready && f.gateway ? payName(f.gateway) : "";
    },
    enabledVariants() {
      return this.product_variants.filter((v) => v.enable !== false && v.enable !== 0);
    },
    dimension() {
      return variantDimension(this.enabledVariants);
    },
    dimWord() {
      const k = this.dimension?.key;
      if (k === "color") return t("ly.pd.colour", "Colour");
      const w = this.dimension?.word || t("ly.pd.option", "Option");
      return w.charAt(0).toUpperCase() + w.slice(1);
    },
    /* One dimension: a tile per variant with its own photo and price. */
    tiles() {
      const d = this.dimension;
      if (!d || d.key === "mixed") return [];
      return this.enabledVariants.map((v) => {
        const own = v.pricing && v.price != null;
        return {
          v,
          img: v.image ? window.CDN.GET_SHOP_IMAGE_PATH(v.image, 128) : d.key === "color" ? null : window.CDN.GET_SHOP_IMAGE_PATH(this.$product.icon, 128),
          swatch: d.key === "color" ? swatchBg(v.color) : null,
          label: d.key === "color" ? colourName(v.color) || t("ly.pd.colour", "Colour") : v[d.key],
          price: own ? moneyOf(this.shop, this.$product, v, this.currency).now : null,
        };
      });
    },
    currentLabel() {
      const x = this.tiles.find((y) => this.current_variant && y.v.id === this.current_variant.id);
      return x ? x.label : "";
    },
    needsChoice() {
      return this.product_variants.length > 0 && !this.current_variant;
    },
    /* A plain product: the add box; anything Selldone's own button knows
       more about keeps that button. */
    simple() {
      const p = this.$product;
      if (!p || this.isSubscription) return false;
      if ((p.type || "PHYSICAL") !== "PHYSICAL") return false;
      if (this.preferences && (this.preferences.valuation || this.preferences.service)) return false;
      if (p.valuation || (p.extra_pricings && p.extra_pricings.length)) return false;
      return true;
    },
    comparing() {
      return (this.$store.getters.getProductsComparison || []).some((p) => p.id === this.$product.id);
    },
  },

  watch: {
    /* Selldone books a date range and refuses an end that is not after the start ("Choose an end date after the
       start"): a visit is one day, so once the day is chosen the end is set to the day after (it can be moved). */
    preferences: {
      deep: true,
      handler() {
        this.dxFixDates();
      },
    },
    "$product.id"() {
      this.at = 0;
    },
    "current_variant.id"() {
      this.at = 0;
    },
    "pv.off"() {
      this.$nextTick(() => fitInCircle(this.$refs.off));
    },
  },

  mounted() {
    /* the calendar changes the dates inside its own object (in the release build the watcher above does not see
       it), so they are also set right after any click and, in the capture phase, before Add to cart reads them */
    this.dxOnClick = (e) => {
      /* an appointment needs its hour before it goes to the cart */
      if (this.isAppointment && !this.corresponding_basket_item && e?.target?.closest?.("#pd-acts .ly-sd-buy")) {
        const own = this.dxForm()?.getPreferences?.();
        if (!own?.appointment?.date) {
          e.stopPropagation();
          e.preventDefault();
          this.dxNeedTime = true;
          return;
        }
      }
      this.dxFixDates();
      setTimeout(() => this.dxFixDates(), 0);
      setTimeout(() => this.dxFixDates(), 400);
    };
    document.addEventListener("click", this.dxOnClick, true);
    this.unfit = fitOnResize(() => fitInCircle(this.$refs.off));
    document.documentElement.classList.add("ly-buybar");
    this.$nextTick(() => fitInCircle(this.$refs.off));
    document.fonts?.ready?.then(() => fitInCircle(this.$refs.off));
    if (typeof IntersectionObserver !== "undefined" && this.$refs.add) {
      this.io = new IntersectionObserver(
        (entries) => {
          const e = entries[entries.length - 1];
          this.barOn = !!e && !e.isIntersecting;
        },
        /* the box counts as "in view" while it is anywhere below the top of the window, so the bar
           shows only once it has scrolled away above, and hides again on the way back up */
        { threshold: 0, rootMargin: "0px 0px 100000px 0px" },
      );
      this.io.observe(this.$refs.add);
    }
  },

  beforeUnmount() {
    document.removeEventListener("click", this.dxOnClick, true);
    this.unfit?.();
    document.documentElement.classList.remove("ly-buybar");
    this.io?.disconnect();
  },

  methods: {
    /* Selldone books a date range and refuses an end that is not after the start: a visit is one day, so the end is
       set to the day after (it can be moved). Selldone's calendar gives local midnight and the cart keeps the UTC day
       of it, so east of UTC the visit was saved one day early: local noon is the same calendar day in UTC. */
    /* Selldone's service form (it keeps the chosen dates in its own object) */
    dxForm() {
      const walk = (v) => {
        if (!v) return null;
        if (v.component) {
          const p = v.component.proxy;
          return p && typeof p.getPreferences === "function" ? p : walk(v.component.subTree);
        }
        if (Array.isArray(v.children))
          for (const c of v.children) {
            const r = c && typeof c === "object" ? walk(c) : null;
            if (r) return r;
          }
        return null;
      };
      return walk(this.$refs.dxSvc?.$?.subTree);
    },
    dxFixDates() {
      /* in the release build this page ends with an empty preferences object of its own, not the form's (the
         visit was added to the cart with no date): take the form's, so the buy button sends the dates */
      const own = this.dxForm()?.getPreferences?.();
      if (own && this.preferences !== own) this.preferences = own;
      const p = this.preferences;
      if (!this.isBooking || !p || !Array.isArray(p.dates) || !p.dates[0]) return;
      for (let i = 0; i < p.dates.length; i++) {
        const v = p.dates[i];
        if (!v || (typeof v === "string" && !v.includes("T"))) continue;
        const d = new Date(v);
        if (Number.isNaN(d.getTime()) || (d.getHours() === 12 && !d.getMinutes())) continue;
        const n = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
        p.dates[i] = typeof v === "string" ? n.toISOString() : n;
      }
      const a = new Date(p.dates[0]).getTime();
      const b = p.dates[1] ? new Date(p.dates[1]).getTime() : 0;
      if (!Number.isFinite(a) || b > a) return;
      const next = new Date(a + 86400000);
      p.dates[1] = typeof p.dates[0] === "string" ? next.toISOString() : next;
    },
    t,
    money,
    catTo,
    goReviews() {
      this.$emit("reviews");
    },
    /* Add this pastry to Selldone's comparison and open the Layout's compare
       page: what the shopper already compares, else this with two of its own
       collection's best sellers. */
    compareNow() {
      if (!this.comparing) this.addToProductComparison(this.$product, this.current_variant, true);
      const stored = (this.$store.getters.getProductsComparison || []).map((p) => ({ p: p.id, v: p.variant?.id || null }));
      let refs = stored.filter((r) => r.p !== this.$product.id);
      refs.unshift({ p: this.$product.id, v: this.current_variant?.id || null });
      if (refs.length < 2) {
        const mates = this.ly.products
          .filter((p) => p.category_id === this.$product.category_id && p.id !== this.$product.id)
          .sort((a, b) => (b.sells || 0) - (a.sells || 0))
          .slice(0, 2);
        refs = refs.concat(mates.map((p) => ({ p: p.id, v: null })));
      }
      const list = refs
        .slice(0, 4)
        .map((r) => `p${r.p}${r.v ? `v${r.v}` : ""}`)
        .join("_");
      this.$router.push({ name: window.$storefront.routes.COMPARISON_PAGE, query: { list } });
    },
    toAdd() {
      this.$refs.add?.scrollIntoView({ behavior: "smooth", block: "center" });
    },
  },
};
</script>
