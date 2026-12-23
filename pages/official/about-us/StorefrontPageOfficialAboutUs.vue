<!--
  About (Doctorio): the title band, then the shop's own About text (Selldone dashboard › Shop › Profile) beside the
  about photo. Until the shop writes it, a short honest description of what the directory is, labelled as sample
  text: the listing's own description and what a visitor can do here. Then the specialties, how booking works and
  the way to get in touch, the same sections as the home. Never invented history, awards, names or counts.
-->
<template>
  <div class="ly ly-about dx-about">
    <ly-pt :crumbs="[{ label: t('ly.rd.about', 'About') }]" :lead="bandLead" :title="t('ly.rd.aboutT', 'About {shop}', { shop: name })" cls="compact dx-pt" />

    <section :aria-label="t('ly.rd.whoWeAre', 'Who we are')" class="dx-sec">
      <div class="wrap dx-about-g">
        <div class="dx-about-tx">
          <p class="dx-eyebrow">{{ t("ly.rd.whoWeAre", "Who we are") }}</p>
          <div v-if="own" class="art-body ly-own" v-html="ownHtml"></div>
          <template v-else>
            <h2 class="dx-h2">{{ t("dx.about.h", "A directory of specialists you can book online") }}</h2>
            <ly-sample-tag />
            <p class="dx-prose" data-shop-text>{{ dir.listing?.description || t("dx.home.heroP", "Find a specialist near you, see open times and book a visit online.") }}</p>
            <p class="dx-prose">{{ t("dx.about.p2", "Search by specialty, city, language or visit type, open a profile to read about the specialist, and choose a day and time from the clinic’s own calendar. You review the visit and pay at checkout.") }}</p>
          </template>
          <div class="dx-about-acts">
            <router-link :to="allTo" class="dx-btn -lg">{{ t("dx.find.title", "Find a specialist") }}</router-link>
            <router-link :to="contactTo" class="dx-btn -lg -line">{{ t("ly.rd.contactT", "Contact {shop}", { shop: name }) }}</router-link>
          </div>
        </div>
        <ly-photo :alt="t('dx.about.alt', 'A doctor and a patient looking at a tablet together')" art="whisk" class="dx-about-ph" name="about" />
      </div>
    </section>

    <dx-specialties band />
    <dx-how />
    <dx-cta />
  </div>
</template>

<script lang="ts">
import LyPhoto from "@app-storefront/components/ly/LyPhoto.vue";
import LyPt from "@app-storefront/components/ly/ui/LyPt.vue";
import LySampleTag from "@app-storefront/components/ly/ui/LySampleTag.vue";
import DxSpecialties from "@app-storefront/components/ly/home/sections/dx/DxSpecialties.vue";
import DxHow from "@app-storefront/components/ly/home/sections/dx/DxHow.vue";
import DxCta from "@app-storefront/components/ly/home/sections/dx/DxCta.vue";
import { ownText, shopName, shopProfile } from "@app-storefront/components/ly/read/rd";
import { dxDir, dxLoadDir, dxSearchRoute } from "@app-storefront/components/ly/dx/dx-data";
import { t } from "@app-storefront/components/kalio/i18n/kalio-i18n";

export default {
  name: "StorefrontPageOfficialAboutUs",
  components: { LyPhoto, LyPt, LySampleTag, DxSpecialties, DxHow, DxCta },
  inject: ["$shop"],

  data: () => ({ profile: null as any, dir: dxDir }),

  computed: {
    shop() {
      return this.$store.getters.getShop;
    },
    name() {
      return shopName(this.shop);
    },
    own() {
      return ownText(this.profile?.body);
    },
    ownHtml() {
      return String(this.profile?.body || "").replace(/\scontenteditable="[^"]*"/g, "");
    },
    /* the directory's own description under the title (once the shop has written its page; before that it is the sample text below) */
    bandLead() {
      return this.own ? String(this.dir.listing?.description || "") : "";
    },
    allTo() {
      return dxSearchRoute();
    },
    contactTo() {
      return { name: window.$storefront.routes.SHOP_CONTACT_US };
    },
  },

  created() {
    dxLoadDir(String(this.$shop?.name || ""));
    this.setPageTitle?.(t("ly.rd.aboutT", "About {shop}", { shop: shopName(this.$store.getters.getShop) }));
    shopProfile(this.$shop.name, "about-us").then((p) => (this.profile = p));
  },

  methods: { t },
};
</script>
