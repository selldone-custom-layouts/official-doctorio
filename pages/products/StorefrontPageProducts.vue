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
  The shop page. The bare page is the home (LyHome: the directory's sections). Doctorio's catalogue is the
  specialist search (Selldone's listing module), so every address that would list products (a product category, a
  product search, a filter) is sent to /listing: a search keeps its words, a category goes to the specialty of the
  same name when the directory has one.
-->
<template>
  <div class="nx-shop-page ly-shop-page">
    <slot name="header" :center="true"></slot>
    <ly-home v-if="show_home" />
  </div>
</template>

<script lang="ts">
import LyHome from "../../components/ly/home/LyHome.vue";
import { dxCategories, dxSearchRoute } from "../../components/ly/dx/dx-data";
import { slugOf } from "../../components/ly/ly-photos";
import { StorefrontSeo } from "../../helpers/StorefrontSeo";

/* The query keys that ask for the listing. Anything else in the address
   (utm_*, fbclid, gclid, a cache-buster…) keeps the home. */
const LISTING_KEYS = ["search", "filter", "sort", "dir", "page", "offset", "vendor_id", "tags", "price", "brand"];

function filterOf(query: any): any {
  try {
    return query?.filter ? JSON.parse(query.filter) : null;
  } catch {
    return null;
  }
}

export default {
  name: "StorefrontPageProducts",
  components: { LyHome },
  inject: ["$shop"],

  data: () => ({
    seoNavigation: StorefrontSeo.captureNavigation(),
  }),

  computed: {
    shop_theme() {
      return this.getShop()?.theme;
    },
    vendor_id() {
      return this.$route.params?.vendor_id || this.$route.query?.vendor_id || null;
    },
    category_name() {
      return this.$route.params?.category_name || null;
    },
    search_query() {
      return String(this.$route.query?.search || "").trim();
    },
    deals_page() {
      return !!filterOf(this.$route.query)?.only_has_discount && !this.search_query && !this.category_name;
    },
    show_home() {
      return (
        String(this.$route.name || "").startsWith(window.$storefront.routes.SHOP_PAGE) &&
        !this.vendor_id &&
        !Object.keys(this.$route.query || {}).some((k) => LISTING_KEYS.includes(k))
      );
    },
  },

  watch: {
    /* Selldone's Insta view (a photo wall without names or buttons) is never the starting view. */
    shop_theme: {
      handler(theme) {
        if (!theme) return;
        for (const device of ["mobile", "tablet", "pc"]) if (theme[device] === "insta") theme[device] = "normal";
      },
      immediate: true,
    },
    "$route.fullPath"() {
      this.seoNavigation = StorefrontSeo.captureNavigation();
    },
    show_home: {
      handler(home) {
        if (!home) this.toDirectory();
      },
      immediate: true,
    },
  },

  created() {
    this.setPageTitle();
  },

  methods: {
    /* a product listing address opens the specialist search instead */
    async toDirectory() {
      if (this.search_query) return this.$router.replace(dxSearchRoute(this.search_query));
      const name = String(this.category_name || "").replace(/-category$/i, "");
      if (name) {
        const cats = await dxCategories(String(this.getShop()?.name || "")).catch(() => []);
        const want = slugOf(name.replace(/-/g, " "));
        const hit = cats.find((c) => String(c.slug || "") === want || slugOf(c.title) === want);
        if (hit) return this.$router.replace({ name: "StorefrontListing", params: { category: hit.slug || String(hit.id) } });
      }
      this.$router.replace({ name: "StorefrontListing" });
    },
    updateProductsSeo(data) {
      StorefrontSeo.updateProducts(data, this.getShop(), this.seoNavigation);
    },
  },
};
</script>
