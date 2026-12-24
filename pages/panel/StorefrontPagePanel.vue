<!--
  Doctorio – the specialist panel (/panel), 1.2.0.

  A doctor on Doctorio is a marketplace vendor, and this is the vendor's own panel in Doctorio's look: today's
  visits hour by hour, the bookings with the one step each needs, the visit's hours and fee, the wallet and the
  profile. Every figure and every button is Selldone's Vendor API (components/ly/dx/panel/dx-panel-api.ts lists the
  calls); what that API does not have is not drawn. Selldone's own vendor panel stays one link away for the rest
  (team, documents, shipping, imports).

  The page stands outside the storefront's layout (its own rail instead of the shop's header and footer) and signs
  in on its own with the vendor's Selldone account (dx-panel-auth: OAuth 2 with PKCE). Addresses:
    /panel                     Today
    /panel/bookings            the bookings          /panel/bookings/<id>   one booking
    /panel/hours               hours and fee
    /panel/earnings            the wallet
    /panel/profile             the profile
    /panel/callback            where Selldone's sign-in comes back to
-->
<template>
  <div :class="['ly', 'dxp', { '-gate': phase !== 'ready' }]">
    <!-- ―――――――――――――――― before the panel: sign-in, coming back, no profile ―――――――――――――――― -->
    <section v-if="phase !== 'ready'" class="dxp-gate">
      <router-link class="dxp-mark" to="/">
        <span aria-hidden="true" class="dxp-plus"><ly-icon name="plus" /></span>
        <span class="dxp-mark-tx"
          ><b>{{ brand }}</b
          ><small>{{ t("dx.vp.forSpecialists", "for specialists") }}</small></span
        >
      </router-link>

      <div class="dxp-gate-card">
        <template v-if="phase === 'boot' || phase === 'callback'">
          <span aria-hidden="true" class="dxp-spin"></span>
          <p class="dxp-gate-p">{{ phase === "callback" ? t("dx.vp.signingIn", "Signing you in…") : t("dx.vp.opening", "Opening your panel…") }}</p>
        </template>

        <template v-else-if="phase === 'signin'">
          <h1>{{ t("dx.vp.gateTitle", "Your visits, in one place") }}</h1>
          <p class="dxp-gate-p">
            {{ t("dx.vp.gateText", "See today's bookings, confirm new ones, complete a visit and follow your earnings. Sign in with the Selldone account your specialist profile belongs to.") }}
          </p>
          <p v-if="gateError" class="dxp-alert" role="alert">{{ gateError }}</p>
          <button v-if="canSignIn" :disabled="busy" class="dxp-btn -big" type="button" @click="signIn">
            <ly-icon name="lock" />{{ t("dx.vp.signIn", "Sign in with Selldone") }}
          </button>
          <p v-else class="dxp-alert" role="alert">{{ t("dx.vp.noClient", "Sign-in for this panel is not set up on this shop yet.") }}</p>
          <p class="dxp-gate-s">
            {{ t("dx.vp.gateSafe", "You sign in on selldone.com. This page never sees your password.") }}
          </p>
        </template>

        <template v-else-if="phase === 'none'">
          <h1>{{ t("dx.vp.noneTitle", "No specialist profile on this account") }}</h1>
          <p class="dxp-gate-p">{{ t("dx.vp.noneText", "This Selldone account does not own a specialist profile here and is not on a specialist's team. Sign in with another account, or ask the directory to add you.") }}</p>
          <button class="dxp-btn -line" type="button" @click="signOutNow">{{ t("dx.vp.other", "Use another account") }}</button>
        </template>

        <template v-else>
          <h1>{{ t("dx.vp.errTitle", "The panel could not open") }}</h1>
          <p class="dxp-gate-p">{{ gateError || t("dx.vp.errText", "Selldone did not answer. Try again in a moment.") }}</p>
          <button class="dxp-btn" type="button" @click="boot">{{ t("dx.vp.retry", "Try again") }}</button>
        </template>
      </div>

      <router-link class="dxp-back" to="/"><ly-icon name="back" />{{ t("dx.vp.toSite", "Back to {shop}", { shop: brand }) }}</router-link>
    </section>

    <!-- ―――――――――――――――― the panel ―――――――――――――――― -->
    <div v-else class="dxp-app">
      <aside class="dxp-rail">
        <router-link class="dxp-mark" to="/">
          <span aria-hidden="true" class="dxp-plus"><ly-icon name="plus" /></span>
          <span class="dxp-mark-tx"
            ><b>{{ brand }}</b
            ><small>{{ t("dx.vp.forSpecialists", "for specialists") }}</small></span
          >
        </router-link>

        <!-- who is signed in: the vendor profile (a switcher when the account has several) -->
        <div class="dxp-me-wrap">
          <component :is="vendors.length > 1 ? 'button' : 'div'" :aria-expanded="vendors.length > 1 ? String(pick) : null" class="dxp-me" type="button" @click="vendors.length > 1 && (pick = !pick)">
            <span class="dxp-av"><img v-if="photo" :alt="''" :src="photo" /><template v-else>{{ initials(vendor.name) }}</template></span>
            <span class="dxp-me-tx"
              ><b data-shop-text>{{ vendor.name }}</b
              ><small v-if="vendor.description" data-shop-text>{{ vendor.description }}</small></span
            >
            <ly-icon v-if="vendors.length > 1" name="down" />
          </component>
          <div v-if="pick" class="dxp-pick">
            <input v-if="vendors.length > 8" v-model.trim="pickQ" :aria-label="t('dx.vp.findProfile', 'Find a profile')" :placeholder="t('dx.vp.findProfile', 'Find a profile')" class="dxp-in" type="search" />
            <ul>
              <li v-for="v in pickList" :key="v.id">
                <button :class="{ on: String(v.id) === String(vendorId) }" type="button" @click="choose(v.id)">
                  <span data-shop-text>{{ v.name }}</span
                  ><small v-if="v.description" data-shop-text>{{ v.description }}</small>
                </button>
              </li>
              <li v-if="!pickList.length" class="dxp-muted">{{ t("dx.vp.noMatch", "No profile matches.") }}</li>
            </ul>
          </div>
        </div>

        <nav :aria-label="t('dx.vp.nav', 'Panel')" class="dxp-nav">
          <router-link v-for="n in nav" :key="n.key" :class="{ on: section === n.key }" :to="n.to">
            <ly-icon :name="n.icon" /><span>{{ n.label }}</span
            ><em v-if="n.count">{{ n.count }}</em>
          </router-link>
        </nav>

        <div class="dxp-foot">
          <a v-if="publicUrl" :href="publicUrl" class="dxp-foot-a" target="_blank"><ly-icon name="eye" />{{ t("dx.vp.publicPage", "My public page") }}</a>
          <a :href="selldonePanel" class="dxp-foot-a" rel="noopener" target="_blank"><ly-icon name="link" />{{ t("dx.vp.fullPanel", "Selldone vendor panel") }}</a>
          <button class="dxp-foot-a" type="button" @click="signOutNow"><ly-icon name="out" />{{ t("dx.vp.signOut", "Sign out") }}</button>
        </div>
      </aside>

      <main class="dxp-main">
        <p v-if="demo" class="dxp-demo" role="status"><ly-icon name="info" />{{ t("dx.vp.demo", "Saved sample answers (dev server). Nothing is sent to Selldone and changes last until you reload.") }}</p>
        <p v-if="loadError" class="dxp-alert" role="alert">{{ loadError }} <button class="dxp-link" type="button" @click="load()">{{ t("dx.vp.retry", "Try again") }}</button></p>

        <dx-panel-booking
          v-if="section === 'bookings' && bookingId"
          :key="'b' + bookingId"
          :booking-id="bookingId"
          :bookings="bookings"
          :vendor-id="vendorId"
          @changed="reloadBookings"
        />
        <dx-panel-bookings v-else-if="section === 'bookings'" :bookings="bookings" :loading="loading" :vendor-id="vendorId" @changed="reloadBookings" />
        <dx-panel-hours v-else-if="section === 'hours'" :loading="loading" :offers="offers" :selldone-panel="selldonePanel" />
        <dx-panel-earnings v-else-if="section === 'earnings'" :data="data" :loading="loading" :vendor-id="vendorId" />
        <dx-panel-profile v-else-if="section === 'profile'" :data="data" :selldone-panel="selldonePanel" :vendor-id="vendorId" @saved="reloadVendor" />
        <dx-panel-today v-else :bookings="bookings" :data="data" :loading="loading" :offers="offers" :vendor-id="vendorId" @changed="reloadBookings" />
      </main>

      <!-- phones: the same sections as tabs along the bottom -->
      <nav :aria-label="t('dx.vp.nav', 'Panel')" class="dxp-tabs">
        <router-link v-for="n in nav" :key="n.key" :class="{ on: section === n.key }" :to="n.to">
          <span class="dxp-tab-ic"><ly-icon :name="n.icon" /><em v-if="n.count">{{ n.count }}</em></span
          ><span>{{ n.short }}</span>
        </router-link>
      </nav>
    </div>
  </div>
