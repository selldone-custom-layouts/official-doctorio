<!--
  Doctorio – a specialist's profile (/listing/:category/:item, item = "slug-id" or "id").

  Profile data: the storefront listing item. Booking: the SERVICE product named in item.meta.product_id,
  drawn by DxBooking. Reviews and "send a message" reuse the stock listing components so their
  auth, validation and moderation behavior stays exactly as the platform defines it. A rating shows only when
  the profile has real reviews. On a phone the booking box comes right after the head card.
-->
<template>
  <div class="ly dx-prof-page">
    <slot name="header" :center="true"></slot>

    <ly-pt :crumbs="crumbs" cls="slim dx-pt" />

    <section :aria-label="item?.title || t('dx.pf.profile', 'Profile')" class="dx-sec -tight">
      <div class="wrap">
        <div v-if="loading" class="dx-prof">
          <div class="dx-skel dx-prof-head" style="min-height: 220px"></div>
          <div class="dx-skel dx-prof-side" style="min-height: 420px"></div>
          <div class="dx-skel dx-prof-main" style="min-height: 320px"></div>
        </div>

        <ly-empty
          v-else-if="!item"
          :text="error || t('dx.pf.goneP', 'It may have been removed or is not published yet.')"
          :title="t('dx.pf.goneT', 'This profile is not available')"
          cls="boxed"
          icon="user"
          tag="h1"
        >
          <template #acts>
            <router-link :to="{ name: 'StorefrontListing' }" class="dx-btn">{{ t("dx.pf.browse", "Browse specialists") }}</router-link>
            <button class="dx-btn -line" type="button" @click="load">{{ t("dx.find.retry", "Try again") }}</button>
          </template>
        </ly-empty>

        <div v-else class="dx-prof">
          <!-- who -->
          <header class="dx-box dx-prof-head">
            <div class="dx-prof-av">
              <img v-if="photo" :alt="item.title" :src="photo" decoding="async" />
              <span v-else aria-hidden="true" class="dx-doc-no"><ly-icon name="user" /></span>
            </div>
            <div class="dx-prof-id">
              <h1 class="dx-prof-h"><bdi>{{ item.title }}</bdi></h1>
              <p class="dx-prof-sub" data-shop-text>
                <bdi>{{ sub.specialty }}</bdi><template v-if="sub.clinic"> · <bdi>{{ sub.clinic }}</bdi></template>
              </p>
              <div class="dx-tags">
                <span v-if="place" class="dx-tag" data-shop-text><ly-icon name="pin" />{{ place }}</span>
                <span v-if="item.reviews_count > 0" class="dx-tag -star">
                  <ly-icon name="star" />{{ Number(item.reviews_average_rating).toFixed(1) }}
                  <span>({{ item.reviews_count }})</span>
                </span>
                <span v-for="b in itemBadges" :key="b.id" class="dx-tag -ok" data-shop-text><ly-icon name="check" />{{ b.title }}</span>
                <span v-for="v in visitChips" :key="v" class="dx-tag -ok" data-shop-text>{{ v }}</span>
              </div>
              <p class="dx-prof-fee">
                <span v-if="depositLabel || agreed">{{ t("dx.dep.from", "from") }}</span> <b class="money">{{ fee }}</b> <span>{{ t("ly.card.perLow", "per {unit}", { unit: item.price_unit || t("dx.card.visit", "visit") }) }}</span>
              </p>
              <!-- the clinic sets the fee after the request: nothing is charged at booking -->
              <p v-if="agreed" class="dx-prof-dep">
                <b>{{ t("dx.req.head", "No payment to book") }}</b>
                <span>{{ t("dx.pc.headRest", "You pay the clinic at your visit.") }}</span>
              </p>
              <!-- deposit mode: the visit's offer price is lower than this fee -->
              <p v-else-if="depositLabel" class="dx-prof-dep">
                <b>{{ t("dx.dep.toBookAmount", "Deposit to book: {amount}", { amount: depositLabel }) }}</b>
                <span>{{ t("dx.dep.headRest", "The clinic bills the rest of the fee and any extra services.") }}</span>
              </p>
            </div>
          </header>

          <!-- booking -->
          <aside :aria-label="t('dx.bk.title', 'Book a visit')" class="dx-prof-side">
            <dx-booking
              :fee="item.price"
              :fee-currency="item.currency || ''"
              :fee-unit="item.price_unit || ''"
              :item-id="item.id"
              :product-id="meta.product_id || null"
              :session-min="meta.session_min || null"
              @loaded="visitProduct = $event"
            />
            <button :aria-pressed="compared" class="dx-btn -line -block" type="button" @click="toggleCompare">
              <ly-icon name="compare" />{{ compared ? t("dx.card.uncompare", "Remove from compare") : t("dx.pf.addCompare", "Add to compare") }}
            </button>
          </aside>

          <!-- the profile -->
          <div class="dx-prof-main">
            <section v-if="about.bio || about.services.length" class="dx-box">
              <h2 class="dx-t">{{ t("dx.pf.about", "About") }}</h2>
              <p v-if="about.bio" class="dx-prose" data-shop-text>{{ about.bio }}</p>
              <template v-if="about.services.length">
                <h3 class="dx-t -sm">{{ t("dx.pf.services", "Services") }}</h3>
                <ul class="dx-ticks" data-shop-text>
                  <li v-for="s in about.services" :key="s"><ly-icon name="check" /><span>{{ s }}</span></li>
                </ul>
              </template>
            </section>

            <section v-if="details.length" class="dx-box">
              <h2 class="dx-t">{{ t("dx.pf.details", "Details") }}</h2>
              <dl class="dx-spec">
                <template v-for="row in details" :key="row.k">
                  <dt>{{ row.k }}</dt>
                  <dd data-shop-text>{{ row.v }}</dd>
                </template>
              </dl>
            </section>

            <section v-if="item.address || hours.length" class="dx-box">
              <h2 class="dx-t">{{ t("dx.pf.where", "Location and hours") }}</h2>
              <p v-if="item.address" class="dx-prof-addr" data-shop-text><ly-icon name="pin" /><span>{{ item.address }}</span></p>
              <p v-if="mapUrl" class="dx-note">
                <a :href="mapUrl" class="dx-textbtn" rel="noopener noreferrer" target="_blank"><ly-icon name="out" />{{ t("dx.pf.map", "Open in maps") }}</a>
                {{ t("dx.pf.approx", "Approximate location") }}
              </p>
              <dl v-if="hours.length" class="dx-spec -hours">
                <template v-for="h in hours" :key="h.day">
                  <dt>{{ h.day }}</dt>
                  <dd dir="ltr">{{ h.hours }}</dd>
                </template>
              </dl>
            </section>

            <section class="dx-box dx-sd">
              <h2 class="dx-t">{{ t("dx.pf.reviews", "Reviews") }}</h2>
              <s-storefront-listing-item-reviews :item-id="itemId" />
            </section>

            <section class="dx-box dx-sd">
              <h2 class="dx-t">{{ t("dx.pf.ask", "Ask a question before you book") }}</h2>
              <dx-ask :item-id="itemId" :name="item.title" />
            </section>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import TemplateMixin from "@selldone/components-vue/mixin/template/TemplateMixin.ts";
