<!--
  Doctorio – the specialist search (the listing's home and a specialty): the Layout's catalogue.

  Routes are the standard ones: /listing and /listing/:category (slug or id). The whole search state
  lives in the URL so results can be shared and the back button works:
    ?q=…            text search
    ?near=City, ST  center for the radius search; ?near=me uses the browser location, which is kept
                    in memory only and never written to the URL
    ?radius=20      kilometres
    ?sort=newest|popular|rated
    ?f_<key>=value  one entry per filter defined in the shop's listing search settings

  The title band carries the listing's (or the specialty's) own title and description; the filters are the
  shop's own search settings; no result counts are written (nothing about the shop's size).
-->
<template>
  <div class="ly dx-find-page">
    <slot name="header" :center="true"></slot>

    <ly-pt :crumbs="crumbs" :lead="lead" :title="heading" cls="compact dx-pt" />

    <section :aria-label="t('dx.find.results', 'Specialists')" class="dx-sec -tight">
      <div class="wrap dx-find">
        <!-- Filters -->
        <aside :aria-label="t('dx.find.filters', 'Filters')" :class="['dx-box', 'dx-filters', { '-closed': !filtersOpen }]">
          <button :aria-expanded="filtersOpen" class="dx-btn -line -block dx-filters-toggle" type="button" @click="filtersOpen = !filtersOpen">
            <ly-icon name="filter" />{{ filtersOpen ? t("dx.find.hideFilters", "Hide filters") : t("dx.find.filters", "Filters") }}<template v-if="activeCount"> ({{ activeCount }})</template>
          </button>
          <form class="dx-fld" role="search" @submit.prevent="applyText">
            <label for="dx-find-q">{{ t("dx.find.search", "Search") }}</label>
            <span class="dx-inp-btn">
              <dx-suggest-input id="dx-find-q" v-model="q" :cats="categories" :placeholder="placeholder" :shop="shopName">
                <button :aria-label="t('dx.find.search', 'Search')" class="dx-inp-go" type="submit"><ly-icon name="search" /></button>
              </dx-suggest-input>
            </span>
          </form>

          <div class="dx-fld">
            <label for="dx-find-cat">{{ t("dx.find.specialty", "Specialty") }}</label>
            <select id="dx-find-cat" :value="categoryParam" @change="setCategory($event.target.value)">
              <option value="">{{ t("dx.find.allSpecialties", "All specialties") }}</option>
              <option v-for="c in categories" :key="c.id" :value="c.slug || String(c.id)">{{ c.title }}</option>
            </select>
          </div>

          <template v-if="locationEnabled">
            <div class="dx-fld">
              <label for="dx-find-near">{{ t("dx.find.near", "Near") }}</label>
              <select id="dx-find-near" :value="nearValue" @change="setNear($event.target.value)">
                <option value="">{{ t("dx.find.anywhere", "Anywhere") }}</option>
                <option v-if="hasCoords" value="me">{{ t("dx.find.myLocation", "My location") }}</option>
                <option v-for="c in cities" :key="c.label" :value="c.label">{{ c.label }}</option>
              </select>
              <button :disabled="locating" class="dx-textbtn" type="button" @click="useMyLocation">
                <ly-icon name="locate" />{{ locating ? t("dx.find.locating", "Locating…") : t("dx.find.useLocation", "Use my location") }}
              </button>
              <p v-if="locationError" class="dx-note" role="status">{{ locationError }}</p>
            </div>

            <fieldset v-if="center" class="dx-fld">
              <legend>{{ t("dx.find.within", "Within") }}</legend>
              <div class="dx-seg">
                <button v-for="km in radiusOptions" :key="km" :aria-pressed="radius === km" type="button" @click="setQuery({ radius: String(km) })">
                  {{ t("dx.find.km", "{n} km", { n: km }) }}
                </button>
              </div>
            </fieldset>
          </template>

          <template v-for="f in filterDefs" :key="f.key">
            <fieldset v-if="f.options.length <= 4" class="dx-fld">
              <legend data-shop-text>{{ f.label }}</legend>
              <div class="dx-seg">
                <button :aria-pressed="!filterValue(f.key)" type="button" @click="setFilter(f.key, '')">{{ t("dx.find.any", "Any") }}</button>
                <button v-for="o in f.options" :key="o" :aria-pressed="filterValue(f.key) === o" data-shop-text type="button" @click="setFilter(f.key, o)">
                  {{ optionLabel(o) }}
                </button>
              </div>
            </fieldset>
            <div v-else class="dx-fld">
              <label :for="'dx-f-' + f.key" data-shop-text>{{ f.label }}</label>
              <select :id="'dx-f-' + f.key" :value="filterValue(f.key)" @change="setFilter(f.key, $event.target.value)">
                <option value="">{{ t("dx.find.any", "Any") }}</option>
                <option v-for="o in f.options" :key="o" :value="o">{{ optionLabel(o) }}</option>
              </select>
            </div>
          </template>

          <button v-if="hasActiveFilters" class="dx-btn -line -block" type="button" @click="clearAll">{{ t("dx.find.clear", "Clear filters") }}</button>
        </aside>

        <!-- Results -->
        <div :aria-busy="busy" aria-live="polite" class="dx-found">
          <div class="dx-found-hd">
            <p class="dx-found-scope">
              <template v-if="busy">{{ t("dx.find.searching", "Searching…") }}</template>
              <template v-else>{{ scopeLabel }}</template>
            </p>
            <div class="dx-fld -inline">
              <label for="dx-find-sort">{{ t("dx.find.sortBy", "Sort by") }}</label>
              <select id="dx-find-sort" :value="sort" @change="setQuery({ sort: $event.target.value })">
                <option value="newest">{{ t("dx.find.sNewest", "Newest") }}</option>
                <option value="rated">{{ t("dx.find.sRated", "Top rated") }}</option>
                <option value="popular">{{ t("dx.find.sPopular", "Most viewed") }}</option>
              </select>
            </div>
          </div>

          <!-- the words found no one as typed: the list is of the closest spelling that does (dx-data dxSuggest) -->
          <p v-if="loose && !busy && items.length" class="dx-notice dx-found-loose">
            {{ t("dx.find.loose", "No exact match for “{q}”. These are the closest matches, for “{term}”.", { q: query.q, term: loose }) }}
          </p>

          <div v-if="error" class="dx-warn" role="alert">
            {{ error }}
            <button class="dx-textbtn" type="button" @click="fetch(false)">{{ t("dx.find.retry", "Try again") }}</button>
          </div>

          <div v-if="busy && !items.length" class="dx-results">
            <div v-for="i in 4" :key="i" class="dx-skel" style="min-height: 156px"></div>
          </div>

          <ly-empty
            v-else-if="!items.length && !error"
            :text="t('dx.find.noneP', 'Try a wider distance, another specialty, or clear the filters.')"
            :title="t('dx.find.noneT', 'No specialists match these filters')"
            cls="boxed"
            icon="search"
          >
            <template #acts>
              <button class="dx-btn" type="button" @click="clearAll">{{ t("dx.find.clear", "Clear filters") }}</button>
            </template>
          </ly-empty>

          <div v-else class="dx-results">
            <dx-doctor-card v-for="it in items" :key="it.id" :item="it" />
          </div>

          <div v-if="hasMore" class="dx-more">
            <button :disabled="busyMore" class="dx-btn -line" type="button" @click="loadMore">
              {{ busyMore ? t("dx.find.loading", "Loading…") : t("dx.find.more", "Show more") }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import TemplateMixin from "@selldone/components-vue/mixin/template/TemplateMixin.ts";
import { StorefrontSeo } from "../../helpers/StorefrontSeo";
import LyIcon from "../../components/ly/LyIcon.vue";
import LyPt from "../../components/ly/ui/LyPt.vue";
import LyEmpty from "../../components/ly/ui/LyEmpty.vue";
import DxDoctorCard from "../../components/ly/dx/DxDoctorCard.vue";
import DxSuggestInput from "../../components/ly/dx/DxSuggestInput.vue";
import { t } from "../../components/kalio/i18n/kalio-i18n";
import { DX_CITIES, dxCategories, dxItems, dxListingInfo, dxLoadDir, dxSuggest } from "../../components/ly/dx/dx-data";

const PAGE = 12;
/** Browser location for "near me". Deliberately not persisted and not put in the URL. */
let myCoords: { lat: number; lng: number } | null = null;
const SORTS: Record<string, { sortBy: string; sortDesc: boolean }> = {
  newest: { sortBy: "created_at", sortDesc: true },
  rated: { sortBy: "reviews_average_rating", sortDesc: true },
  popular: { sortBy: "views_count", sortDesc: true },
};

export default {
  name: "StorefrontPageListing",
  mixins: [TemplateMixin],
  components: { LyIcon, LyPt, LyEmpty, DxDoctorCard, DxSuggestInput },
  inject: ["$shop"],

  data: () => ({
    listing: null as any,
    categories: [] as any[],
    items: [] as any[],
    total: 0,
    page: 1,
    busy: true,
    busyMore: false,
    error: "",
    seq: 0,
    /* the spelling the list is of when the typed words found no one ("" when the list is of the words themselves) */
    loose: "",

    q: "",
    cities: DX_CITIES,
    filtersOpen: false, // Small screens start with results first; wide screens always show filters (CSS).
    me: myCoords,
    locating: false,
    locationError: "",

    seoNavigation: StorefrontSeo.captureNavigation(),
  }),

  computed: {
    shopName(): string {
      return String((this as any).$shop?.name || "");
    },
    query(): Record<string, any> {
      return (this.$route.query || {}) as Record<string, any>;
    },
    categoryParam(): string {
      return String((this.$route.params as any)?.category || "");
    },
    category(): any {
      const p = this.categoryParam.toLowerCase();
      if (!p) return null;
      return (
        this.categories.find((c: any) => String(c.slug || "").toLowerCase() === p) ||
        this.categories.find((c: any) => String(c.id) === p) ||
        null
      );
    },
    placeholder(): string {
      return this.listing?.search_settings?.text?.placeholder || t("dx.find.qLabel", "Name, specialty or clinic");
    },
    filterDefs(): { key: string; label: string; options: string[] }[] {
      const list = this.listing?.search_settings?.filters;
      return (Array.isArray(list) ? list : [])
        .filter((f: any) => f?.key && Array.isArray(f.options) && f.options.length)
        .map((f: any) => ({ key: String(f.key), label: f.label || f.key, options: f.options.map(String) }));
    },
    activeFilters(): Record<string, string> {
      const out: Record<string, string> = {};
      for (const f of this.filterDefs) {
        const v = this.query[`f_${f.key}`];
        if (typeof v === "string" && f.options.includes(v)) out[f.key] = v;
      }
      return out;
    },
    locationEnabled(): boolean {
      return this.listing?.search_settings?.location?.enabled !== false;
    },
    radiusOptions(): number[] {
      const o = this.listing?.search_settings?.location?.options_km;
      return Array.isArray(o) && o.length ? o.map(Number) : [5, 10, 20, 50, 100];
    },
    radius(): number {
      const n = parseInt(String(this.query.radius || ""), 10);
      if (this.radiusOptions.includes(n)) return n;
      return Number(this.listing?.search_settings?.location?.default_radius_km) || 20;
    },
    hasCoords(): boolean {
      return this.query.near === "me" && !!this.me;
    },
    center(): { lat: number; lng: number; label: string; me: boolean } | null {
      if (this.hasCoords) return { lat: this.me!.lat, lng: this.me!.lng, label: "", me: true };
      const city = this.cities.find((c: any) => c.label === this.query.near);
      return city ? { lat: city.lat, lng: city.lng, label: city.label, me: false } : null;
    },
    nearValue(): string {
      return this.hasCoords ? "me" : this.center?.label || "";
    },
    sort(): string {
      return SORTS[this.query.sort] ? String(this.query.sort) : "newest";
    },
    heading(): string {
      return this.category?.title || this.listing?.title || t("dx.find.title", "Find a specialist");
    },
    lead(): string {
      return String((this.category ? this.category.description : this.listing?.description) || "");
    },
    crumbs(): any[] {
      const all = this.listing?.title || t("dx.find.title", "Find a specialist");
      return this.category ? [{ label: all, to: { name: "StorefrontListing" } }, { label: this.category.title }] : [{ label: all }];
    },
    /** What the results are narrowed to, in words (never a count of the shop's profiles). */
    scopeLabel(): string {
      const parts: string[] = [];
      if (this.query.q) parts.push(t("dx.find.scopeQ", "Results for “{q}”", { q: String(this.query.q) }));
      if (this.center && this.locationEnabled)
        parts.push(
          this.center.me
            ? t("dx.find.scopeMe", "Within {n} km of you", { n: this.radius })
            : t("dx.find.scopeNear", "Within {n} km of {place}", { n: this.radius, place: this.center.label }),
        );
      /* how many the search or the filters found (1.1.13, from Listio's buyer test): only when something narrows the
         list, so it is a count of the matches and still never a count of the shop's profiles */
      const count = this.hasActiveFilters && this.total > 0 ? t("dx.find.count", { one: "1 specialist", other: "{n} specialists" }, { n: this.total }) : "";
      if (!parts.length && !count) parts.push(this.category ? t("dx.find.scopeCat", "Every specialist in this specialty") : t("dx.find.scopeAll", "Every specialist"));
      if (count) parts.unshift(count);
      return parts.join(" · ");
    },
    hasActiveFilters(): boolean {
      return !!(this.query.q || this.center || Object.keys(this.activeFilters).length || this.categoryParam);
    },
    activeCount(): number {
      return Object.keys(this.activeFilters).length + (this.query.q ? 1 : 0) + (this.center ? 1 : 0) + (this.categoryParam ? 1 : 0);
    },
    hasMore(): boolean {
      return this.items.length < this.total;
    },
    /** One key for everything that changes the result set. */
    searchKey(): string {
      return JSON.stringify([
        this.categoryParam, this.category?.id || null, this.query.q || "", this.center, this.radius,
        this.sort, this.activeFilters,
      ]);
    },
  },

  watch: {
    searchKey() {
      if (this.categories.length || !this.categoryParam) this.fetch(false);
      this.updateSeo();
    },
    "query.q": {
      immediate: true,
      handler(v) {
        this.q = typeof v === "string" ? v : "";
      },
    },
    "$route.fullPath"() {
      this.seoNavigation = StorefrontSeo.captureNavigation();
    },
  },

  created() {
    this.boot();
  },

  methods: {
    t,
    async boot() {
      if (!this.shopName) return;
      dxLoadDir(this.shopName);
      try {
        const [listing, categories] = await Promise.all([dxListingInfo(this.shopName), dxCategories(this.shopName)]);
        this.listing = listing;
        this.categories = categories;
        this.updateSeo();
      } catch (e: any) {
        this.error = e?.message || t("dx.find.unavailable", "The directory could not be loaded.");
      }
      this.fetch(false);
    },

    updateSeo() {
      StorefrontSeo.updateListing(this.listing, (this as any).$shop, this.seoNavigation, this.category);
    },

    params() {
      const { sortBy, sortDesc } = SORTS[this.sort];
      const p: Record<string, any> = {
        offset: (this.page - 1) * PAGE,
        limit: PAGE,
        media_limit: 1,
        sortBy,
        sortDesc: sortDesc ? "true" : "false",
      };
      if (this.category) p.category_id = this.category.id;
      if (this.query.q) p.search = this.loose || String(this.query.q);
      if (this.center && this.locationEnabled) {
        p.lat = this.center.lat;
        p.lng = this.center.lng;
        p.radius_km = this.radius;
      }
      if (Object.keys(this.activeFilters).length) p.filters = this.activeFilters;
      return p;
    },

    async fetch(append: boolean) {
      if (!this.shopName) return;
      // An unknown category slug must not silently show every specialist.
      if (this.categoryParam && this.categories.length && !this.category) {
        this.items = [];
        this.total = 0;
        this.busy = false;
        this.error = t("dx.find.noSpecialty", "This specialty does not exist.");
        return;
      }
      const seq = ++this.seq;
      if (!append) {
        this.page = 1;
        this.busy = true;
        this.loose = "";
      } else this.busyMore = true;
      this.error = "";
      try {
        let { items, total } = await dxItems(this.shopName, this.params());
        if (seq !== this.seq) return;
        /* the words found no one: the closest spelling that does, with the page's own specialty, place and filters */
        if (!append && !items.length && this.query.q) {
          const { search, offset, limit, ...rest } = this.params();
          const near = await dxSuggest(this.shopName, String(this.query.q), PAGE, rest);
          if (seq !== this.seq) return;
          if (!near.exact) {
            this.loose = near.term;
            items = near.items;
            total = near.total;
          }
        }
        this.total = total;
        if (!append) this.items = items;
        else {
          const seen = new Set(this.items.map((i: any) => i.id));
          this.items = this.items.concat(items.filter((i: any) => !seen.has(i.id)));
        }
      } catch (e: any) {
        if (seq !== this.seq) return;
        this.error = e?.response?.data?.message || e?.message || t("dx.find.failed", "The search did not finish.");
        if (append) this.page -= 1;
      } finally {
        if (seq === this.seq) {
          this.busy = false;
          this.busyMore = false;
        }
      }
    },

    loadMore() {
      if (!this.hasMore || this.busyMore) return;
      this.page += 1;
      this.fetch(true);
    },

    //―――――――――――――――――――――― URL state ――――――――――――――――――――

    setQuery(patch: Record<string, string | null>) {
      const query: Record<string, any> = { ...this.query };
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === "") delete query[k];
        else query[k] = v;
      }
      this.$router.push({ name: "StorefrontListing", params: this.$route.params, query });
    },
    applyText() {
      this.setQuery({ q: String(this.q || "").trim() || null });
    },
    setCategory(value: string) {
      this.$router.push({ name: "StorefrontListing", params: value ? { category: value } : {}, query: this.query });
    },
    setNear(value: string) {
      if (value === "me") return;
      this.locationError = "";
      this.setQuery({ near: value || null, radius: value ? String(this.radius) : null });
    },
    filterValue(key: string): string {
      return this.activeFilters[key] || "";
    },
    setFilter(key: string, value: string) {
      this.setQuery({ [`f_${key}`]: value || null });
    },
    optionLabel(o: string): string {
      return o.length ? o.charAt(0).toUpperCase() + o.slice(1) : o;
    },
    clearAll() {
      this.q = "";
      this.locationError = "";
      this.$router.push({ name: "StorefrontListing", params: {}, query: {} });
    },
    useMyLocation() {
      this.locationError = "";
      if (!navigator.geolocation) {
        this.locationError = t("dx.find.noGeo", "Your browser does not share a location. Pick a city instead.");
        return;
      }
      this.locating = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.locating = false;
          myCoords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          this.me = myCoords;
          this.setQuery({ near: "me", radius: String(this.radius) });
        },
        () => {
          this.locating = false;
          this.locationError = t("dx.find.geoBlocked", "Location is blocked. Pick a city instead.");
        },
        { timeout: 8000, maximumAge: 600000 },
      );
    },
  },
};
</script>
