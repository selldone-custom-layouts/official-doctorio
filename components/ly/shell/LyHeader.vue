<!--
  The top bar and the header (design/src/shell.js topbar(),
  header(), menuPanel(); set A "Classic"):

  - the top bar (it scrolls away): the counter's days and hours, the way to
    pay and "Pickup at <street>" on the left; the language & currency pill
    (EN · USD; the region-switcher kit's chips in a small panel), the phone
    and the email on the right. All from the shop's live data.
  - the header (it sticks): "Shop ⌄" (every collection with its best
    seller's photo and its lowest price, and the deals line), Deals,
    Journal, About and Contact on the left; the shop's live title drawn as
    the centred wordmark (with the city under it); search (live suggestions from the
    catalogue, Enter opens every result), the account, the bag with its
    count and "Order now" on the right.
  - phone (≤979px): the menu button, the wordmark (never lost), search and
    the bag; the menu is a panel from the left with the collections (the
    first 6, "Show N more" past 8), the pages, the account, a "Language &
    currency" row (a bottom sheet) and the counter's lines. No bottom tab bar.

  Every layer opens on a click and closes on a second click, Esc, a click
  outside or a page change (ly.ts layers); the menu, the bag and the sheet
  add the scrim. The panels are teleported to <body>. A shop with custom
  header code keeps Selldone's header (StorefrontLayout).
-->
<template>
  <div v-if="!$store.getters.getIsNative" class="ly ly-hdrwrap">
    <a class="skip" href="#main" @click.prevent="skip">{{ t("ly.hdr.skip", "Skip to content") }}</a>

    <header id="hdr" class="hdr">
      <div class="wrap hdr-in">
        <button
          :aria-expanded="is('menu') ? 'true' : 'false'"
          :aria-label="t('ly.hdr.menu', 'Menu')"
          aria-controls="menu"
          class="ibtn menu-btn"
          type="button"
          @click="toggle('menu', $event)"
        >
          <ly-icon name="menu" />
        </button>

        <ly-logo />

        <nav :aria-label="t('ly.hdr.main', 'Main')" class="nav">
          <ul>
            <li class="has-dd">
              <button :aria-expanded="is('dd-shop') ? 'true' : 'false'" aria-controls="dd-shop" class="nav-a" type="button" @click="toggle('dd-shop', $event)">
                {{ t("dx.hdr.specialties", "Specialties") }}<ly-icon cls="chev" name="down" />
              </button>
              <div id="dd-shop" :class="['dd', 'dx-dd', { open: is('dd-shop') }]">
                <div class="dd-main">
                  <p class="dd-h">{{ t("dx.hdr.bySpecialty", "Browse by specialty") }}</p>
                  <ul class="dd-list">
                    <li v-for="c in cats" :key="c.id">
                      <router-link :to="catTo(c)">
                        <span class="dd-th"><img v-if="topImg(c)" :src="topImg(c)" alt="" loading="lazy" /><ly-icon v-else name="user" /></span>
                        <span class="dd-tx"><b data-shop-text><bdi>{{ c.title }}</bdi></b></span>
                      </router-link>
                    </li>
                  </ul>
                  <router-link :to="allTo" class="dd-all">{{ t("dx.home.allSpecialists", "See all specialists") }}<ly-icon name="right" /></router-link>
                </div>
              </div>
            </li>
            <li>
              <router-link :class="['nav-a', { 'dx-on': onFind }]" :to="allTo">{{ t("dx.find.title", "Find a specialist") }}</router-link>
            </li>
            <li>
              <router-link :class="['nav-a', { 'dx-on': onJournal }]" :to="blogTo">{{ t("dx.hdr.guides", "Health guides") }}</router-link>
            </li>
            <li>
              <router-link :to="faqTo" class="nav-a">{{ t("dx.hdr.help", "Help") }}</router-link>
            </li>
            <li>
              <router-link :to="bookingsTo" class="nav-a">{{ t("dx.hdr.visits", "My visits") }}</router-link>
            </li>
          </ul>
        </nav>

        <div class="tools">
          <button :aria-expanded="is('srch') ? 'true' : 'false'" :aria-label="t('ly.hdr.search', 'Search')" aria-controls="srch" class="ibtn" type="button" @click="toggle('srch', $event)">
            <ly-icon name="search" />
          </button>
          <button
            v-if="regionOn"
            :key="regionKey"
            :aria-expanded="is('rgp') ? 'true' : 'false'"
            :aria-label="t('ly.hdr.regionAria', 'Language and currency: {value}', { value: regionShort })"
            aria-controls="rgp"
            class="rg-pill rs-pick__btn dx-rg"
            type="button"
            @click="toggle('rgp', $event)"
          >
            <ly-icon name="globe" /><span dir="ltr">{{ regionShort }}</span><ly-icon cls="chev" name="down" />
          </button>
          <router-link :aria-label="t('ly.hdr.account', 'Account')" :to="accountTo" class="ibtn acct"><ly-icon name="user" /></router-link>
          <button
            :aria-expanded="is('drawer') ? 'true' : 'false'"
            :aria-label="t('dx.hdr.cartAria', { one: 'Cart, {n} item', other: 'Cart, {n} items' }, { n: units })"
            aria-controls="drawer"
            class="ibtn bag-btn"
            type="button"
            @click="toggle('drawer', $event)"
          >
            <ly-icon name="bag" /><span v-if="units" class="count">{{ units > 99 ? "99+" : units }}</span>
          </button>
          <router-link :to="allTo" class="btn sm order">{{ t("dx.home.findCare", "Find care") }}</router-link>
        </div>
      </div>

      <!-- Search: suggestions while typing (the live catalogue); Enter opens every result. -->
      <div id="srch" :class="['srch', { open: is('srch') }]" role="search">
        <div class="wrap srch-in">
          <form class="srch-f" @submit.prevent="submit()">
            <ly-icon name="search" />
            <input
              ref="q"
              :aria-label="t('dx.hdr.searchLabel', 'Search specialists')"
              :placeholder="searchPlaceholder"
              :value="q"
              autocomplete="off"
              enterkeyhint="search"
              type="search"
              @input="q = $event.target.value"
              @keydown.down.prevent="move(1)"
              @keydown.up.prevent="move(-1)"
            />
            <button :aria-label="t('ly.hdr.closeSearch', 'Close search')" class="ibtn x" type="button" @click="closeLayer()"><ly-icon name="close" /></button>
          </form>
          <div class="srch-out">
            <p v-if="!query" class="srch-hint">
              <template v-if="cats.length">{{ t("dx.hdr.popular", "Specialties:") }}</template>
              <router-link v-for="c in cats.slice(0, 5)" :key="c.id" :to="catTo(c)" class="chip" data-shop-text>{{ c.title }}</router-link>
            </p>
            <template v-else>
              <p v-if="hits.length && hitTerm" class="srch-hint">{{ t("dx.sg.loose", "No exact match for “{q}”. Closest matches:", { q: query }) }}</p>
              <ul v-if="hits.length" class="srch-list" role="listbox">
                <li v-for="(p, i) in hits" :key="p.id">
                  <router-link :class="{ hl: i === cursor }" :to="itemTo(p)" role="option">
                    <span class="th"><img v-if="thumb(p)" :src="thumb(p)" alt="" /></span>
                    <span class="tx"
                      ><b>{{ p.title }}</b
                      ><small data-shop-text><bdi>{{ subOf(p) }}</bdi></small></span
                    >
                    <span class="ly money">{{ feeOf(p) }}</span>
                  </router-link>
                </li>
              </ul>
              <p v-if="searching && !hits.length" class="srch-hint">{{ t("dx.find.searching", "Searching…") }}</p>
              <p v-else-if="!hits.length" class="srch-hint">{{ t("ly.hdr.noMatch", "Nothing matches “{q}”. Try another word.", { q: query }) }}</p>
              <router-link v-else :to="searchTo(hitTerm || query)" class="srch-all">{{ t("ly.hdr.allFor", "See every result for “{q}”", { q: hitTerm || query }) }}<ly-icon name="arrow" /></router-link>
            </template>
          </div>
        </div>
      </div>
    </header>

    <teleport to="body">
      <div :dir="rtl ? 'rtl' : 'ltr'" class="ly ly-layers">
        <!-- Language and currency (the region-switcher kit's chips; its class
             names stay on the pill, panel and sheet so its checks find them). -->
        <div v-if="regionOn" id="rgp" ref="rgp" :aria-label="t('region.title', 'Language & currency')" :class="['rgp', 'rs-pop', { open: is('rgp') }]" :style="rgpPos" role="dialog">
          <p class="dd-h">{{ regionTitle }}</p>
          <region-chips :key="regionKey" @picked="closeLayer()" />
          <p v-if="regionNote" class="rgp-note">{{ regionNote }}</p>
        </div>

        <!-- The phone menu: a panel from the left. -->
        <nav id="menu" :aria-label="t('ly.hdr.menu', 'Menu')" :class="['panel', 'menu', { open: is('menu') }]">
          <div class="pn-hd">
            <span class="pn-t">{{ t("ly.hdr.menu", "Menu") }}</span>
            <button :aria-label="t('ly.hdr.closeMenu', 'Close menu')" class="ibtn x" type="button" @click="closeLayer()"><ly-icon name="close" /></button>
          </div>
          <p class="pn-h">{{ t("dx.hdr.specialties", "Specialties") }}</p>
          <ul class="pn-list">
            <li v-for="c in menuCats" :key="c.id">
              <router-link :to="catTo(c)">
                <span class="th"><img v-if="topImg(c)" :src="topImg(c)" alt="" loading="lazy" /></span><span data-shop-text><bdi>{{ c.title }}</bdi></span><ly-icon cls="chev" name="right" />
              </router-link>
            </li>
            <li v-if="menuRest.length">
              <button :aria-expanded="moreOpen ? 'true' : 'false'" class="pn-more" type="button" @click="moreOpen = !moreOpen">
                <span class="th"><ly-icon :name="moreOpen ? 'up' : 'down'" /></span
                ><span>{{ moreOpen ? t("ly.hdr.fewer", "Show fewer") : t("dx.hdr.more", "Show more") }}</span>
              </button>
            </li>
          </ul>
          <ul class="pn-list plain">
            <li>
              <router-link :to="allTo"><span>{{ t("dx.find.title", "Find a specialist") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="bookingsTo"><span>{{ t("dx.hdr.visits", "My visits") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="blogTo"><span>{{ t("dx.hdr.guides", "Health guides") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="faqTo"><span>{{ t("dx.hdr.help", "Help") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="aboutTo"><span>{{ t("ly.hdr.about", "About") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="contactTo"><span>{{ t("ly.hdr.contact", "Contact") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li>
              <router-link :to="accountTo"><span>{{ t("ly.hdr.account", "Account") }}</span><ly-icon cls="chev" name="right" /></router-link>
            </li>
            <li v-if="regionOn">
              <button :key="regionKey" aria-controls="langsheet" class="pn-rg rs-row" type="button" @click="openLayer('langsheet', $event.currentTarget)">
                <span>{{ t("region.title", "Language & currency") }}</span><span class="pn-rg-v" dir="ltr">{{ regionShort }}</span><ly-icon cls="chev" name="right" />
              </button>
            </li>
          </ul>
          <div class="pn-info">
            <p v-if="facts.address"><ly-icon name="pin" /><span><bdi>{{ facts.address }}</bdi></span></p>
            <p v-if="facts.phone">
              <a :href="tel"><ly-icon name="phone" /><span dir="ltr">{{ facts.phone }}</span></a>
            </p>
          </div>
        </nav>

        <!-- The language & currency sheet (phone). -->
        <div v-if="regionOn" id="langsheet" :aria-label="t('region.title', 'Language & currency')" :class="['ly-sheet', 'rs-sheet', { open: is('langsheet') }]" aria-modal="true" role="dialog">
          <div class="pn-hd">
            <h2 class="pn-t">{{ t("region.title", "Language & currency") }}</h2>
            <button :aria-label="t('ly.hdr.close', 'Close')" class="ibtn x" type="button" @click="closeLayer()"><ly-icon name="close" /></button>
          </div>
          <div class="sh-body">
            <region-chips :key="regionKey" />
            <p v-if="regionNote" class="rgp-note">{{ regionNote }}</p>
            <button class="btn block" type="button" @click="closeLayer()">{{ t("region.done", "Done") }}</button>
          </div>
        </div>

        <div :class="['scrim', { open: scrim }]" @click="closeLayer()"></div>
        <ly-bag-drawer />
      </div>
      <ly-quick-view />
    </teleport>
  </div>
</template>

<script>
import LyLogo from "../LyLogo.vue";
import LyIcon from "../LyIcon.vue";
import LyBagDrawer from "./LyBagDrawer.vue";
import LyQuickView from "../ui/LyQuickView.vue";
import RegionChips from "../../region-switcher/RegionChips.vue";
import { EventBus } from "@selldone/components-vue/utils/events/EventBus.ts";
import { journalRoute } from "../../kalio/pages/kalio-journal";
import { currencies, currentCurrency, currentLanguage, hasChoice, isRtl, regionState, showLanguages } from "../../region-switcher/region";
import { openLine as openLineOf,
  bySells,
  catOf,
  catTitle,
  catTo,
  closeLayer,
  closeOnRoute,
  ly,
  inCat,
  isModal,
  layer,
  loadDm,
  money,
  openLayer,
  priceView,
  productImage,
  productTo,
  scrollBehavior,
  shopFacts,
  payName,
  toggleLayer,
  unitOf,
  wireLayers,
} from "../ly";
import { t } from "../../kalio/i18n/kalio-i18n";
import { dxCategoryRoute, dxDir, dxFaces, dxItemRoute, dxItems, dxLoadDir, dxMoney, dxPhoto, dxPlace, dxRankHits, dxSearchRoute, dxSubtitle, dxSuggest } from "../dx/dx-data";


export default {
  name: "LyHeader",
  components: { LyLogo, LyIcon, LyBagDrawer, LyQuickView, RegionChips },
  props: {
    showSearch: { type: Boolean, default: true },
  },
  emits: ["search", "clear"],

  data: () => ({ q: "", cursor: -1, moreOpen: false, rgpPos: {}, layer, ly, region: regionState, dir: dxDir, faces: {}, hits: [], hitTerm: "", searching: false, seq: 0 }),

  computed: {
    shop() {
      return this.$store.getters.getShop;
    },
    facts() {
      return shopFacts(this.shop);
    },
    /* the way to pay in the Layout's words (cash on delivery from the gateway's flag) */
    payWord() {
      return payName(this.facts.gateway);
    },
    rtl() {
      void this.region.language;
      return isRtl();
    },
    /* the directory's specialties (the listing's categories) */
    cats() {
      return this.dir.cats;
    },
    street() {
      const p = this.facts.pickupPoint;
      return p?.address || String(this.facts.address || "").split(",")[0];
    },
    /* "Open every day 8:00–18:00" (the counter's days and hours). */
    openLine() {
      return openLineOf(this.facts);
    },
    tel() {
      return "tel:" + String(this.facts.phone || "").replace(/[^\d+]/g, "");
    },
    /* the Journal link stays lit on a post too (the router marks only the list itself) */
    onJournal() {
      const r = window.$storefront?.routes || {};
      return [r.BLOGS_PAGE, r.SHOP_BLOG_PAGE, r.SHOP_BLOG_PAGE_SLUG].filter(Boolean).includes(this.$route?.name);
    },
    onFind() {
      return String(this.$route?.name || "").startsWith("StorefrontListing");
    },
    units() {
      return this.getBaskets().reduce((sum, b) => sum + (b?.items || []).reduce((n, it) => n + (it.count || 0), 0), 0);
    },
    scrim() {
      return !!this.layer.open && isModal(this.layer.open);
    },
    /* The region package reads its words when it draws. */
    regionKey() {
      return t("region.title", "Language & currency") + this.region.words;
    },
    regionOn() {
      void this.shop;
      return hasChoice();
    },
    /* "EN · USD": the language and the currency, also with one of each. */
    regionShort() {
      void this.region.currency;
      void this.region.language;
      void this.shop;
      return `${currentLanguage().toUpperCase()} · ${currentCurrency()}`;
    },
    regionTitle() {
      void this.shop;
      return showLanguages() ? t("region.title", "Language & currency") : t("region.currency", "Currency");
    },
    /* The chips say it themselves with one currency ("Prices and totals are
       in US dollars."); with a choice, that every price follows. */
    regionNote() {
      void this.shop;
      if (currencies().length <= 1 && !showLanguages()) return "";
      return t("region.note", "Prices everywhere change at once: cards, filters, bag and checkout.");
    },
    shopName() {
      const n = this.shop?.title || "";
      return n.charAt(0).toUpperCase() + n.slice(1);
    },
    menuCats() {
      return this.cats.length <= 8 || this.moreOpen ? this.cats : this.cats.slice(0, 6);
    },
    menuRest() {
      return this.cats.length <= 8 ? [] : this.cats.slice(6);
    },
    /* the directory's own placeholder ("Search by name, specialty or clinic") */
    searchPlaceholder() {
      return this.dir.listing?.search_settings?.text?.placeholder || t("dx.hdr.searchPh", "Search by name, specialty or clinic");
    },
    query() {
      return this.q.trim();
    },
    r() {
      return window.$storefront.routes;
    },
    blogTo() {
      return journalRoute();
    },
    /* every specialist: the directory's search (the bare shop page is the home) */
    allTo() {
      return dxSearchRoute();
    },
    faqTo() {
      return this.$router.hasRoute("ShopFAQ") ? { name: "ShopFAQ" } : { name: this.r.SHOP_CONTACT_US };
    },
    /* the visitor's service orders (Selldone's own list; a guest is asked to sign in there) */
    bookingsTo() {
      return { name: this.r.HISTORY_ORDERS_SERVICE };
    },
    aboutTo() {
      return { name: this.r.SHOP_PROFILE_PAGE_ABOUT_US };
    },
    contactTo() {
      return { name: this.r.SHOP_CONTACT_US };
    },
    accountTo() {
      return { name: "KalioAccountHome" };
    },
    orderHref() {
      return "#selection";
    },
  },

  watch: {
    "layer.open"(id) {
      if (id === "srch") this.$nextTick(() => setTimeout(() => this.$refs.q?.focus({ preventScroll: true }), 60));
      if (id === "rgp") this.$nextTick(() => this.place());
      if (id !== "menu" && id !== "langsheet") this.moreOpen = false;
    },
    query(q) {
      this.cursor = -1;
      this.suggest(q);
    },
    cats: {
      immediate: true,
      handler(list) {
        const shop = String(this.shop?.name || "");
        for (const c of list) {
          if (this.faces[c.id]) continue;
          dxFaces(shop, c.id)
            .then((photos) => (this.faces = { ...this.faces, [c.id]: photos }))
            .catch(() => {});
        }
      },
    },
  },

  created() {
    loadDm();
    dxLoadDir(String(this.shop?.name || ""));
    wireLayers();
    closeOnRoute(this.$router);
  },

  mounted() {
    this.onResize = () => {
      if (this.layer.open === "rgp") this.place();
    };
    window.addEventListener("resize", this.onResize, { passive: true });
    /* Any part of the page can open the bag. */
    this.openBag = () => openLayer("drawer");
    EventBus.$on("bakini:open-cart", this.openBag);
    EventBus.$on("ly:open-bag", this.openBag);
  },

  beforeUnmount() {
    clearTimeout(this.suggestTimer);
    this.seq++;
    window.removeEventListener("resize", this.onResize);
    EventBus.$off("bakini:open-cart", this.openBag);
    EventBus.$off("ly:open-bag", this.openBag);
  },

  methods: {
    t,
    money,
    priceView,
    catTo: dxCategoryRoute,
    itemTo: dxItemRoute,
    openLayer,
    closeLayer,
    is(id) {
      return this.layer.open === id;
    },
    toggle(id, e) {
      toggleLayer(id, e?.currentTarget || null);
    },
    /* A specialty's first specialist, as its thumbnail. */
    topImg(c) {
      return (this.faces[c.id] || [])[0] || null;
    },
    thumb(p) {
      return dxPhoto(p, 128) || null;
    },
    /* "Dentist · Austin, TX" */
    subOf(p) {
      return [dxSubtitle(p).specialty || p.category?.title, dxPlace(p)].filter(Boolean).join(" · ");
    },
    feeOf(p) {
      return dxMoney(p.price, p.currency);
    },
    /* Suggestions while typing: the directory's own search, a moment after the last key. */
    suggest(q) {
      clearTimeout(this.suggestTimer);
      const seq = ++this.seq;
      if (!q) {
        this.hits = [];
        this.searching = false;
        return;
      }
      this.searching = true;
      this.suggestTimer = setTimeout(async () => {
        try {
          const r = await dxSuggest(String(this.shop?.name || ""), q, 12);
          if (seq === this.seq) {
            this.hits = dxRankHits(r.items, r.term).slice(0, 6);
            this.hitTerm = r.exact ? "" : r.term;
          }
        } catch {
          if (seq === this.seq) this.hits = [];
        } finally {
          if (seq === this.seq) this.searching = false;
        }
      }, 260);
    },
    /* Under the pill, its right edge on the pill's, never within 12px of an edge. */
    place() {
      const btn = document.querySelector('[aria-controls="rgp"]');
      const el = this.$refs.rgp;
      if (!btn || !el) return;
      const r = btn.getBoundingClientRect();
      const w = el.offsetWidth || 300;
      const left = Math.max(12, Math.min(window.innerWidth - w - 12, r.right - w));
      this.rgpPos = { top: `${r.bottom + 8}px`, left: `${left}px` };
    },
    move(d) {
      const n = this.hits.length;
      if (!n) return;
      this.cursor = (this.cursor + d + n) % n;
    },
    setQuery(w) {
      this.q = w;
      this.$nextTick(() => this.$refs.q?.focus({ preventScroll: true }));
    },
    searchTo(q) {
      return dxSearchRoute(q);
    },
    submit() {
      if (this.cursor >= 0 && this.hits[this.cursor]) {
        this.$router.push(dxItemRoute(this.hits[this.cursor]));
        return;
      }
      const text = this.query;
      closeLayer(true);
      this.$router.push(dxSearchRoute(text));
    },
    /* "Order now": today's selection on the home. */
    orderNow() {
      closeLayer(true);
      const go = () => {
        const el = document.getElementById("selection");
        if (el) el.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      };
      if (document.getElementById("selection")) return go();
      this.$router.push({ path: "/" }).then(() => setTimeout(go, 400)).catch(() => {});
    },
    skip() {
      const m = document.getElementById("main") || document.querySelector("main");
      if (m) {
        m.setAttribute("tabindex", "-1");
        m.focus();
      }
    },
  },
};
</script>
