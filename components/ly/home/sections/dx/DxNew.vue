<!--
  "New on <shop>" (sections.json "dx-new"): the newest profiles as compact cards (portrait, name, specialty, fee
  and city), a full row at every width (eight, six or four of them), and a link to every specialist. No counts.
-->
<template>
  <section v-if="recent.length" id="new" aria-labelledby="dx-new-h" :class="['dx-sec', 'dx-new', { 'dx-band': band }]">
    <div class="wrap">
      <header class="dx-sec-hd">
        <h2 id="dx-new-h" class="dx-h2">{{ t("dx.home.newH", "New on {shop}", { shop: shopTitle }) }}</h2>
        <router-link :to="allTo" class="dx-btn -line">{{ t("dx.home.allSpecialists", "See all specialists") }}<ly-icon name="arrow" /></router-link>
      </header>
      <ul :class="['dx-minis', 'n' + recent.length]">
        <li v-for="it in recent" :key="it.id"><dx-doctor-card :item="it" mini /></li>
      </ul>
    </div>
  </section>
</template>

<script>
import LyIcon from "../../../LyIcon.vue";
import DxDoctorCard from "../../../dx/DxDoctorCard.vue";
import dxHome from "../../../dx/dx-home";
import { dxItems } from "../../../dx/dx-data";

export default {
  name: "DxNew",
  components: { LyIcon, DxDoctorCard },
  mixins: [dxHome],
  data: () => ({ recent: [] }),
  created() {
    if (!this.shopKey) return;
    dxItems(this.shopKey, { offset: 0, limit: 8, media_limit: 1, sortBy: "created_at", sortDesc: "true" })
      .then(({ items }) => {
        /* a full grid: eight, else four, else what there is up to three */
        const n = items.length >= 8 ? 8 : items.length >= 4 ? 4 : Math.min(items.length, 3);
        this.recent = items.slice(0, n);
      })
      .catch(() => (this.recent = []));
  },
};
</script>