import SStorefrontListingItemReviews from "@selldone/components-vue/backoffice/listing/item/SStorefrontListingItemReviews.vue";
import { ListingCompareBus, ListingCompareStore } from "@selldone/components-vue/storefront/listing/compare/ListingCompareStore";
import { StorefrontSeo } from "../../../helpers/StorefrontSeo";
import LyIcon from "../../../components/ly/LyIcon.vue";
import LyPt from "../../../components/ly/ui/LyPt.vue";
import LyEmpty from "../../../components/ly/ui/LyEmpty.vue";
import DxBooking from "../../../components/ly/dx/DxBooking.vue";
import DxAsk from "../../../components/ly/dx/DxAsk.vue";
import { t } from "../../../components/kalio/i18n/kalio-i18n";
import {
  dxBadges,
  dxCategoryRoute,
  dxDescription,
  dxDir,
  dxHours,
  dxIsAgreed,
  dxIsDeposit,
  dxItem,
  dxLoadDir,
  dxMoney,
  dxOffer,
  dxPhoto,
  dxPlace,
  dxSlotMinutes,
  dxSubtitle,
} from "../../../components/ly/dx/dx-data";

export default {
  name: "StorefrontPageListingItem",
  mixins: [TemplateMixin],
  components: { LyIcon, LyPt, LyEmpty, DxBooking, DxAsk, SStorefrontListingItemReviews },
  inject: ["$shop"],

  data: () => ({
    loading: true,
    error: "",
    item: null as any,
    /** the visit's product, as the booking box read it (its offer price is what a booking charges) */
    visitProduct: null as any,
    badges: [] as any[],
    compared: false,
    compareHandler: null as null | ((e: any) => void),
    seq: 0,
    dir: dxDir,
    seoNavigation: StorefrontSeo.captureNavigation(),
  }),

  computed: {
    shopName(): string {
      return String((this as any).$shop?.name || "");
    },
    itemId(): number {
      const s = String((this.$route.params as any)?.item || "").trim();
      const m = s.match(/(\d+)\s*$/);
      const id = m ? parseInt(m[1], 10) : parseInt(s, 10);
      return Number.isFinite(id) ? id : 0;
    },
    meta(): any {
      return this.item?.meta && typeof this.item.meta === "object" ? this.item.meta : {};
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
      return dxMoney(this.item?.price, this.item?.currency);
    },
    /** The clinic sets this visit's fee after the request (the product's pricing mode is not FIX). */
    agreed(): boolean {
      return !!this.item && Number(this.visitProduct?.id) === Number(this.meta.product_id) && dxIsAgreed(this.visitProduct);
    },
    /** Deposit mode: the visit's offer price, when it is lower than the profile's fee ("" otherwise). */
    depositLabel(): string {
      const offer = dxOffer(this.visitProduct);
      if (!offer || !this.item || this.agreed || Number(this.visitProduct?.id) !== Number(this.meta.product_id)) return "";
      return dxIsDeposit(offer.price, this.item.price, offer.currency, this.item.currency || "") ? dxMoney(offer.price, offer.currency || undefined) : "";
    },
    hours() {
      return dxHours(this.item);
    },
    crumbs(): any[] {
      const out: any[] = [{ label: this.dir.listing?.title || t("dx.find.title", "Find a specialist"), to: { name: "StorefrontListing" } }];
      if (this.item?.category) out.push({ label: this.item.category.title, to: dxCategoryRoute(this.item.category) });
      if (this.item) out.push({ label: this.item.title });
      return out;
    },
    itemBadges(): any[] {
      const ids = Array.isArray(this.item?.badge_ids) ? this.item.badge_ids.map(Number) : [];
      return this.badges.filter((b: any) => ids.includes(Number(b.id)));
    },
    /* the visit types not already said by a badge ("Video visits" and "Video" stood side by side: seen live, 23 Dec 2026) */
    visitChips(): string[] {
      const norm = (x: any) =>
        String(x || "")
          .toLowerCase()
          .replace(/\bvisits?\b/g, "")
          .replace(/[^a-z0-9]+/g, "");
      const said = new Set(this.itemBadges.map((b: any) => norm(b.title)));
      const types = Array.isArray(this.meta?.visit_types) ? this.meta.visit_types : [];
      return types.map(String).filter((v: string) => !said.has(norm(v)));
    },
    details(): { k: string; v: string }[] {
      const m = this.meta;
      /* the visit's own length once the clinic set one (Selldone's slot_minutes), else the profile's */
      const own = Number(this.visitProduct?.id) === Number(m.product_id) ? dxSlotMinutes(this.visitProduct?.outputs) : 60;
      const length = own < 60 ? own : Number(m.session_min) || 0;
      const rows = [
        { k: t("dx.pf.dSpecialty", "Specialty"), v: m.specialty },
        { k: t("dx.pf.dClinic", "Clinic"), v: m.clinic },
        { k: t("dx.pf.dCity", "City"), v: dxPlace(this.item) },
        { k: t("dx.pf.dExperience", "Experience"), v: m.experience_years ? t("dx.pf.years", { one: "{n} year", other: "{n} years" }, { n: Number(m.experience_years) }) : "" },
        { k: t("dx.pf.dLanguages", "Languages"), v: Array.isArray(m.languages) ? m.languages.join(", ") : "" },
        { k: t("dx.pf.dEducation", "Education"), v: m.education },
        { k: t("dx.pf.dLicense", "License"), v: m.license },
        { k: t("dx.pf.dLength", "Visit length"), v: length ? t("dx.bk.minutes", "{n} min", { n: length }) : "" },
      ];
      return rows.filter((r) => r.v).map((r) => ({ k: r.k, v: String(r.v) }));
    },
    mapUrl(): string {
      const lat = parseFloat(this.item?.lat);
      const lng = parseFloat(this.item?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return "";
      return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=14/${lat}/${lng}`;
    },
  },

  watch: {
    itemId: {
      immediate: true,
      handler() {
        this.load();
      },
    },
    "$route.fullPath"() {
      this.seoNavigation = StorefrontSeo.captureNavigation();
    },
  },

  created() {
    dxLoadDir(this.shopName);
    this.compareHandler = () => this.syncCompare();
    ListingCompareBus.on(this.compareHandler);
  },

  beforeUnmount() {
    if (this.compareHandler) ListingCompareBus.off(this.compareHandler);
    this.seq++;
  },

  methods: {
    t,
    async load() {
      const seq = ++this.seq;
      this.loading = true;
      this.error = "";
      this.item = null;
      this.visitProduct = null;
      if (!this.itemId || !this.shopName) {
        this.loading = false;
        return;
      }
      try {
        const [item, badges] = await Promise.all([dxItem(this.shopName, this.itemId), dxBadges(this.shopName).catch(() => [])]);
        if (seq !== this.seq) return;
        this.item = item;
        this.badges = badges;
        this.syncCompare();
        if (item) StorefrontSeo.updateListingItem(item, (this as any).$shop, this.seoNavigation);
      } catch (e: any) {
        if (seq !== this.seq) return;
        this.error = e?.response?.status === 404 ? "" : e?.message || "";
      } finally {
        if (seq === this.seq) this.loading = false;
      }
    },

    syncCompare() {
      this.compared = !!this.item && ListingCompareStore.has(this.shopName, Number(this.item.id));
    },
    toggleCompare() {
      if (!this.item) return;
      ListingCompareStore.toggle(this.shopName, this.item);
      this.syncCompare();
    },
  },
};
</script>
