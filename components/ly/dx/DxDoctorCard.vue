<!--
  Doctorio – one specialist in the search results (and on the home, compact).
  Data comes from the storefront listing items endpoint; the compare toggle uses the standard listing compare
  store so the compare bar and page keep working. A rating shows only when the profile has real reviews; "Next
  available" comes from the visit's live schedule and capacity, asked for once the card scrolls into view.
-->
<template>
  <article :class="['dx-doc', { '-mini': mini }]">
    <router-link :to="route" class="dx-doc-ph" :aria-label="item.title" tabindex="-1">
      <img v-if="photo" :src="photo" :alt="item.title" loading="lazy" decoding="async" />
      <span v-else aria-hidden="true" class="dx-doc-no"><ly-icon name="user" /></span>
    </router-link>

    <div class="dx-doc-info">
      <h3 class="dx-doc-n">
        <router-link :to="route"><bdi>{{ item.title }}</bdi></router-link>
      </h3>
      <p class="dx-doc-sub" data-shop-text>
        <bdi>{{ sub.specialty }}</bdi><template v-if="sub.clinic && !mini"> · <bdi>{{ sub.clinic }}</bdi></template>
      </p>
      <div v-if="!mini" class="dx-tags">
        <span v-if="place" class="dx-tag" data-shop-text><ly-icon name="pin" />{{ place }}</span>
        <span v-if="item.category" class="dx-tag" data-shop-text>{{ item.category.title }}</span>
        <span v-if="item.reviews_count > 0" class="dx-tag -star">
          <ly-icon name="star" />{{ Number(item.reviews_average_rating).toFixed(1) }}
          <span>({{ item.reviews_count }})</span>
        </span>
      </div>
      <p v-if="!mini && about.bio" class="dx-doc-desc" data-shop-text>{{ about.bio }}</p>
      <p v-if="mini" class="dx-doc-meta">
        <span class="money">{{ fee }}</span><template v-if="place"> · <span data-shop-text>{{ place }}</span></template>
      </p>
      <p v-if="!mini" class="dx-next" :class="{ '-none': opening && opening.state !== 'open' }" aria-live="polite">
        <template v-if="opening?.state === 'open'"><ly-icon name="cal" />{{ t("dx.card.next", "Next available: {when}", { when: openingLabel }) }}</template>
        <template v-else-if="opening?.state === 'full'">{{ t("dx.card.noTimes", "No open times in the next 3 weeks") }}</template>
      </p>
    </div>

    <div v-if="!mini" class="dx-doc-side">
      <div class="dx-doc-fee">
        <b class="money">{{ fee }}</b>
        <span>{{ t("ly.card.perLow", "per {unit}", { unit: item.price_unit || t("dx.card.visit", "visit") }) }}</span>
      </div>
      <router-link :to="route" class="dx-btn">{{ t("dx.card.seeTimes", "See times") }}</router-link>
      <button type="button" class="dx-textbtn" :aria-pressed="compared" @click="toggleCompare">
        <ly-icon name="compare" />{{ compared ? t("dx.card.uncompare", "Remove from compare") : t("dx.card.compare", "Compare") }}
      </button>
    </div>
  </article>
</template>

<script lang="ts">
import { ListingCompareBus, ListingCompareStore } from "@selldone/components-vue/storefront/listing/compare/ListingCompareStore";
import LyIcon from "../LyIcon.vue";
import { t } from "../../kalio/i18n/kalio-i18n";
import { type DxOpening, dxDescription, dxItemRoute, dxMoney, dxNextOpening, dxOpeningLabel, dxPhoto, dxPlace, dxSubtitle } from "./dx-data";

export default {
  name: "DxDoctorCard",
  components: { LyIcon },
  inject: ["$shop"],
  props: {
    item: { type: Object, required: true },
    /** the compact card of the home's row: portrait, name, specialty, fee and city */
    mini: { type: Boolean, default: false },
  },
  data: () => ({
    compared: false,
    compareHandler: null as null | ((e: any) => void),
    /** First bookable time; asked for only once the card scrolls into view. */
    opening: null as DxOpening | null,
    observer: null as IntersectionObserver | null,
  }),
  computed: {
    shopName(): string {
      return String((this as any).$shop?.name || "");
    },
    route() {
      return dxItemRoute(this.item);
    },
    photo(): string {
      return dxPhoto(this.item);
    },
    sub() {
      return dxSubtitle(this.item);
    },
    about() {
      return dxDescription(this.item);
    },
    place(): string {
      return dxPlace(this.item);
    },
    fee(): string {
      return dxMoney(this.item.price, this.item.currency);
    },
    openingLabel(): string {
      return dxOpeningLabel(this.opening);
    },
  },
  created() {
    this.syncCompare();
    this.compareHandler = () => this.syncCompare();
    ListingCompareBus.on(this.compareHandler);
  },
  mounted() {
    if (this.mini) return;
    if (typeof IntersectionObserver === "undefined") {
      this.loadOpening();
      return;
    }
    this.observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        this.observer?.disconnect();
        this.observer = null;
        this.loadOpening();
      },
      { rootMargin: "200px" },
    );
    this.observer.observe(this.$el as Element);
  },
  beforeUnmount() {
    if (this.compareHandler) ListingCompareBus.off(this.compareHandler);
    this.observer?.disconnect();
    this.observer = null;
  },
  methods: {
    t,
    async loadOpening() {
      if (!this.shopName) return;
      const id = this.item.id;
      try {
        const opening = await dxNextOpening(this.shopName, id, (this as any).$shop?.model === "marketplace");
        if (id === this.item.id) this.opening = opening;
      } catch {
        // The card works without it; the profile page shows the full calendar.
      }
    },
    syncCompare() {
      this.compared = !!this.shopName && ListingCompareStore.has(this.shopName, Number(this.item.id));
    },
    toggleCompare() {
      if (!this.shopName) return;
      ListingCompareStore.toggle(this.shopName, this.item);
      this.syncCompare();
    },
  },
};
</script>
