<!--
  Doctorio's hero (sections.json "dx-hero"): the headline, the directory's own description, and the search panel
  (name, specialty or clinic, with suggestions while typing; the specialty; the city) that opens the specialist search. Beside the words, the
  hero-back photo when the skin has one; without it, live portraits of specialists (the newest profiles), each a
  link to its profile. No counts, no invented availability.
-->
<template>
  <section aria-labelledby="dx-hero-h" class="dx-hero">
    <div class="wrap dx-hero-in">
      <div class="dx-hero-copy">
        <p class="dx-eyebrow" data-shop-text>{{ dir.listing?.title || t("dx.find.title", "Find a specialist") }}</p>
        <h1 id="dx-hero-h" class="dx-h1">
          {{ t("dx.home.h1a", "Care that fits your day.") }} <em>{{ t("dx.home.h1b", "Book it in a minute.") }}</em>
        </h1>
        <p class="dx-hero-p" data-shop-text>{{ dir.listing?.description || t("dx.home.heroP", "Find a specialist near you, see open times and book a visit online.") }}</p>
      </div>

      <div :class="['dx-hero-media', { '-photo': !!heroPhoto }]">
        <ly-photo v-if="heroPhoto" :alt="t('dx.home.heroAlt', 'A doctor talking with a patient')" class="dx-hero-ph" eager name="hero-back" pos="50% 30%" />
        <ul v-else-if="faces.length" :aria-label="t('dx.home.facesAria', 'Specialists you can book')" :class="['dx-hero-faces', 'n' + faces.length]">
          <li v-for="it in faces" :key="it.id">
            <router-link :to="itemRoute(it)" class="dx-face">
              <img :alt="it.title" :src="photo(it)" decoding="async" loading="eager" />
              <span class="dx-face-tx"
                ><b><bdi>{{ it.title }}</bdi></b
                ><span data-shop-text>{{ it.category?.title || subtitle(it).specialty }}</span></span
              >
            </router-link>
          </li>
        </ul>
      </div>

      <form class="dx-search" role="search" @submit.prevent="search">
        <div class="dx-fld">
          <label for="dx-q">{{ t("dx.find.qLabel", "Name, specialty or clinic") }}</label>
          <dx-suggest-input id="dx-q" v-model="q" :cats="specialties" :placeholder="placeholder" :shop="shopKey" />
        </div>
        <div class="dx-fld">
          <label for="dx-cat">{{ t("dx.find.specialty", "Specialty") }}</label>
          <select id="dx-cat" v-model="category">
            <option value="">{{ t("dx.find.allSpecialties", "All specialties") }}</option>
            <option v-for="c in specialties" :key="c.id" :value="c.slug || String(c.id)">{{ c.title }}</option>
          </select>
        </div>
        <div v-if="locationOn" class="dx-fld">
          <label for="dx-near">{{ t("dx.find.near", "Near") }}</label>
          <select id="dx-near" v-model="near">
            <option value="">{{ t("dx.find.anywhere", "Anywhere") }}</option>
            <option v-for="c in cities" :key="c.label" :value="c.label">{{ c.label }}</option>
          </select>
        </div>
        <button class="dx-btn -lg" type="submit"><ly-icon name="search" />{{ t("dx.home.findCare", "Find care") }}</button>
      </form>

      <p v-if="dir.error" class="dx-warn" role="alert">
        {{ t("dx.find.unavailable", "The directory could not be loaded.") }}
        <button class="dx-textbtn" type="button" @click="retry">{{ t("dx.find.retry", "Try again") }}</button>
      </p>
    </div>
  </section>
</template>

<script>
import LyIcon from "../../../LyIcon.vue";
import LyPhoto from "../../../LyPhoto.vue";
import { slotPhoto } from "../../../ly-photos";
import dxHome from "../../../dx/dx-home";
import DxSuggestInput from "../../../dx/DxSuggestInput.vue";
import { DX_CITIES, dxItems, dxLoadDir, dxPhoto, dxSubtitle } from "../../../dx/dx-data";

export default {
  name: "DxHero",
  components: { LyIcon, LyPhoto, DxSuggestInput },
  mixins: [dxHome],
  data: () => ({ q: "", category: "", near: "", cities: DX_CITIES, faces: [] }),
  computed: {
    heroPhoto() {
      return slotPhoto("hero-back");
    },
    placeholder() {
      return this.dir.listing?.search_settings?.text?.placeholder || "";
    },
    locationOn() {
      return this.dir.listing?.search_settings?.location?.enabled !== false;
    },
  },
  created() {
    if (!this.heroPhoto) this.loadFaces();
  },
  methods: {
    photo: (it) => dxPhoto(it),
    subtitle: dxSubtitle,
    /* four of the newest profiles with a portrait, from four different specialties when the shop has them */
    async loadFaces() {
      if (!this.shopKey) return;
      try {
        const { items } = await dxItems(this.shopKey, { offset: 0, limit: 24, media_limit: 1, sortBy: "created_at", sortDesc: "true" });
        const withPhoto = items.filter((i) => dxPhoto(i));
        const picks = [];
        const cats = new Set();
        for (const it of withPhoto) {
          if (picks.length >= 4) break;
          if (cats.has(it.category_id)) continue;
          cats.add(it.category_id);
          picks.push(it);
        }
        for (const it of withPhoto) if (picks.length < 4 && !picks.includes(it)) picks.push(it);
        this.faces = picks.length >= 4 ? picks.slice(0, 4) : picks.slice(0, 2);
      } catch {
        this.faces = [];
      }
    },
    retry() {
      dxLoadDir(this.shopKey);
    },
    search() {
      const query = {};
      const q = this.q.trim();
      if (q) query.q = q;
      if (this.near) query.near = this.near;
      this.$router.push({ name: "StorefrontListing", params: this.category ? { category: this.category } : {}, query });
    },
  },
};
</script>