</template>

<script>
import LyIcon from "../../components/ly/LyIcon.vue";
import DxPanelToday from "../../components/ly/dx/panel/DxPanelToday.vue";
import DxPanelBookings from "../../components/ly/dx/panel/DxPanelBookings.vue";
import DxPanelBooking from "../../components/ly/dx/panel/DxPanelBooking.vue";
import DxPanelHours from "../../components/ly/dx/panel/DxPanelHours.vue";
import DxPanelEarnings from "../../components/ly/dx/panel/DxPanelEarnings.vue";
import DxPanelProfile from "../../components/ly/dx/panel/DxPanelProfile.vue";
import { t } from "../../components/kalio/i18n/kalio-i18n";
import { BRAND } from "../../components/kalio/kalio-brand";
import { wordmarkWord } from "../../components/ly/ly-wordmark";
import { DX_PANEL } from "../../components/ly/dx/panel/dx-panel.config";
import { finishSignIn, hasClient, session, signOut, startSignIn } from "../../components/ly/dx/panel/dx-panel-auth";
import { demoId, getVendor, listBookings, listOffers, listVendors, pictureOf, readDemo } from "../../components/ly/dx/panel/dx-panel-api";
import { initials, toBooking } from "../../components/ly/dx/panel/dx-panel-data";

