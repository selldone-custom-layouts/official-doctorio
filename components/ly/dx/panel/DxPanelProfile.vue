<!--
  Doctorio – the specialist panel's profile: the vendor's own record on the marketplace.

  The fields a vendor may change through Selldone's Vendor API (vendors.update: name, description, email, phone,
  website, address) and the photo (vendors.icon.upload). The team and the documents are counted here and managed in
  Selldone's own vendor panel. The directory card patients see (photo, specialty, languages, the place on the map)
  is Doctorio's listing and is kept by the directory.
-->
<template>
  <div class="dxp-page-in">
    <header class="dxp-top">
      <div>
        <h1>{{ t("dx.vp.n.profile", "My profile") }}</h1>
        <p>{{ t("dx.vp.profileSub", "Your account as a specialist on {shop}.", { shop: shopName }) }}</p>
      </div>
    </header>

    <p v-if="!vendor" class="dxp-muted">{{ t("dx.vp.loading", "Loading…") }}</p>
    <div v-else class="dxp-cols">
      <form class="dxp-card dxp-form" @submit.prevent="save">
        <h2>{{ t("dx.vp.p.details", "Details") }}</h2>

        <div class="dxp-photo">
          <span class="dxp-av -xl"><img v-if="photo" :alt="''" :src="photo" /><template v-else>{{ initials(form.name) }}</template></span>
          <div>
            <label class="dxp-btn -sm -line">
              <input accept="image/jpeg,image/png,image/webp" class="dxp-sr" type="file" @change="pickPhoto" />{{ photoBusy ? t("dx.vp.p.photoBusy", "Uploading…") : t("dx.vp.p.photo", "Change photo") }}
            </label>
            <small>{{ t("dx.vp.p.photoHint", "JPG, PNG or WebP, up to 2 MB.") }}</small>
            <p v-if="photoError" class="dxp-v-err" role="alert">{{ photoError }}</p>
          </div>
        </div>

        <div class="dxp-field">
          <label for="dxp-p-name">{{ t("dx.vp.name", "Name") }}</label>
          <input id="dxp-p-name" v-model.trim="form.name" class="dxp-in" maxlength="120" required type="text" />
        </div>
        <div class="dxp-field">
          <label for="dxp-p-desc">{{ t("dx.vp.p.specialty", "Specialty or short description") }}</label>
          <input id="dxp-p-desc" v-model.trim="form.description" class="dxp-in" maxlength="240" type="text" />
        </div>
        <div class="dxp-field2">
          <div class="dxp-field">
            <label for="dxp-p-email">{{ t("dx.vp.email", "Email") }}</label>
            <input id="dxp-p-email" v-model.trim="form.email" autocomplete="email" class="dxp-in" type="email" />
          </div>
          <div class="dxp-field">
            <label for="dxp-p-tel">{{ t("dx.vp.phone", "Phone") }}</label>
            <input id="dxp-p-tel" v-model.trim="form.tel" autocomplete="tel" class="dxp-in" type="tel" />
          </div>
        </div>
        <div class="dxp-field">
          <label for="dxp-p-web">{{ t("dx.vp.p.web", "Website") }}</label>
          <input id="dxp-p-web" v-model.trim="form.web" class="dxp-in" placeholder="https://" type="url" />
        </div>
        <div class="dxp-field">
          <label for="dxp-p-addr">{{ t("dx.vp.p.address", "Clinic address") }}</label>
          <input id="dxp-p-addr" v-model.trim="form.address" autocomplete="street-address" class="dxp-in" maxlength="300" type="text" />
        </div>

        <div class="dxp-form-foot">
          <p v-if="error" class="dxp-v-err" role="alert">{{ error }}</p>
          <p v-else-if="dirty" class="dxp-unsaved" role="status"><i aria-hidden="true" class="dxp-savebar-dot"></i>{{ t("dx.vp.p.unsaved", "Not saved yet.") }}</p>
          <p v-else-if="saved" class="dxp-ok" role="status"><ly-icon name="check" />{{ t("dx.vp.p.saved", "Saved") }}</p>
          <button :disabled="busy || !dirty || !form.name" class="dxp-btn" type="submit">{{ busy ? t("dx.vp.p.saving", "Saving…") : t("dx.vp.p.save", "Save changes") }}</button>
        </div>
      </form>

      <div class="dxp-stack">
        <section class="dxp-card">
          <h2>{{ t("dx.vp.p.account", "Account") }}</h2>
          <dl class="dxp-dl -tight">
            <dt>{{ t("dx.vp.p.status", "Status") }}</dt>
            <dd>
              <span :class="['dxp-tag', vendor.status === 'ACCEPTED' ? '-progress' : '-new']">{{ statusWord }}</span>
            </dd>
            <dt>{{ t("dx.vp.p.team", "Team members") }}</dt>
            <dd>{{ account.members || 0 }}</dd>
            <dt>{{ t("dx.vp.p.docs", "Documents") }}</dt>
            <dd>{{ account.documents || 0 }}</dd>
            <template v-if="owner">
              <dt>{{ t("dx.vp.p.owner", "Owner") }}</dt>
              <dd data-shop-text>{{ owner }}</dd>
            </template>
          </dl>
          <a :href="selldonePanel" class="dxp-btn -line" rel="noopener" target="_blank"><ly-icon name="link" />{{ t("dx.vp.p.manage", "Manage team and documents") }}</a>
        </section>
        <section class="dxp-card">
          <h2>{{ t("dx.vp.p.card", "Your card in the directory") }}</h2>
          <p class="dxp-muted">{{ t("dx.vp.p.cardText", "The card patients see when they search (photo, specialty, languages, the map pin) is kept by Doctorio. Write to Doctorio to change it.") }}</p>
          <a v-if="publicUrl" :href="publicUrl" class="dxp-btn -line" target="_blank"><ly-icon name="eye" />{{ t("dx.vp.publicPage", "My public page") }}</a>
        </section>
      </div>
    </div>
  </div>
