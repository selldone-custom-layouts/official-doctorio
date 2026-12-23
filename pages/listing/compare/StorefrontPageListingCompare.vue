<!--
  Doctorio – compare specialists (/listing/compare): the chosen profiles side by side, from the listing's own
  compare endpoint and the standard compare store. Rows show only what at least one profile has; a rating row only
  when a profile has real reviews. With fewer than two chosen, a designed empty state.
-->
<template>
  <div class="ly dx-find-page dx-compare-page">
    <ly-pt
      :crumbs="[{ label: dir.listing?.title || t('dx.find.title', 'Find a specialist'), to: { name: 'StorefrontListing' } }, { label: t('dx.cmp.crumb', 'Compare') }]"
      :lead="t('dx.cmp.lead', 'The specialists you chose, side by side, from their own profiles.')"
      :title="t('dx.cmp.title', 'Compare specialists')"
      cls="compact dx-pt"
    />
    <section :aria-label="t('dx.cmp.title', 'Compare specialists')" class="dx-sec -tight">
      <div class="wrap">
        <p v-if="error_text" class="dx-warn" role="alert">{{ error_text }}</p>
        <div v-if="busy && !items.length" class="dx-skel" style="min-height: 320px"></div>

        <ly-empty
          v-else-if="items.length < 2"
          :text="
            items.length
              ? t('dx.cmp.oneP', '{name} is chosen. Add another specialist from the search to compare them.', { name: items[0].title })
              : t('dx.cmp.emptyP', 'Use Compare on a specialist’s card or profile, then come back here.')
          "
          :title="t('dx.cmp.emptyT', 'Choose two or more specialists')"
          cls="boxed"
          icon="compare"
          tag="h2"
        >
          <template #acts>
            <router-link :to="{ name: 'StorefrontListing' }" class="dx-btn">{{ t("dx.find.title", "Find a specialist") }}</router-link>
            <button v-if="items.length" class="dx-btn -line" type="button" @click="clear">{{ t("dx.cmp.clear", "Clear") }}</button>
          </template>
        </ly-empty>

        <div v-else class="dx-box dx-cmp">
          <div class="dx-cmp-hd">
            <router-link :to="{ name: 'StorefrontListing' }" class="dx-textbtn"><ly-icon name="back" />{{ t("dx.cmp.back", "Back to the search") }}</router-link>
            <button :disabled="busy" class="dx-textbtn" type="button" @click="clear"><ly-icon name="trash" />{{ t("dx.cmp.clear", "Clear") }}</button>
          </div>
          <div class="dx-cmp-scroll">
            <table class="dx-cmp-t">
              <thead>
                <tr>
                  <td></td>
                  <th v-for="it in items" :key="'h' + it.id" scope="col">
                    <div class="dx-cmp-who">
                      <router-link :to="itemTo(it)" aria-hidden="true" class="dx-cmp-ph" tabindex="-1"><img v-if="photo(it)" :src="photo(it)" alt="" /></router-link>
                      <div>
                        <router-link :to="itemTo(it)" class="dx-cmp-n"><bdi>{{ it.title }}</bdi></router-link>
                        <span data-shop-text>{{ it.category?.title }}</span>
                      </div>
                      <button :aria-label="t('dx.cmp.remove', 'Remove {name} from compare', { name: it.title || '' })" class="ibtn" type="button" @click="remove(it.id)"><ly-icon name="close" /></button>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody data-shop-text>
                <tr>
                  <th scope="row">{{ t("dx.pf.dSpecialty", "Specialty") }}</th>
                  <td v-for="it in items" :key="'s' + it.id">{{ sub(it) || "—" }}</td>
                </tr>
                <tr>
                  <th scope="row">{{ t("dx.bk.fee", "Fee") }}</th>
                  <td v-for="it in items" :key="'p' + it.id" class="money">{{ fee(it) || "—" }}</td>
                </tr>
                <tr v-if="any('reviews')">
                  <th scope="row">{{ t("dx.pf.reviews", "Reviews") }}</th>
                  <td v-for="it in items" :key="'r' + it.id">
                    <template v-if="Number(it.reviews_count) > 0">{{ Number(it.reviews_average_rating).toFixed(1) }} ({{ it.reviews_count }})</template>
                    <template v-else>{{ t("dx.cmp.noReviews", "No reviews yet") }}</template>
                  </td>
                </tr>
                <tr>
                  <th scope="row">{{ t("dx.cmp.where", "Where") }}</th>
                  <td v-for="it in items" :key="'a' + it.id">{{ it.address || place(it) || "—" }}</td>
                </tr>
                <tr v-if="any('tel')">
                  <th scope="row">{{ t("dx.cmp.phone", "Phone") }}</th>
                  <td v-for="it in items" :key="'t' + it.id" dir="ltr">{{ it.tel || "—" }}</td>
                </tr>
                <tr v-if="any('website')">
                  <th scope="row">{{ t("dx.cmp.website", "Website") }}</th>
                  <td v-for="it in items" :key="'w' + it.id">{{ domain(it.website) || "—" }}</td>
                </tr>
                <tr v-for="k in metaKeys" :key="'m' + k">
                  <th scope="row">{{ humanize(k) }}</th>
                  <td v-for="it in items" :key="'m' + k + it.id">{{ renderMeta(it?.meta?.[k]) }}</td>
                </tr>
                <tr>
                  <td></td>
                  <td v-for="it in items" :key="'b' + it.id">
                    <router-link :to="itemTo(it)" class="dx-btn">{{ t("dx.card.seeTimes", "See times") }}</router-link>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script lang="ts">
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import { ListingCompareStore } from "@selldone/components-vue/storefront/listing/compare/ListingCompareStore";
import { t } from "../../../components/kalio/i18n/kalio-i18n";
import LyIcon from "../../../components/ly/LyIcon.vue";
import LyPt from "../../../components/ly/ui/LyPt.vue";
import LyEmpty from "../../../components/ly/ui/LyEmpty.vue";
import { dxDir, dxItemRoute, dxLoadDir, dxMoney, dxPhoto, dxPlace, dxSubtitle } from "../../../components/ly/dx/dx-data";

