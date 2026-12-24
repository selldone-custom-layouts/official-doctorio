<!--
  The footer (design/src/shell.js footer(); set A "Classic"): the family dark band over
  the slot ly-footer (a dark linen texture under a family scrim, so it takes the palette's hue;
  without the photo, the plain family dark). Four columns: the shop's name set large with one line that
  says how orders reach the buyer (from the shop's own ways); Visit (the counter's address, days and
  hours); Shop (the collections, from the live catalogue); Contact (the email, the phone set large, the
  Journal, About and Contact pages). Then the Theme band (the owner's rule of 10 November 2026: palettes,
  a custom colour and Light / Dark, in a band of its own above the legal row; the kit's
  ThemeSwitcherRow, only on the showcase shop). Then the legal row: Privacy, Terms, FAQ, Selldone's
  cookie settings, the copyright and city, the shop's social links and a small "made with" credit. A
  shop with custom footer code keeps Selldone's footer (StorefrontLayout).
-->
<template>
  <div class="ly ly-ftrwrap">
    <footer class="ftr">
      <div class="wrap ftr-in dx-ftr">
        <div class="ftr-brand">
          <span class="ftr-wm"><bdi>{{ shopName }}</bdi></span>
          <p class="ftr-line">{{ line }}</p>
        </div>
        <div v-if="cats.length" class="ftr-col">
          <h3>{{ t("dx.ftr.specialties", "Specialties") }}</h3>
          <ul class="ftr-l">
            <li v-for="c in cats.slice(0, 5)" :key="c.id">
              <router-link :to="catTo(c)"><bdi>{{ c.title }}</bdi></router-link>
            </li>
            <li><router-link :to="allTo">{{ t("dx.ftr.all", "All specialists") }}</router-link></li>
          </ul>
        </div>
        <div class="ftr-col">
          <h3>{{ t("dx.ftr.patients", "Patients") }}</h3>
          <ul class="ftr-l">
            <li><router-link :to="{ path: '/', hash: '#how' }">{{ t("dx.ftr.how", "How booking works") }}</router-link></li>
            <li><router-link :to="{ name: r.HISTORY_ORDERS_SERVICE }">{{ t("dx.hdr.visits", "My visits") }}</router-link></li>
            <li><router-link :to="{ name: 'KalioAccountHome' }">{{ t("dx.ftr.account", "Your account") }}</router-link></li>
            <li><router-link :to="blogTo">{{ t("dx.hdr.guides", "Health guides") }}</router-link></li>
            <li><router-link :to="faqTo">{{ t("dx.hdr.help", "Help") }}</router-link></li>
          </ul>
        </div>
        <div class="ftr-col">
          <h3>{{ t("dx.ftr.company", "{shop}", { shop: shopName }) }}</h3>
          <ul class="ftr-l">
            <li><router-link :to="{ name: r.SHOP_PROFILE_PAGE_ABOUT_US }">{{ t("ly.ftr.about", "About") }}</router-link></li>
            <li><router-link :to="{ name: r.SHOP_CONTACT_US }">{{ t("ly.ftr.contactPage", "Contact") }}</router-link></li>
            <!-- the specialist panel: a doctor's own bookings, hours and earnings (pages/panel) -->
            <li><router-link to="/panel">{{ t("dx.ftr.specialistPanel", "For specialists") }}</router-link></li>
            <li v-if="facts.ready && facts.email"><a :href="'mailto:' + facts.email">{{ facts.email }}</a></li>
            <li v-if="facts.ready && facts.phone"><a :href="'tel:' + facts.phone.replace(/[^\d+]/g, '')" dir="ltr">{{ facts.phone }}</a></li>
          </ul>
        </div>
      </div>

      <!-- The theme switcher (the owner, 10 November 2026: in the footer on
           every Layout), only on the Layout's showcase shop. -->
      <div v-if="theme.enabled" class="dts-row">
        <div class="wrap dts-in"><theme-switcher-row /></div>
      </div>

      <div class="ftr-bot">
        <div class="wrap fb-in">
          <nav :aria-label="t('ly.ftr.legal', 'Legal')">
            <router-link :to="{ name: r.SHOP_PROFILE_PAGE_PRIVACY }">{{ t("ly.ftr.privacy", "Privacy") }}</router-link>
            <router-link :to="{ name: r.SHOP_PROFILE_PAGE_TERMS }">{{ t("ly.ftr.terms", "Terms") }}</router-link>
            <router-link :to="faqTo">{{ t("dx.hdr.help", "Help") }}</router-link>
            <s-footer-section-gdpr class="ly-gdpr"></s-footer-section-gdpr>
          </nav>
          <div class="fb-end">
            <s-storefront-social-buttons class="ly-social"></s-storefront-social-buttons>
            <span>© {{ year }} <bdi>{{ shopName }}</bdi><template v-if="facts.city"> · <bdi>{{ facts.city }}</bdi></template></span>
            <s-footer-section-selldone class="ly-made"></s-footer-section-selldone>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script>
