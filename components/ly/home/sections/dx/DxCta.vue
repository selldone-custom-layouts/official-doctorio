<!--
  "Are you a specialist?" (sections.json "dx-cta"): one family-dark panel with a line and the way to get in touch
  (the Contact page); the skin's wide photo (slot "parallax") fills its far end when there is one. Nothing is promised that the shop does not offer.
-->
<template>
  <section aria-labelledby="dx-cta-h" :class="['dx-sec', 'dx-cta-sec', { 'dx-band': band }]">
    <div class="wrap">
      <div :class="['dx-cta', { '-photo': !!photo }]">
        <ly-photo v-if="photo" :alt="t('dx.home.ctaAlt', 'A doctor smiling at a patient during a home visit')" class="dx-cta-ph" deep name="parallax" pos="30% 30%" />
        <div class="dx-cta-tx">
          <h2 id="dx-cta-h" class="dx-h2">{{ t("dx.home.ctaH", "Are you a specialist?") }}</h2>
          <p>{{ t("dx.home.ctaP", "List your practice, publish your hours and take bookings online.") }}</p>
        </div>
        <router-link :to="contactTo" class="dx-btn -lg -on-dark">{{ t("dx.home.ctaBtn", "Get in touch") }}</router-link>
      </div>
    </div>
  </section>
</template>

<script>
import LyPhoto from "../../../LyPhoto.vue";
import { slotPhoto } from "../../../ly-photos";
import dxHome from "../../../dx/dx-home";

export default {
  name: "DxCta",
  components: { LyPhoto },
  mixins: [dxHome],
  computed: {
    photo() {
      return slotPhoto("parallax");
    },
    contactTo() {
      return { name: window.$storefront.routes.SHOP_CONTACT_US };
    },
  },
};
</script>
