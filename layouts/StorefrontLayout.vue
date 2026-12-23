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

<!--
  🍉 This view will be shown in the StorefrontApp.vue ▶ <router-view> component.

  Primary Header 
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Primary Header             ┃
  ┃ + Search Box               ┃
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛

   Main Content 
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Main                       ┃
  ┃ ┣━━━━━━━━━━━━━━━━━━━━━━━━━━┫
  ┃ ┃ router-view              ┃
  ┃ ┃ + Content Header         ┃
  ┃ ┗━━━━━━━━━━━━━━━━━━━━━━━━━━┫
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  
  Primary Footer
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Primary Footer             ┃
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  
  Absolute/Fixed widgets
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Basket Indicator           ┃
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Notifications              ┃
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
  ┃ Customer Support           ┃
  ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
  -->

<template xmlns:v-slot="http://www.w3.org/1999/XSL/Transform">
  <div class="s--storefront-layout">
    <!-- The in-app splash, the domain loading frame's picture kept until the page is ready (first load of a session) -->
    <ly-splash></ly-splash>
    <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Primary Header ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
    <!-- This is the primary header at the top of the website, where you can display your site's name, logo, user avatar, and navigation menu. -->

    <!-- The top bar and the cocoa header (the collections, the
         centred wordmark, search, the language & currency pill, the account
         and the bag). A shop that set custom header code keeps Selldone's
         header, which renders that code. -->
    <template
      v-if="
        !globalStyle.header_mode ||
        globalStyle.header_mode ===
          'normal' /*Show primary header in top of page!*/
      "
    >
      <s-header-section v-if="custom_header_code"></s-header-section>
      <ly-header
        v-else
        :show-search="!!show_search_box"
        @clear="onClear"
        @search="onSearch"
      ></ly-header>
    </template>

    <!-- Kalio: the search box lives in the Kalio header. -->

    <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Main ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
    <!-- It's the main view of the storefront. -->
    <v-main
      :style="{
        'max-width': max_width,
        '--v-layout-bottom': 0, // Remove Vuetify bottom layout (by v-bottom-navigation)
        //  'margin-top': top_margin_content /*The 's-storefront-primary-header' comes with a default height of 128px, and the use of negative margin contributes to creating an overlay effect on the storefront's main view. */,
      }"
      class="d-block"
      style="
        z-index: 0;
        width: 100%;
        margin-left: auto;
        margin-right: auto;
        min-height: 60vh;
        transition: none;
      "
    >
      <!-- The 'router-view' will display the content of children components as defined in the Router. -->
      <router-view v-if="$shop" v-slot="{ Component }">
        <component
          :is="Component"
          :class="{
            's--shop-card s--shadow-no-padding -hide1720 mb-16 bg-white position-relative':
              is_view_card_mode,
          }"
          :shop="$shop"
          :style="{ 'padding-bottom': bottom_padding_container }"
        >
          <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Content Header ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
          <!-- This header appears at the top of the content view in the storefront, such as on product listing pages, individual product pages, and other similar sections. -->
          <template v-slot:header="{ center }">
            <s-header-section
              v-if="
                globalStyle.header_mode ===
                'overlay' /*Show primary header with overlay effect (used in landing pages)!*/
              "
              :overlay-dark="!!globalStyle.dark_header"
              overlay
              border
            ></s-header-section>

            <!-- The storefront menu customized and set up by the merchant. -->
            <s-storefront-top-menu
              v-if="top_menu && !header_disabled"
              :center="center"
              :force-dark="globalStyle.dark_header"
              :fullscreen="is_fullscreen"

              :tabs="top_menu.menu"
              :transparent="globalStyle.transparent_header"
              :color="globalStyle.header_color"
              flat
              :border="in_product_page"
              :class="{
                's--custom-top-menu-transparent':
                  globalStyle.transparent_header ||
                  globalStyle.header_mode === 'overlay',
              }"
            ></s-storefront-top-menu>
          </template>
        </component>
      </router-view>
    </v-main>

    <template v-if="delay_loaded">
      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Primary Footer ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <!-- Primary footer of the storefront. -->
      <!-- The cocoa footer with the Theme row, on phones too. A shop
           that set custom footer code keeps Selldone's footer, which renders
           that code. -->
      <template v-if="!isStandalone && $shop && has_footer">
        <s-footer-section
          v-if="theme?.custom_footer_code"
          :dark="!is_light_footer"
          class="m-0"
        />
        <ly-footer v-else />
      </template>

      <!-- The pending-payment pill in place of Selldone's orange circle (owner, 4 Dec 2026, Webino) -->
      <ly-pending-pay v-if="$shop" />

      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Basket Indicator ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <!-- Kalio: Selldone's green strip at the foot of a product page is not
           shown; the product page's own basket line, the header's count and
           a short "Added to basket" notice (KalioBasketToast) say it. -->

      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Notifications ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <!-- Show notifications to user. -->
      <s-storefront-campaign-notification
        v-if="notification"
        v-model="show_notification"
        :notification="notification"
        :page-name="banner ? banner.page_name : null"
      ></s-storefront-campaign-notification>

      <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Customer support ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
      <!-- Storefront chat box. -->
      <s-contacts-popup
        v-if="show_support_chat && has_support"
        :bottom="12"
        class="zoomIn"
      ></s-contacts-popup>
    </template>

    <!-- ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ Listing Compare Bar ▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆▆ -->
    <!-- Doctorio: never over the cart, the checkout, the payment or an order (a patient who is booking is past comparing) -->
    <s-storefront-listing-compare-bar v-if="dxCompareBar" />

  </div>