const SECTIONS = ["today", "bookings", "hours", "earnings", "profile"];
const LAST = "dx-panel-vendor";

export default {
  name: "StorefrontPagePanel",
  components: { LyIcon, DxPanelToday, DxPanelBookings, DxPanelBooking, DxPanelHours, DxPanelEarnings, DxPanelProfile },
  props: {
    /* the shop, handed down by the app's router-view once it is loaded */
    shop: { type: Object, default: null },
  },
  data() {
    return {
      phase: "boot", // boot | callback | signin | none | error | ready
      gateError: "",
      busy: false,
      demo: false,
      vendors: [],
      vendorId: null,
      data: null, // vendors.get: { vendor, performance }
      orders: [],
      offers: [],
      loading: false,
      loadError: "",
      pick: false,
      pickQ: "",
      run: 0,
    };
  },
  computed: {
    brand() {
      return wordmarkWord(BRAND.name || this.shop?.title || this.$shop?.title || "");
    },
    canSignIn() {
      return hasClient();
    },
    section() {
      const s = String(this.$route.params.section || "today");
      return SECTIONS.includes(s) ? s : "today";
    },
    bookingId() {
      const id = Number(this.$route.params.id);
      return this.section === "bookings" && id > 0 ? id : null;
    },
    vendor() {
      return this.data?.vendor || this.vendors.find((v) => String(v.id) === String(this.vendorId)) || {};
    },
    photo() {
      return pictureOf(this.vendor.icon, 128);
    },
    bookings() {
      return this.orders.map(toBooking);
    },
    waiting() {
      return this.bookings.filter((b) => b.kind === "new").length;
    },
    nav() {
      return [
        { key: "today", to: "/panel", icon: "home", label: t("dx.vp.n.today", "Today"), short: t("dx.vp.n.today", "Today"), count: 0 },
        { key: "bookings", to: "/panel/bookings", icon: "cal", label: t("dx.vp.n.bookings", "Bookings"), short: t("dx.vp.n.bookings", "Bookings"), count: this.waiting },
        { key: "hours", to: "/panel/hours", icon: "clock", label: t("dx.vp.n.hours", "Hours and fee"), short: t("dx.vp.n.hoursShort", "Hours"), count: 0 },
        { key: "earnings", to: "/panel/earnings", icon: "cash", label: t("dx.vp.n.earnings", "Earnings"), short: t("dx.vp.n.earnings", "Earnings"), count: 0 },
        { key: "profile", to: "/panel/profile", icon: "user", label: t("dx.vp.n.profile", "My profile"), short: t("dx.vp.n.profileShort", "Profile"), count: 0 },
      ];
    },
    pickList() {
      const q = this.pickQ.toLowerCase();
      const list = q ? this.vendors.filter((v) => `${v.name || ""} ${v.description || ""}`.toLowerCase().includes(q)) : this.vendors;
      return list.slice(0, 60);
    },
    /* the tab's title: the section and the panel's name (the storefront's own titles are the shop's pages') */
    pageTitle() {
      const name = t("dx.vp.titleName", "{shop} for specialists", { shop: this.brand });
      if (this.phase !== "ready") return name;
      const here = this.nav.find((n) => n.key === this.section);
      return here ? `${here.label} · ${name}` : name;
    },
    publicUrl() {
      const v = this.vendor;
      return v.slug && v.id ? `/@${v.slug}-${v.id}` : "";
    },
    selldonePanel() {
      return DX_PANEL.selldonePanel(this.vendorId);
    },
  },
  watch: {
    "$route.fullPath"() {
      this.pick = false;
      if (typeof window !== "undefined") window.scrollTo(0, 0);
    },
    pageTitle: { immediate: true, handler: "title" },
  },
  created() {
    this.boot();
  },
  mounted() {
    document.documentElement.classList.add("dxp-page");
    /* a private working page: search engines are asked to leave it out */
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    robots.dataset.dxp = "1";
    document.head.appendChild(robots);
    this.title();
  },
  beforeUnmount() {
    document.documentElement.classList.remove("dxp-page");
    document.head.querySelectorAll("meta[data-dxp]").forEach((m) => m.remove());
  },
  methods: {
    t,
    initials,
    title() {
      if (typeof document === "undefined") return;
      /* after the router's own title for the shop's pages */
      this.$nextTick(() => window.setTimeout(() => (document.title = this.pageTitle), 0));
    },
    async boot() {
      this.gateError = "";
      this.demo = !!readDemo(this.$route.query);
      if (String(this.$route.params.section || "") === "callback") {
        this.phase = "callback";
        try {
          const back = await finishSignIn(this.$route.query);
          await this.$router.replace(back);
        } catch (e) {
          await this.$router.replace("/panel");
          this.gateError = this.signInProblem(e);
          this.phase = "signin";
          return;
        }
      }
      if (!this.demo && !session()) {
        this.phase = "signin";
        return;
      }
      this.phase = "boot";
      try {
        this.vendors = await listVendors();
      } catch (e) {
        return this.fail(e);
      }
      if (!this.vendors.length) {
        this.phase = "none";
        return;
      }
      let last = "";
      try {
        last = window.localStorage.getItem(LAST) || "";
      } catch (e) {
        last = "";
      }
      const wanted = this.demo ? demoId() : last;
      const first = this.vendors.find((v) => String(v.id) === String(wanted)) || this.vendors[0];
      this.vendorId = first.id;
      this.phase = "ready";
      this.load();
    },
    fail(e) {
      if (e && e.status === 401) {
        this.gateError = t("dx.vp.expired", "Your sign-in has ended. Sign in again.");
        this.phase = "signin";
        return;
      }
      this.gateError = e && e.status === 403 ? t("dx.vp.denied", "This account may not open the panel.") : "";
      this.phase = "error";
    },
    signInProblem(e) {
      const m = String((e && e.message) || "");
      if (m === "state") return t("dx.vp.stateErr", "The sign-in did not finish. Start it again from this page.");
      if (/denied/i.test(m)) return t("dx.vp.deniedErr", "You did not allow the panel to open your specialist profile.");
      return t("dx.vp.signInErr", "Selldone could not sign you in. Try again.");
    },
    async signIn() {
      this.busy = true;
      this.gateError = "";
      try {
        await startSignIn(this.$route.path.startsWith("/panel") && !this.$route.path.includes("callback") ? this.$route.path : "/panel");
      } catch (e) {
        this.gateError = t("dx.vp.storageErr", "This browser blocks the storage the sign-in needs. Allow it for this site and try again.");
        this.busy = false;
      }
    },
    signOutNow() {
      signOut();
      this.vendors = [];
      this.data = null;
      this.orders = [];
      this.offers = [];
      this.gateError = "";
      this.phase = this.demo ? "ready" : "signin";
      if (this.demo) this.boot();
    },
    choose(id) {
      this.pick = false;
      this.pickQ = "";
      if (String(id) === String(this.vendorId)) return;
      this.vendorId = id;
      try {
        window.localStorage.setItem(LAST, String(id));
      } catch (e) {
        /* the choice then lasts for this visit */
      }
      this.data = null;
      this.orders = [];
      this.offers = [];
      if (this.bookingId) this.$router.replace("/panel/bookings");
      this.load();
    },
    async load() {
      const run = ++this.run;
      const v = this.vendorId;
      this.loading = true;
      this.loadError = "";
      const [data, orders, offers] = await Promise.allSettled([getVendor(v), listBookings(v), listOffers(v)]);
      if (run !== this.run) return;
      const bad = [data, orders, offers].find((r) => r.status === "rejected");
      if (bad && bad.reason && bad.reason.status === 401) return this.fail(bad.reason);
      if (data.status === "fulfilled") this.data = data.value;
      if (orders.status === "fulfilled") this.orders = orders.value;
      if (offers.status === "fulfilled") this.offers = offers.value;
      if (bad) this.loadError = t("dx.vp.partErr", "Some of the panel could not load.");
      this.loading = false;
    },
    async reloadBookings() {
      const run = this.run;
      try {
        const [orders, data] = await Promise.all([listBookings(this.vendorId), getVendor(this.vendorId)]);
        if (run !== this.run) return;
        this.orders = orders;
        this.data = data;
      } catch (e) {
        if (e && e.status === 401) this.fail(e);
      }
    },
    async reloadVendor() {
      const run = this.run;
      try {
        const [data, vendors] = await Promise.all([getVendor(this.vendorId), listVendors()]);
        if (run !== this.run) return;
        this.data = data;
        this.vendors = vendors;
      } catch (e) {
        if (e && e.status === 401) this.fail(e);
      }
    },
  },
};
</script>

<style lang="scss" src="../../style/doctorio-panel.scss"></style>
