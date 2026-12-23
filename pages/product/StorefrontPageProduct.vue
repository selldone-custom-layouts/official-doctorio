<!--
  - Copyright (c) 2023. Selldone® Business OS™
  -
  - Author: M.Pajuhaan
  - Web: https://selldone.com
  - ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  -
  - All rights reserved. In the weave of time, where traditions and innovations intermingle, this content was crafted.
  - From the essence of thought, through the corridors of creativity, each word, and sentiment has been molded.
  - Not just to exist, but to inspire. Like an artist's stroke or a sculptor's chisel, every nuance is deliberate.
  - Our journey is not just about reaching a destination, but about creating a masterpiece.
  - Tread carefully, for you're treading on dreams.
  -->

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <!--
    The product page (design/product-b.html,
    src/pages-product.js): the slim title band with the breadcrumb (Home ›
    collection › product); the gallery and the sticky buy column
    (LyProductOverview); the tabs — Description, Additional information,
    Reviews (LyProductTabs); "Buy together" (this and the best seller of two
    other collections, LyTogether); "More <collection>" (never this product,
    a full row of six, three or two). Selldone's own sections for other kinds
    of product (offers, includes, files, membership, a product landing page)
    follow when the product has them.
  -->
  <div :class="['ly', 'ly-pdp', 'ly-pd', 's--product', { 'dx-prof-page': isVisit }]">
    <slot name="header" :center="true"></slot>
    <ly-pt :crumbs="crumbs" :label="t('ly.pt.crumbs', 'Breadcrumb')" cls="slim dx-pt" />

    <!-- Doctorio: a visit (a SERVICE product with Selldone's appointment settings), reached by a direct link or from
         the cart: the same head card and the same booking box as the specialist's profile -->
    <section v-if="product && isVisit" :aria-label="product.title" class="dx-sec -tight">
      <div class="wrap dx-prof">
        <header class="dx-box dx-prof-head">
          <div class="dx-prof-av"><img v-if="portrait" :alt="product.title" :src="portrait" decoding="async" /></div>
          <div class="dx-prof-id">
            <h1 class="dx-prof-h"><bdi>{{ product.title }}</bdi></h1>
            <p v-if="visitLine" class="dx-prof-sub" data-shop-text><bdi>{{ visitLine }}</bdi></p>
            <!-- the fee is the profile's (found for this visit, or kept with its line in the cart); without one the
                 amount is only what is due now, and no fee is named -->
            <template v-if="visitMode === 'agreed'">
              <p v-if="visitFeeLabel" class="dx-prof-fee">
                <span>{{ t("dx.dep.from", "from") }}</span> <b class="money">{{ visitFeeLabel }}</b> <span>{{ t("ly.card.perLow", "per {unit}", { unit: visitUnit }) }}</span>
              </p>
              <p class="dx-prof-dep">
                <b>{{ t("dx.req.head", "No payment to book") }}</b>
                <span>{{ t("dx.pc.headRest", "You pay the clinic at your visit.") }}</span>
              </p>
            </template>
            <template v-else-if="visitMode === 'deposit'">
              <p class="dx-prof-fee">
                <span>{{ t("dx.dep.from", "from") }}</span> <b class="money">{{ visitFeeLabel }}</b> <span>{{ t("ly.card.perLow", "per {unit}", { unit: visitUnit }) }}</span>
              </p>
              <p class="dx-prof-dep">
                <b>{{ t("dx.dep.toBookAmount", "Deposit to book: {amount}", { amount: visitDue }) }}</b>
                <span>{{ t("dx.dep.headRest", "The clinic bills the rest of the fee and any extra services.") }}</span>
              </p>
            </template>
            <p v-else-if="visitMode === 'full'" class="dx-prof-fee">
              <b class="money">{{ visitDue }}</b> <span>{{ t("ly.card.perLow", "per {unit}", { unit: visitUnit }) }}</span>
            </p>
            <template v-else-if="visitMode === 'open'">
              <p class="dx-prof-fee">
                <b class="money">{{ visitDue }}</b> <span>{{ t("dx.dep.dueLow", "due now to book") }}</span>
              </p>
              <p class="dx-prof-dep">
                <span>{{ t("dx.dep.headRestOpen", "The clinic bills any remaining fee and extra services.") }}</span>
              </p>
            </template>
          </div>
        </header>
        <aside :aria-label="t('dx.bk.title', 'Book a visit')" class="dx-prof-side">
          <dx-booking
            :fee="visitFee ? visitFee.fee : null"
            :fee-currency="visitFee ? visitFee.currency : ''"
            :fee-ready="profile !== undefined"
            :fee-unit="visitFee ? visitFee.unit : ''"
            :item-id="visitFee ? visitFee.item : null"
            :product-id="product.id"
            :session-min="(profile && profile.meta && profile.meta.session_min) || null"
            on-product-page
          />
        </aside>
        <div class="dx-prof-main">
          <section class="dx-box">
            <h2 class="dx-t">{{ t("dx.pd.visitH", "About this visit") }}</h2>
            <p v-if="visitMode === 'agreed'" class="dx-prose">{{ t("dx.pc.visitP", "Choose a day and a time, tell the clinic why you are coming, and the visit goes to your cart. You review and confirm the booking at checkout.") }}</p>
            <p v-else class="dx-prose">{{ t("dx.pd.visitP", "Choose a day and a time, tell the clinic why you are coming, and the visit goes to your cart. You review and pay at checkout.") }}</p>
            <p v-if="visitMode === 'agreed'" class="dx-prose">{{ t("dx.pc.aboutP", "Nothing is charged at checkout. You pay the visit fee to the clinic at your visit, and the clinic’s bill appears on the visit’s page in My visits.") }}</p>
            <p v-else-if="visitMode === 'deposit'" class="dx-prose">{{ t("dx.dep.aboutP", "Only the booking deposit is charged at checkout. The clinic bills the rest of the visit and any extra services, and each bill appears on the visit’s page in My visits.") }}</p>
            <p v-else-if="visitMode === 'open'" class="dx-prose">{{ t("dx.dep.aboutOpenP", "If the clinic bills a remaining fee or extra services, each bill appears on the visit’s page in My visits.") }}</p>
            <div class="dx-about-acts">
              <router-link :to="profileTo" class="dx-btn -line"><ly-icon name="user" />{{ t("dx.pd.seeProfile", "See the specialist’s profile") }}</router-link>
              <router-link :to="{ name: 'StorefrontListing' }" class="dx-btn -line">{{ t("dx.home.allSpecialists", "See all specialists") }}</router-link>
            </div>
          </section>
        </div>
      </div>
    </section>

    <ly-product-overview v-else-if="product" :key="product.id" can-buy show-cover @reviews="$refs.tabs?.open('rev')">
      <ly-product-tabs ref="tabs" :product="product" />
    </ly-product-overview>
    <section v-else aria-hidden="true" class="pd ly-pd-skel">
      <div class="wrap pd-in">
        <div class="pd-gal"><div class="pd-main"></div></div>
        <div class="pd-buy"><i class="-a"></i><i class="-b"></i><i class="-c"></i><i class="-d"></i><i class="-e"></i></div>
      </div>
    </section>

    <template v-if="product && !isVisit">

      <div class="wrap ly-pd-sd">
        <s-product-offers class="s--product-section"></s-product-offers>
        <s-product-includes></s-product-includes>
        <s-product-files-list></s-product-files-list>
        <s-product-subscription-membership></s-product-subscription-membership>
      </div>
      <s-product-landing></s-product-landing>

    </template>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import LyPt from "../../components/ly/ui/LyPt.vue";
import LyIcon from "../../components/ly/LyIcon.vue";
import DxBooking from "../../components/ly/dx/DxBooking.vue";
import { dxIsAgreed, dxIsDeposit, dxItemRoute, dxLineNote, dxMoney, dxOffer, dxProfileOfProduct, dxSearchRoute } from "../../components/ly/dx/dx-data";
import { productImage } from "../../components/kalio/kalio-catalog";
import LyProductOverview from "../../components/ly/product/LyProductOverview.vue";
import LyProductTabs from "../../components/ly/product/LyProductTabs.vue";
import { bySells, catOf, catTitle, catTo, ly, loadDm } from "../../components/ly/ly";
import { rememberViewed } from "../../components/bakini/bakini";
import { t } from "../../components/kalio/i18n/kalio-i18n";
import { GtagEcommerce } from "@selldone/components-vue/plugins/gtag/GtagEcommerce";
import SProductIncludes from "@selldone/components-vue/storefront/product/includes/SProductIncludes.vue";
import SProductFilesList from "@selldone/components-vue/storefront/product/file/list/SProductFilesList.vue";
import SProductSubscriptionMembership from "@selldone/components-vue/storefront/product/subscription/membership/SProductSubscriptionMembership.vue";
import SProductOffers from "@selldone/components-vue/storefront/product/offers/SProductOffers.vue";
import { computed } from "vue";
import SProductAdminButton from "@selldone/components-vue/storefront/product/admin/button/SProductAdminButton.vue";
import { XapiProductGetTypes } from "@selldone/sdk-storefront/product";
import SProductLanding from "@selldone/components-vue/storefront/product/landing/SProductLanding.vue";
import CurrencyMixin from "@selldone/components-vue/mixin/currency/CurrencyMixin.ts";
import { StorefrontSeo } from "../../helpers/StorefrontSeo";

export default {
  name: "StorefrontPageProduct",
  mixins: [CurrencyMixin],

  inject: ["$shop"],
  props: {},
  components: {
    LyPt,
    LyIcon,
    DxBooking,
    LyProductOverview,
    LyProductTabs,
    SProductLanding,
    SProductAdminButton,
    SProductOffers,
    SProductSubscriptionMembership,
    SProductFilesList,
    SProductIncludes,
  },

  /* The product and the chosen variant, for Selldone's sections. */
  provide() {
    return {
      $product: computed(() => this.product),
      $variant: computed(() => this.current_variant),
    };
  },

  data: function () {
    return {
      product: null,
      /* Doctorio: the specialist's profile that points at this visit (undefined: looking; null: none found) */
      profile: undefined,
      busy: false,
      ly,
    };
  },

  computed: {
    current_variant() {
      return this.$store.getters.getCurrentSelectedVariant;
    },
    cat() {
      return this.product ? this.product.category || catOf(this.product.category_id) : null;
    },
    /* Doctorio: a visit is a SERVICE product with Selldone's appointment settings */
    isVisit() {
      return this.product?.type === "SERVICE" && this.product?.outputs?.type === "APPOINTMENT";
    },
    portrait() {
      return productImage(this.product);
    },
    /* the line under the name: Selldone's second title, else the product's category */
    visitLine() {
      return String(this.product?.title_en || "").trim() || (this.cat ? catTitle(this.cat) : "");
    },
    /* what a booking of this visit charges (the vendor's offer in a marketplace) */
    visitOffer() {
      return dxOffer(this.product);
    },
    visitDue() {
      return this.visitOffer ? dxMoney(this.visitOffer.price, this.visitOffer.currency || undefined) : "";
    },
    /* The visit fee: the profile's (found for this visit), else the one a deposit booking kept with this visit's
       line in the cart; null when neither is known (a fee is never made up from the product). */
    visitFee() {
      const item = this.profile;
      if (item && Number(item.price) > 0) return { fee: Number(item.price), currency: String(item.currency || ""), unit: String(item.price_unit || ""), item: Number(item.id) || null };
      const basket = typeof this.getBasket === "function" ? this.getBasket("SERVICE") : null;
      const line = basket?.items?.find((i) => i.product_id === this.product?.id);
      return dxLineNote(line);
    },
    /* agreed: the clinic sets the fee after the request, nothing is charged at booking · deposit: the offer price is
       lower than the fee · full: the fee is charged at booking · open: no fee known */
    visitMode() {
      if (!this.visitOffer || this.profile === undefined) return "";
      if (dxIsAgreed(this.product)) return "agreed";
      if (!this.visitFee) return "open";
      return dxIsDeposit(this.visitOffer.price, this.visitFee.fee, this.visitOffer.currency, this.visitFee.currency) ? "deposit" : "full";
    },
    visitFeeLabel() {
      return this.visitFee ? dxMoney(this.visitFee.fee, this.visitFee.currency || undefined) : "";
    },
    visitUnit() {
      return this.visitFee?.unit || this.product?.unit || t("dx.card.visit", "visit");
    },
    /* the specialist's profile: the one found for this visit, else the directory's search for this name */
    profileTo() {
      return this.profile ? dxItemRoute(this.profile) : dxSearchRoute(this.product?.title || "");
    },
    crumbs() {
      const out = [];
      if (this.isVisit) out.push({ to: { name: "StorefrontListing" }, label: t("dx.find.title", "Find a specialist") });
      else if (this.cat) out.push({ to: catTo(this.cat), label: catTitle(this.cat) });
      if (this.product) out.push({ label: this.product.title });
      return out;
    },
    /* More of the same collection, best sellers first, never this one: six,
       three or two, so the row is always full. */
    more() {
      if (!this.product) return [];
      const l = bySells(this.ly.products.filter((p) => p.category_id === this.product.category_id && p.id !== this.product.id));
      const n = l.length >= 3 ? 3 : l.length >= 2 ? 2 : 0;
      return l.slice(0, n);
    },
  },

  watch: {
    $route() {
      this.getProduct();
    },
  },

  created() {
    loadDm();
    this.getProduct();
  },

  methods: {
    t,
    catTitle,
    catTo,

    /* Doctorio: the profile whose fee this visit is booked under (the one the visitor came from, ?from=, first) */
    findProfile(product) {
      if (!(product?.type === "SERVICE" && product?.outputs?.type === "APPOINTMENT")) return;
      if (this.profile && Number(this.profile.meta?.product_id) === Number(product.id)) return;
      dxProfileOfProduct(String(this.$shop?.name || ""), product, this.$route.query?.from || null)
        .catch(() => null)
        .then((item) => {
          if (this.product?.id === product.id) this.profile = item || null;
        });
    },

    getProduct() {
      const seoNavigation = StorefrontSeo.captureNavigation();
      const handleSuccessResponse = ({ product }: XapiProductGetTypes.IResponse) => {
        if (this.product?.id !== product?.id) this.profile = undefined;
        this.product = product;
        this.findProfile(product);
        rememberViewed(product.id);

        GtagEcommerce.MeasuringViewsOfProductDetails(this.$shop, product, this.GetUserSelectedCurrency().code, "product-page");

        // Reject initial-load and superseded responses, including SDK cache callbacks.
        StorefrontSeo.updateProduct(product, this.$shop, seoNavigation, this.GetUserSelectedCurrency().code);
      };

      if (window.PRE_LOADED_DATA?.PRODUCT_PACK) {
        console.log("⚡ Turbo load product.");
        handleSuccessResponse(window.PRE_LOADED_DATA.PRODUCT_PACK);
        window.PRE_LOADED_DATA = null; // Clear!
      } else {
        this.busy = true;
      }

      window.$storefront.products
        .optimize(60)
        .get(this.getId(this.$route.params.product_id), {
          "augmented-categories": 3, // Return 3 categories in the parent folder of current category
          "augmented-cross-sells": true, // Return max 3 cross-selling items
        })
        .cache(handleSuccessResponse)
        .then(handleSuccessResponse)
        .catch((e) => {
          NotificationService.showLaravelError(e);
        })
        .finally(() => {
          this.busy = false;
        });
    },
  },
};
</script>

<style lang="scss" scoped></style>