</template>

<script lang="ts">
import LyHeader from "../components/ly/shell/LyHeader.vue";
import LySplash from "../components/ly/shell/LySplash.vue";
import LyFooter from "../components/ly/shell/LyFooter.vue";
import LyPendingPay from "../components/ly/pay/LyPendingPay.vue";
import SStorefrontTopMenu from "@selldone/components-vue/storefront/menu/header/SStorefrontTopMenu.vue";
import SHeaderSection from "@selldone/components-vue/storefront/header/section/SHeaderSection.vue";
import TemplateMixin from "@selldone/components-vue/mixin/template/TemplateMixin.ts";
import { defineAsyncComponent } from "vue";
import { ApplicationExecutorStorefront } from "@selldone/core-js/models/application/executor/storefront/ApplicationExecutorStorefront.ts";
import { delay } from "lodash-es";

export default {
  name: "StorefrontLayout",
  components: {
    SContactsPopup: defineAsyncComponent(
      () =>
        import(
          "@selldone/components-vue/storefront/contact/popup/SContactsPopup.vue"
        ),
    ),
    SStorefrontCampaignNotification: defineAsyncComponent(
      () =>
        import(
          "@selldone/components-vue/storefront/campaign/notification/SStorefrontCampaignNotification.vue"
        ),
    ),
    SFooterSection: defineAsyncComponent(
      () =>
        import(
          "@selldone/components-vue/storefront/footer/section/SFooterSection.vue"
        ),
    ),

    SHeaderSection,
    SStorefrontTopMenu,

    LyHeader,
    LySplash,
    LyFooter,
    LyPendingPay,

    SStorefrontListingCompareBar: defineAsyncComponent(
      () =>
        import(
          "@selldone/components-vue/storefront/listing/compare/bar/SStorefrontListingCompareBar.vue"
          ),
    ),


  },
  mixins: [TemplateMixin],

  inject: ["$shop"],
  props: {},

  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Data
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */

  data: () => ({
    delay_loaded: false,

    /**
     * @property {boolean} show_notification - Controls the visibility of notifications. When true, notifications are shown.
     */
    show_notification: false,

    /**
     * @property {boolean} show_notification_previously - Tracks if notifications were shown previously. Useful for toggle states or animations.
     */
    show_notification_previously: false,

    /**
     * @property {boolean} elapsed_support_delay - Flag to indicate if a certain delay has passed, typically used for support-related functionalities.
     */
    elapsed_support_delay: false,
  }),

  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Compute Section
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */
  computed: {
    dxCompareBar() {
      const parts = String(this.$route?.path || "").toLowerCase().split("/");
      /* nor over the compare page itself (the same specialists are the page) */
      if (this.$route?.name === "StorefrontListingCompare") return false;
      return !["basket", "orders", "payment", "pay"].some((p) => parts.includes(p));
    },
    user() {
      return this.$store.getters.getUser;
    },
    profile() {
      return this.user && this.user.profile;
    },

    // ━━━━━━━━━━━━━━━━━━━━ Campaign Banner ━━━━━━━━━━━━━━━━━━━━
    /**
     * Get campaign from shop.
     * @return {*|null}
     */
    campaign() {
      return this.$shop?.campaign;
    },
    /**
     * Get notification from campaign.
     * @return {*|null}
     */
    notification() {
      return this.campaign?.notification &&
        !Array.isArray(this.campaign.notification)
        ? this.campaign.notification
        : null;
    },
    banner() {
      return this.campaign ? this.campaign.banner : null;
    },

    // ━━━━━━━━━━━━━━━━━━━━ Appearance ━━━━━━━━━━━━━━━━━━━━

    /**
     * show card shadow on main route view.
     * @return {boolean}
     */
    is_view_card_mode() {
      return this.$route.matched.some((record) => record.meta.card);
    },

    show_search_box() {
      return (
        this.$shop && this.$route.matched.some((record) => record.meta.search)
      );
    },

    /**
     * The 's-storefront-primary-header' is set to a default height of 128px, and to ensure the main storefront contents are displayed just 64px from the top of the page, we apply a top margin of -64px.
     * @return {string}
     */
    top_margin_content() {
      if (this.$store.getters.getIsNative) {
        return "0";
      } else {
        return "-64px";
      }
    },
    bottom_padding_container() {
      if (this.is_fullscreen) {
        return 0;
      } else {
        return "24px"; // Walio: Selldone's 20vh left a blank band above the footer
      }
    },

    show_support_chat() {
      return this.$shop?.support?.popup && this.elapsed_support_delay;
    },

    top_menu() {
      return (
        this.$vuetify.display.mdAndUp &&
        this.$shop?.menus?.find((it) => it.type === "HEADER")
      );
    },
    header_disabled() {
      return this.top_menu && this.top_menu.enable === false;
    },

    has_footer() {
      return this.$route.matched.some((record) => record.meta.footer);
    },

    has_support() {
      return this.$route.matched.some((record) => record.meta.support);
    },

    theme() {
      return this.$shop?.theme;
    },

    custom_header_code(){
      return this.theme?.custom_header_code
    },

    is_light_footer() {
      return (
        this.$route.matched.some((record) => record.meta.light_footer) ||
        this.theme?.light_footer !== false // Default theme footer is light!
      );
    },

    is_fullscreen() {
      return this.$route.matched.some((record) => record.meta.fullscreen);
    },

    /**
     * Establish a maximum width for the content displayed in the storefront.
     * @return {string}
     */
    max_width() {
      /* The page runs the window's full width (Selldone caps it at 1720px). Its bands (the hero,
         How ordering works, the journal, the title bands, the photo band) run edge to edge like the header
         and the footer, and every page's content stays in the 1320px wrap, centred; nothing sizes itself
         from the window (the bands measure themselves, cqw). */
      return "100%";
    },

    globalStyle() {
      return this.$store.getters.getGlobalStyle;
    },

    in_product_page(){
      return this.$route.name === window.$storefront.routes.PRODUCT_PAGE;
    }
  },
  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Watch Section
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */
  watch: {
    $route(to, from) {
      /*
       * 💡 Google Analytic  Page view
       */
      //  if (this.$ga) this.$ga.page(to);

      ApplicationExecutorStorefront.TriggerEvent(
        ApplicationExecutorStorefront.EventsName.ChangePage,
        to,
        from,
      );

      // transparent top menu: (reset in page change!)

      if (
        this.$route.name !== window.$storefront.routes.PAGE_RENDER &&
        this.$route.name !== "CustomHomePage" &&
        this.$route.name !== window.$storefront?.routes.INCLUDE_PAGE_RENDER
      ) {
        this.$store.dispatch("resetGlobalStyle");
      }
    },

    /**
     * Watch notification and show notification to user.
     * @param notification
     */
    notification(notification) {
      if (this.show_notification_previously) return;
      this.show_notification = notification.enable;
      this.show_notification_previously = this.show_notification;
    },
    /**
     * Watch show_search_box and reset the search_mode.
     * @param show_search_box
     */
    show_search_box(show_search_box) {
      if (!show_search_box) {
        this.$store.commit("setGlobalStyle", { search_mode: false });
      }
    },
  },

  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Component Lifecycle
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */

  created() {
    setTimeout(() => {
      this.elapsed_support_delay = true;
    }, 10000);
  },
  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Component Lifecycle
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */
  mounted() {
    // Delay load after 3 cycles!
    this.$nextTick(() => {
      this.$nextTick(() => {
        this.$nextTick(() => {
          delay(() => {
            this.delay_loaded = true;
          }, 3000);
        });
      });
    });
  },

  /**
   * ┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
   *  🔷 Component Methods
   * ┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   */

  methods: {
    /**
     * This is the main search bar for the shop, allowing users to look up products and categories.
     * When a user searches for an item, the onSearch function is triggered, redirecting them to the product listing page to display the search results.
     * @param event
     */
    onSearch(event) {
      this.$router.push({
        name: window.$storefront.routes.SHOP_PAGE,
        params: { shop_name: this.$shop.name },
        query: { search: event.search, search_type: event.search_type },
      });
    },

    /**
     * Clears the search box and displays all products when called.
     * This method is typically invoked when the search box is cleared.
     * It checks if the current route is the shop page and, if so, navigates back to the shop page
     * to show all products for the selected shop.
     */
    onClear() {
      if (this.$route.name === window.$storefront.routes.SHOP_PAGE)
        //Only in shop page clear => show all products!
        this.$router.push({
          name: window.$storefront.routes.SHOP_PAGE,
          params: { shop_name: this.$shop.name },
        });
    },
  },
};
</script>

