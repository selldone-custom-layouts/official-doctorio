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
            ><em v-if="n.count">{{ n.count }}</em
            ><i v-else-if="n.unsaved" :title="t('dx.vp.notSaved', 'Not saved')" class="dxp-nav-dot"></i>
          </router-link>
        </nav>

        <div class="dxp-foot">
          <a v-if="publicUrl" :href="publicUrl" class="dxp-foot-a" target="_blank"><ly-icon name="eye" />{{ t("dx.vp.publicPage", "My public page") }}</a>
          <a :href="selldonePanel" class="dxp-foot-a" rel="noopener" target="_blank"><ly-icon name="link" />{{ t("dx.vp.fullPanel2", "More settings on Selldone") }}</a>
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
        <dx-panel-hours v-else-if="section === 'hours'" :loading="loading" :offers="offers" :selldone-panel="selldonePanel" :vendor-id="vendorId" @saved="reloadOffers" />
        <dx-panel-earnings v-else-if="section === 'earnings'" :data="data" :loading="loading" :vendor-id="vendorId" />
        <dx-panel-profile v-else-if="section === 'profile'" :data="data" :selldone-panel="selldonePanel" :vendor-id="vendorId" @saved="reloadVendor" />
        <dx-panel-today v-else :bookings="bookings" :data="data" :loading="loading" :offers="offers" :vendor-id="vendorId" @changed="reloadBookings" />
      </main>

      <!-- one line after a step: what was done, and its Undo when Selldone can take it back -->
      <div v-if="toast.text" class="dxp-toast" role="status">
        <ly-icon name="check" /><span>{{ toast.text }}</span>
        <button v-if="toast.undo" :disabled="toast.busy" class="dxp-toast-undo" type="button" @click="undoNow">{{ t("dx.vp.undo", "Undo") }}</button>
        <button :aria-label="t('dx.vp.close', 'Close')" class="dxp-toast-x" type="button" @click="hush"><ly-icon name="close" /></button>
      </div>

      <!-- phones: the same sections as tabs along the bottom -->
      <nav :aria-label="t('dx.vp.nav', 'Panel')" class="dxp-tabs">
        <router-link v-for="n in nav" :key="n.key" :class="{ on: section === n.key }" :to="n.to">
          <span class="dxp-tab-ic"><ly-icon :name="n.icon" /><em v-if="n.count">{{ n.count }}</em><i v-else-if="n.unsaved" class="dxp-nav-dot"></i></span
          ><span>{{ n.short }}</span>
        </router-link>
      </nav>

      <!-- leaving with work that is not saved: asked once, with the one press that keeps it -->
      <div v-if="ask" class="dxp-ask" @click.self="stay" @keydown.esc.stop="stay" @keydown.tab="askTab">
        <div ref="askCard" aria-describedby="dxp-ask-p" aria-labelledby="dxp-ask-h" aria-modal="true" class="dxp-ask-card" role="alertdialog">
          <h2 id="dxp-ask-h">{{ unsaved.what === "profile" ? t("dx.vp.ask.profileH", "Your profile changes are not saved") : t("dx.vp.ask.hoursH", "Your new hours are not saved") }}</h2>
          <p id="dxp-ask-p">
            {{ unsaved.what === "profile" ? t("dx.vp.ask.profileP", "Save them before you leave this page?") : t("dx.vp.ask.hoursP", "Patients still see your old hours. Save the new ones before you leave this page?") }}
          </p>
          <p v-if="askError" class="dxp-v-err" role="alert">{{ askError }}</p>
          <div class="dxp-ask-acts">
            <button ref="askSave" :disabled="askBusy" class="dxp-btn -big" type="button" @click="saveAndGo">
              {{ askBusy ? t("dx.vp.saving", "Saving…") : unsaved.what === "profile" ? t("dx.vp.ask.saveProfile", "Save my profile") : t("dx.vp.h.save", "Save my hours") }}
            </button>
            <button :disabled="askBusy" class="dxp-btn -big -line" type="button" @click="dropAndGo">{{ t("dx.vp.ask.drop", "Leave without saving") }}</button>
            <button :disabled="askBusy" class="dxp-link -quiet" type="button" @click="stay">{{ t("dx.vp.ask.stay", "Keep editing") }}</button>
          </div>
        </div>
      </div>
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
import { demoId, getVendor, listBookings, listOffers, listVendors, ownsProduct, pictureOf, readDemo } from "../../components/ly/dx/panel/dx-panel-api";
import { initials, needsDoctor, toBooking } from "../../components/ly/dx/panel/dx-panel-data";
import { hush, panelBus, panelToast, undoNow } from "../../components/ly/dx/panel/dx-panel-toast";
import { panelUnsaved } from "../../components/ly/dx/panel/dx-panel-unsaved";

const SECTIONS = ["today", "bookings", "hours", "earnings", "profile"];

/* A visit whose offer is switched off (a retired one: the doctor's visit was moved to a product of their own) is
   left out while the doctor has an open one, so the month and the hours are read from the visit patients book. */
