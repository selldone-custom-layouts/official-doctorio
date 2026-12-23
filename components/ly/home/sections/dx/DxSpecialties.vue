<!--
  "Browse by specialty" (sections.json "dx-specialties"): every specialty of the directory as a card with the
  faces of its first specialists, its name and its own description. No counts. The grid's columns follow the live
  number of specialties, so no row is left half empty.
-->
<template>
  <section v-if="!dir.ready || specialties.length" id="specialties" aria-labelledby="dx-sp-h" :class="['dx-sec', 'dx-sp', { 'dx-band': band }]">
    <div class="wrap">
      <header class="dx-sec-hd">
        <h2 id="dx-sp-h" class="dx-h2">{{ t("dx.home.spH", "Browse by specialty") }}</h2>
        <router-link :to="allTo" class="dx-btn -line">{{ t("dx.home.allSpecialists", "See all specialists") }}<ly-icon name="arrow" /></router-link>
      </header>
      <div v-if="!dir.ready" class="dx-cats c4">
        <div v-for="i in 8" :key="i" class="dx-skel"></div>
      </div>
      <ul v-else :class="['dx-cats', 'c' + cols, { odd: specialties.length % 2 === 1 }]">
        <li v-for="c in specialties" :key="c.id">
          <router-link :to="categoryRoute(c)" class="dx-cat">
            <span aria-hidden="true" class="dx-faces">
              <img v-for="p in facesOf(c)" :key="p" :src="p" alt="" loading="lazy" />
              <span v-if="!facesOf(c).length" class="dx-faces-no"><ly-icon name="user" /></span>
            </span>
            <span class="dx-cat-tx">
              <b data-shop-text><bdi>{{ c.title }}</bdi></b>
              <span v-if="c.description" data-shop-text>{{ c.description }}</span>
            </span>
            <ly-icon cls="chev" name="right" />
          </router-link>
        </li>
      </ul>
    </div>
  </section>
</template>

<script>
import LyIcon from "../../../LyIcon.vue";
import dxHome from "../../../dx/dx-home";
import { dxFaces } from "../../../dx/dx-data";

export default {
  name: "DxSpecialties",
  components: { LyIcon },
  mixins: [dxHome],
  data: () => ({ faces: {} }),
  computed: {
    /* the widest row that leaves no half-empty last row: 5, 4 or 3 across */
    cols() {
      const n = this.specialties.length;
      if (n <= 4) return Math.max(n, 1);
      return [5, 4, 3].find((c) => n % c === 0) || 4;
    },
  },
  watch: {
    specialties: {
      immediate: true,
      handler(list) {
        for (const c of list) {
          if (this.faces[c.id]) continue;
          dxFaces(this.shopKey, c.id)
            .then((photos) => (this.faces = { ...this.faces, [c.id]: photos }))
            .catch(() => {});
        }
      },
    },
  },
  methods: {
    facesOf(c) {
      return this.faces[c.id] || [];
    },
  },
};
</script>