<!-- ━━━━━━━━━━━━━━━━━━━ 🦄 Style ● Global ━━━━━━━━━━━━━━━━━━━-->

<style lang="scss">
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */

html {
  height: 100vh !important;
  //overflow: scroll!important;
}

body {
  background: #f4f4f4 !important;
  height: unset !important;
  // text-align: start !important;
  text-align: center !important;
}

a {
  text-decoration: none !important;
}

.none_selectable {
  -webkit-user-select: none; /* Safari 3.1+ */
  -moz-user-select: none; /* Firefox 2+ */
  -ms-user-select: none; /* IE 10+ */
  user-select: none; /* Standard syntax */
}
</style>

<!-- ━━━━━━━━━━━━━━━━━━━ 🦜 Style ● Local ━━━━━━━━━━━━━━━━━━━-->
<style lang="scss" scoped>
/*
━━━━━━━━━━━━━━━━━━━━ 🎺 Variables ━━━━━━━━━━━━━━━━━━━━
 */

/*
━━━━━━━━━━━━━━━━━━━━ 🪅 Classes ━━━━━━━━━━━━━━━━━━━━
 */

.s--storefront-layout {
  .s--storefront-layout-search-style {
    position: absolute;

    transition: all 0.3s;

    z-index: 1;

    top: 10px;
    left: 50%;
    transform: translateX(-50%);

    padding: 0 8px;
    background: #fff;
    border-radius: 10px 10px 0 0;
    display: flex;
    align-items: center;
    width: 100%;
    max-width: 640px;

    @media only screen and (max-width: 1280px) {
      position:relative;
      top:0;
      left: 0;
      transform: none;
      max-width: 100%;
    }

    @media only screen and (min-width: 1720px) {
      box-shadow: 0 -6px 8px 0px rgba(0, 0, 0, 0.03);
    }

    //min-width: 320px;

    &.go-hide {
      top: -56px;
    }

    &.is-mobile {
      top: 8px;
      position: relative;
      left: 0;
      transform: unset;
    }

    &.full-width {
      width: 100%;
    }
  }
}

.s--custom-top-menu-transparent {
  position: absolute;
  z-index: 10;
}
</style>