declare const window: any;
declare const axios: any;

export default {
  name: "StorefrontPageListingCompare",

  components: { LyIcon, LyPt, LyEmpty },
  inject: ["$shop"],

  data: () => ({
    dir: dxDir,
    busy: false,
    error_text: "",
    items: [] as any[],
  }),

  computed: {
    shop(): any {
      return (this as any).$shop;
    },

    shopName(): string {
      return String(this.shop?.name || "").trim();
    },

    idsFromQuery(): number[] {
      const q: any = (this as any).$route?.query?.ids;

      if (Array.isArray(q)) {
        return q.map((x) => parseInt(String(x), 10)).filter((n) => Number.isFinite(n) && n > 0);
      }

      const s = String(q || "").trim();
      if (!s) return [];
      return s.split(",").map((x) => parseInt(x.trim(), 10)).filter((n) => Number.isFinite(n) && n > 0);
    },

    metaKeys(): string[] {
      const out = new Set<string>();

      (this.items || []).forEach((it: any) => {
        const meta = it?.meta;
        if (!meta || typeof meta !== "object" || Array.isArray(meta)) return;

        Object.keys(meta).forEach((k) => {
          // the visit's product id and code are the shop's own links, and the specialty has its row above
          if (!["product_id", "sku", "specialty"].includes(k)) out.add(k);
        });
      });

      return Array.from(out).sort((a, b) => a.localeCompare(b));
    },
  },

  created() {
    dxLoadDir(this.shopName);
    this.load();
  },

  watch: {
    "$route.query.ids": {
      deep: false,
      handler() {
        this.load();
      },
    },
  },

  methods: {
    t,
    itemTo: dxItemRoute,
    photo: (it: any) => dxPhoto(it, 128) || dxPhoto(it),
    sub: (it: any) => dxSubtitle(it).specialty,
    place: dxPlace,
    fee(it: any): string {
      return it?.price == null ? "" : dxMoney(it.price, it.currency) + (it.price_unit ? " " + t("ly.card.perLow", "per {unit}", { unit: it.price_unit }) : "");
    },
    any(key: string): boolean {
      return (this.items || []).some((it: any) => (key === "reviews" ? Number(it.reviews_count) > 0 : !!it[key]));
    },

    load() {
      const ids = this.idsFromQuery.length
        ? this.idsFromQuery
        : ListingCompareStore.read(this.shopName).map((x) => x.id);

      this.fetch(ids);
    },

    fetch(ids: number[]) {
      const shopName = this.shopName;
      if (!shopName) return;

      const unique = Array.from(new Set(ids)).slice(0, 10);

      if (!unique.length) {
        this.items = [];
        return;
      }

      this.busy = true;
      this.error_text = "";

      axios
        /* the SDK builds this address relative to the shop's own domain (/xapi/…), which a dev server does not serve:
           the same endpoint on the XAPI host, like every other listing read */
        .get(window.XAPI.selldone_xapi_url + "/shops/@" + shopName + "/listing/compare", {
          params: {
            ids: unique.join(","),
            media_limit: 3,
          },
        })
        .then(({ data }) => {
          if (data?.error) {
            this.error_text = data.error_msg || t("compare.listing.loadFailed", "Failed to load compare data.");
            return;
          }

          this.items = Array.isArray(data.items) ? data.items : [];
        })
        .catch((error) => NotificationService.showLaravelError(error))
        .finally(() => (this.busy = false));
    },

    thumb(it: any): string | null {
      const media = Array.isArray(it?.media) ? it.media : [];
      const img = media.find((m: any) => String(m?.type || "") === "image" && (m.url || m.path)) || media[0];
      return (img?.url || img?.path || it?.image || null) ? String(img?.url || img?.path || it?.image) : null;
    },

    priceText(it: any): string {
      if (it?.price === null || it?.price === undefined) return "";
      const cur = it?.currency ? String(it.currency) : "";
      const unit = it?.price_unit ? ` (${it.price_unit})` : "";
      return `${it.price} ${cur}${unit}`.trim();
    },

    addressText(it: any): string {
      const parts = [it?.address, it?.city, it?.country_code]
        .map((x: any) => String(x || "").trim())
        .filter((x: string) => x.length);
      return parts.join(", ");
    },

    domain(url: any): string {
      const s = String(url || "").trim();
      if (!s) return "";
      try {
        const hasProto = s.startsWith("http://") || s.startsWith("https://");
        const u = new URL(hasProto ? s : `https://${s}`);
        return u.hostname.replace(/^www\./, "");
      } catch {
        return s;
      }
    },

    humanize(key: string) {
      return String(key || "")
        .replace(/[_-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
    },

    renderMeta(v: any): string {
      if (v === null || v === undefined) return "—";

      // key_value list
      if (Array.isArray(v) && v.every((x) => x && typeof x === "object" && "key" in x && "value" in x)) {
        return v.map((r: any) => `${String(r.key || "").trim()}: ${String(r.value || "").trim()}`).join("\n");
      }

      if (Array.isArray(v)) return v.map((x) => String(x)).join(", ");

      if (typeof v === "object") {
        try {
          return JSON.stringify(v, null, 2);
        } catch {
          return "[object]";
        }
      }

      return String(v);
    },

    remove(id: number) {
      if (!this.shopName) return;
      ListingCompareStore.remove(this.shopName, id);

      // update UI immediately
      this.items = (this.items || []).filter((x: any) => parseInt(String(x?.id || 0), 10) !== id);

      // keep query in sync
      const ids = this.items.map((x: any) => x.id).join(",");
      this.$router.replace({ path: "/listing/compare", query: ids ? { ids } : {} });
    },

    clear() {
      if (!this.shopName) return;
      ListingCompareStore.clear(this.shopName);
      this.items = [];
      this.$router.replace({ path: "/listing/compare", query: {} });
    },
  },
};
</script>