import ThemeSwitcherRow from "../../theme-switcher/ThemeSwitcherRow.vue";
import { themeState } from "../../theme-switcher/theme-switcher";
import SStorefrontSocialButtons from "@selldone/components-vue/storefront/social/SStorefrontSocialButtons.vue";
import SFooterSectionGdpr from "@selldone/components-vue/storefront/footer/section/gdpr/SFooterSectionGdpr.vue";
import SFooterSectionSelldone from "@selldone/components-vue/storefront/footer/section/selldone/SFooterSectionSelldone.vue";
import { loadDm, openLine as openLineOf, ly, shopFacts } from "../ly";
import { dxCategoryRoute, dxDir, dxLoadDir, dxSearchRoute } from "../dx/dx-data";
import { journalRoute } from "../../kalio/pages/kalio-journal";
import { t } from "../../kalio/i18n/kalio-i18n";

/* A US state's two letters for the address line ("CA"). */
const US = { California: "CA", "New York": "NY", Texas: "TX", Washington: "WA", Illinois: "IL", Florida: "FL", Massachusetts: "MA", Oregon: "OR" };

export default {
  name: "LyFooter",
  components: { ThemeSwitcherRow, SStorefrontSocialButtons, SFooterSectionGdpr, SFooterSectionSelldone },
  data: () => ({ theme: themeState, ly, dir: dxDir }),
  computed: {
    shop() {
      return this.$store.getters.getShop;
    },
    r() {
      return window.$storefront.routes;
    },
    facts() {
      return shopFacts(this.shop);
    },
    shopName() {
      const n = this.shop?.title || "";
      return n.charAt(0).toUpperCase() + n.slice(1);
    },
    year() {
      return new Date().getFullYear();
    },
    /* the directory's specialties (the listing's categories) */
    cats() {
      return this.dir.cats;
    },
    blogTo() {
      return journalRoute();
    },
    allTo() {
      return dxSearchRoute();
    },
    faqTo() {
      return this.$router.hasRoute("ShopFAQ") ? { name: "ShopFAQ" } : { name: this.r.SHOP_CONTACT_US };
    },
    /* the directory's own description, else the Layout's line */
    line() {
      return this.dir.listing?.description || t("dx.ftr.line", "Find a specialist and book a visit online.");
    },
    /* The street; city, state and postcode; the country. */
    addressLines() {
      const f = this.facts;
      const p = f.pickupPoint;
      const street = p?.address || String(f.address || "").split(",")[0];
      const region = US[f.region] || f.region || "";
      const cityLine = [f.city, [region, f.postal].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      return [street, cityLine, f.country].filter(Boolean);
    },
    openLine() {
      return openLineOf(this.facts);
    },
  },
  created() {
    loadDm();
    dxLoadDir(String(this.shop?.name || ""));
  },
  methods: { t, catTo: dxCategoryRoute },
};
</script>