const openOffers = (list) => {
  const rows = Array.isArray(list) ? list.filter(Boolean) : [];
  const open = rows.filter((o) => o.enable === true || Number(o.enable) === 1);
  return open.length ? open : rows;
};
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
      toast: panelToast,
      unsaved: panelUnsaved,
      ask: null, // { go }: where the doctor was going when a form still held unsaved work
      askBusy: false,
      askError: "",
      pass: false, // the doctor has answered: the next step goes through
    };
  },
  /* another section, another booking, or out of the panel */
  beforeRouteUpdate(to) {
    return this.mayGo(() => this.$router.push(to.fullPath));
  },
  beforeRouteLeave(to) {
    return this.mayGo(() => this.$router.push(to.fullPath));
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
      return this.bookings.filter(needsDoctor).length;
    },
    nav() {
      return [
        { key: "today", to: "/panel", icon: "home", label: t("dx.vp.n.today", "Today"), short: t("dx.vp.n.today", "Today"), count: 0 },
        { key: "bookings", to: "/panel/bookings", icon: "cal", label: t("dx.vp.n.bookings", "Bookings"), short: t("dx.vp.n.bookings", "Bookings"), count: this.waiting },
        { key: "hours", to: "/panel/hours", icon: "clock", label: t("dx.vp.n.hours", "Hours and fee"), short: t("dx.vp.n.hoursShort", "Hours"), count: 0, unsaved: this.unsaved.on && this.unsaved.what === "hours" },
        { key: "earnings", to: "/panel/earnings", icon: "cash", label: t("dx.vp.n.earnings", "Earnings"), short: t("dx.vp.n.earnings", "Earnings"), count: 0 },
        { key: "profile", to: "/panel/profile", icon: "user", label: t("dx.vp.n.profile", "My profile"), short: t("dx.vp.n.profileShort", "Profile"), count: 0, unsaved: this.unsaved.on && this.unsaved.what === "profile" },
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
    /* the doctor's page as patients see it: the visit's own page (the vendor's store address only leads to the directory) */
    publicUrl() {
      const visit = this.offers.find((o) => o?.product?.outputs?.type === "APPOINTMENT") || this.offers[0];
      const id = visit?.product?.id || visit?.product_id;
      return id ? `/product/${id}` : "";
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
    panelBus.refresh = () => this.reloadBookings();
    document.documentElement.classList.add("dxp-page");
    /* a private working page: search engines are asked to leave it out */
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex, nofollow";
    robots.dataset.dxp = "1";
    document.head.appendChild(robots);
    this.title();
    window.addEventListener("beforeunload", this.onUnload);
  },
  beforeUnmount() {
    window.removeEventListener("beforeunload", this.onUnload);
    panelBus.refresh = null;
    hush();
    document.documentElement.classList.remove("dxp-page");
    document.head.querySelectorAll("meta[data-dxp]").forEach((m) => m.remove());
  },
  methods: {
    t,
    initials,
    hush,
    undoNow,
    /* ――― unsaved work: nothing is lost by a press on another link ―――
       May the doctor go on now? Yes with nothing unsaved (or once they have answered); otherwise the question
       opens and "go" waits for the answer. */
    mayGo(go) {
      if (this.pass || !this.unsaved.on) {
        this.pass = false;
        return true;
      }
      this.askError = "";
      this.ask = { go };
      this.$nextTick(() => this.$refs.askSave && this.$refs.askSave.focus());
      return false;
    },
    goOn() {
      const go = this.ask && this.ask.go;
      this.ask = null;
      this.askBusy = false;
      if (!go) return;
      this.pass = true;
      go();
    },
    async saveAndGo() {
      if (this.askBusy) return;
      this.askBusy = true;
      this.askError = "";
      const save = this.unsaved.save;
      const done = save ? await save().catch(() => "") : true;
      if (done === true) return this.goOn();
      this.askBusy = false;
      this.askError = done || t("dx.vp.ask.err", "It was not saved. Try again.");
    },
    dropAndGo() {
      this.goOn();
    },
    stay() {
      if (this.askBusy) return;
      this.ask = null;
    },
    /* the question keeps the keyboard: Tab goes round its own buttons */
    askTab(e) {
      const card = this.$refs.askCard;
      if (!card) return;
      const stops = [...card.querySelectorAll("button:not(:disabled)")];
      if (!stops.length) return;
      const at = stops.indexOf(document.activeElement);
      const next = e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : at === stops.length - 1 ? 0 : at + 1;
      e.preventDefault();
      stops[next].focus();
    },
    /* closing or reloading the tab: the browser's own "leave this page?" */
    onUnload(e) {
      if (!this.unsaved.on) return;
      e.preventDefault();
      e.returnValue = "";
    },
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
      if (!this.mayGo(() => this.signOutNow())) return;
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
      if (!this.mayGo(() => this.choose(id))) return;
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
      if (offers.status === "fulfilled") this.offers = openOffers(offers.value);
      this.markOwn(run);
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
    /* Which visits are the doctor's own product (Selldone lets a vendor set the hours of those only)? Asked after
       the page is up, so a slow answer never holds the panel back. */
    async markOwn(run) {
      const v = this.vendorId;
      for (const o of this.offers) {
        const id = o?.product?.id || o?.product_id;
        if (!id || o?.product?.outputs?.type !== "APPOINTMENT") continue;
        const own = await ownsProduct(v, id).catch(() => false);
        if (run !== this.run) return;
        if (own) this.offers = this.offers.map((x) => (x === o || x.id === o.id ? { ...x, own: true } : x));
      }
    },
    async reloadOffers() {
      const run = this.run;
      try {
        const offers = openOffers(await listOffers(this.vendorId));
        if (run !== this.run) return;
        const own = new Set(this.offers.filter((o) => o.own).map((o) => o.id));
        this.offers = offers.map((o) => (own.has(o.id) ? { ...o, own: true } : o));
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