</template>

<script>
import LyIcon from "../../LyIcon.vue";
import { t } from "../../../kalio/i18n/kalio-i18n";
import { pictureOf, savePhoto, saveProfile } from "./dx-panel-api";
import { initials } from "./dx-panel-data";
import { BRAND } from "../../../kalio/kalio-brand";
import { wordmarkWord } from "../../ly-wordmark";
import { freeUnsaved, holdUnsaved } from "./dx-panel-unsaved";

const FIELDS = ["name", "description", "email", "tel", "web", "address"];

export default {
  name: "DxPanelProfile",
  components: { LyIcon },
  props: {
    data: { type: Object, default: null },
    vendorId: { type: [Number, String], required: true },
    selldonePanel: { type: String, default: "" },
  },
  emits: ["saved"],
  data() {
    /* base: the details Selldone has (as the page gave them, or as the last Save sent them) */
    return { form: { name: "", description: "", email: "", tel: "", web: "", address: "" }, base: {}, busy: false, error: "", saved: false, photoBusy: false, photoError: "" };
  },
  computed: {
    vendor() {
      return this.data?.vendor || null;
    },
    photo() {
      return pictureOf(this.vendor?.icon, 256);
    },
    account() {
      return this.data?.performance?.overview?.account || {};
    },
    owner() {
      return this.vendor?.user?.name || "";
    },
    shopName() {
      return wordmarkWord(BRAND.name || this.vendor?.shop?.title || this.$shop?.title || "");
    },
    statusWord() {
      const s = this.vendor?.status;
      if (s === "ACCEPTED") return t("dx.vp.p.accepted", "Active");
      if (s === "PENDING") return t("dx.vp.p.pending", "Waiting for approval");
      if (s === "REJECTED") return t("dx.vp.p.rejected", "Not accepted");
      return String(s || "");
    },
    publicUrl() {
      const v = this.vendor;
      return v?.slug && v?.id ? `/@${v.slug}-${v.id}` : "";
    },
    dirty() {
      return !!this.vendor && FIELDS.some((k) => (this.form[k] || "") !== (this.base[k] || ""));
    },
  },
  watch: {
    "vendor.id": { immediate: true, handler: "fill" },
    /* the same profile came again from Selldone (after a Save): it is the base now, and a form with no unsaved
       work shows it as Selldone keeps it */
    vendor(now, was) {
      if (!now || !was || now.id !== was.id) return;
      const held = this.dirty;
      FIELDS.forEach((k) => (this.base[k] = now[k] || ""));
      if (!held) FIELDS.forEach((k) => (this.form[k] = this.base[k]));
    },
    /* the page frame asks before the doctor leaves with an unsaved profile */
    dirty: {
      immediate: true,
      handler(on) {
        if (on) holdUnsaved("profile", () => this.save());
        else freeUnsaved("profile");
      },
    },
  },
  beforeUnmount() {
    freeUnsaved("profile");
  },
  methods: {
    t,
    initials,
    fill() {
      if (!this.vendor) return;
      FIELDS.forEach((k) => (this.form[k] = this.base[k] = this.vendor[k] || ""));
      this.saved = false;
      this.error = "";
    },
    /* true when Selldone took the profile; otherwise the sentence the doctor reads */
    async save() {
      if (!this.dirty) return true;
      if (this.busy) return t("dx.vp.p.busy", "Your profile is being saved. Wait a moment.");
      if (!this.form.name) return (this.error = t("dx.vp.p.nameFirst", "Write your name, then save."));
      this.busy = true;
      this.error = "";
      this.saved = false;
      try {
        const body = {};
        /* only what changed; an emptied field is sent as null (the name is never empty) */
        FIELDS.forEach((k) => {
          if ((this.form[k] || "") !== (this.base[k] || "")) body[k] = this.form[k] || null;
        });
        await saveProfile(this.vendorId, body);
        /* saved: the form is what Selldone has, before the page has read the profile again */
        FIELDS.forEach((k) => (this.base[k] = this.form[k] || ""));
        this.saved = true;
        this.$emit("saved");
        return true;
      } catch (e) {
        this.error = (e && e.status && e.message && e.message !== "network" ? e.message : "") || t("dx.vp.p.saveErr", "The profile was not saved. Try again.");
        return this.error;
      } finally {
        this.busy = false;
      }
    },
    async pickPhoto(ev) {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!file) return;
      this.photoError = "";
      if (file.size > 2048 * 1024) {
        this.photoError = t("dx.vp.p.photoBig", "This picture is larger than 2 MB.");
        return;
      }
      this.photoBusy = true;
      try {
        await savePhoto(this.vendorId, file);
        this.$emit("saved");
      } catch (e) {
        this.photoError = t("dx.vp.p.photoErr", "The photo was not saved. Try again.");
      } finally {
        this.photoBusy = false;
      }
    },
  },
};
</script>
