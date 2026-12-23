<!--
  The question form on a specialist's profile ("Ask a question before you book").

  It sends to Selldone's listing messages (the same endpoint as Selldone's own SStorefrontListingMessageForm), with the
  Layout's own fields and words: Selldone's form speaks of "the shop owner" and is written in English only, and a
  module is shared by every Layout, so the words cannot be changed there. Signed-out visitors get the log-in step
  (Selldone accepts a message only from an account).
-->
<template>
  <div class="dx-ask">
    <p class="dx-note">
      {{
        name
          ? t("dx.ask.leadName", "Ask about visits, fees or what to bring before you book with {name}. The reply comes to your email.", { name })
          : t("dx.ask.lead", "Ask about visits, fees or what to bring before you book. The reply comes to your email.")
      }}
    </p>

    <div v-if="sent" class="dx-ask-done" role="status">
      <ly-icon name="check" />
      <div>
        <b>{{ t("dx.ask.sent", "Your question was sent.") }}</b>
        <span data-shop-text>{{ t("dx.ask.sentTo", "The reply comes to {email}.", { email: sentTo }) }}</span>
      </div>
      <button type="button" class="dx-btn -line" @click="again">{{ t("dx.ask.again", "Ask another question") }}</button>
    </div>

    <div v-else-if="!signedIn" class="dx-ask-login">
      <span>{{ t("dx.ask.login", "Log in to send your question.") }}</span>
      <button type="button" class="dx-btn" @click="NeedLogin()"><ly-icon name="user" />{{ t("dx.ask.loginGo", "Log in") }}</button>
    </div>

    <form v-else class="dx-ask-form" novalidate @submit.prevent="send">
      <div class="dx-ask-row">
        <div class="dx-fld">
          <label :for="uid + '-name'">{{ t("dx.ask.name", "Your name") }}</label>
          <input :id="uid + '-name'" v-model.trim="form.name" type="text" maxlength="120" autocomplete="name" :disabled="busy" />
        </div>
        <div class="dx-fld">
          <label :for="uid + '-email'">{{ t("dx.ask.email", "Email for the reply") }}</label>
          <input :id="uid + '-email'" v-model.trim="form.email" type="email" maxlength="160" autocomplete="email" inputmode="email" dir="ltr" :disabled="busy" />
        </div>
      </div>
      <div class="dx-ask-row">
        <div class="dx-fld">
          <label :for="uid + '-tel'">{{ t("dx.ask.tel", "Phone (optional)") }}</label>
          <input :id="uid + '-tel'" v-model.trim="form.tel" type="tel" maxlength="40" autocomplete="tel" inputmode="tel" dir="ltr" :disabled="busy" />
        </div>
        <div class="dx-fld">
          <label :for="uid + '-subject'">{{ t("dx.ask.subject", "Subject (optional)") }}</label>
          <input :id="uid + '-subject'" v-model.trim="form.subject" type="text" maxlength="160" autocomplete="off" :disabled="busy" />
        </div>
      </div>
      <div class="dx-fld">
        <label :for="uid + '-msg'">{{ t("dx.ask.message", "Your question") }}</label>
        <textarea :id="uid + '-msg'" v-model="form.message" rows="4" maxlength="2000" :aria-describedby="uid + '-care'" :disabled="busy"></textarea>
      </div>
      <p :id="uid + '-care'" class="dx-note">
        {{ t("dx.ask.care", "This is not for urgent medical help. In an emergency, call your local emergency number.") }}
      </p>

      <p v-if="error" class="dx-warn" role="alert" data-shop-text>{{ error }}</p>

      <div class="dx-ask-act">
        <button type="submit" class="dx-btn" :disabled="busy || !ready"><ly-icon name="send" />{{ busy ? t("dx.ask.sending", "Sending…") : t("dx.ask.send", "Send question") }}</button>
        <span v-if="!ready && touched" class="dx-note">{{ hint }}</span>
      </div>
    </form>
  </div>
</template>

<script lang="ts">
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import LyIcon from "../LyIcon.vue";
import { t } from "../../kalio/i18n/kalio-i18n";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default {
  name: "DxAsk",
  mixins: [AuthMixin],
  components: { LyIcon },
  inject: ["$shop"],

  props: {
    /** the profile (listing item) the question is about */
    itemId: { type: [Number, String], required: true },
    /** the specialist's name, for the lead line */
    name: { type: String, default: "" },
  },

  emits: ["sent"],

  data: () => ({
    busy: false,
    error: "",
    sent: false,
    sentTo: "",
    form: { name: "", email: "", tel: "", subject: "", message: "" },
  }),

  computed: {
    uid(): string {
      return "dx-ask-" + this.itemId;
    },
    signedIn(): boolean {
      return !!(this as any).USER?.();
    },
    emailOk(): boolean {
      return EMAIL.test(this.form.email);
    },
    ready(): boolean {
      return !!this.form.name && this.emailOk && this.form.message.trim().length >= 3;
    },
    /** something was typed, so the missing-field hint will not show on an untouched form */
    touched(): boolean {
      return !!(this.form.message.trim() || this.form.subject);
    },
    hint(): string {
      if (!this.form.name) return t("dx.ask.needName", "Add your name to send.");
      if (!this.emailOk) return t("dx.ask.needEmail", "Add an email address for the reply.");
      return t("dx.ask.needMessage", "Write your question to send.");
    },
  },

  watch: {
    signedIn: { immediate: true, handler: "prefill" },
  },

  methods: {
    t,

    /** the account's own name, email and phone, only into empty fields */
    prefill() {
      const u = (this as any).USER?.();
      if (!u) return;
      if (!this.form.name) this.form.name = String(u.name || "").trim();
      if (!this.form.email) this.form.email = String(u.email || "").trim();
      if (!this.form.tel) this.form.tel = String(u.tel || u.phone || u.mobile || "").trim();
    },

    again() {
      this.sent = false;
      this.error = "";
      this.form.subject = "";
      this.form.message = "";
      this.prefill();
    },

    async send() {
      const me = this as any;
      if (!me.USER?.()) return me.NeedLogin();
      const shop = me.$shop?.name;
      if (!shop || this.busy || !this.ready) return;

      this.busy = true;
      this.error = "";
      const fail = t("dx.ask.fail", "Your question could not be sent. Please try again.");
      try {
        const { data } = await window.axios.post(window.XAPI.POST_SHOP_LISTING_ITEM_MESSAGE(shop, parseInt(String(this.itemId), 10)), {
          name: this.form.name,
          tel: this.form.tel || null,
          contact_email: this.form.email,
          subject: this.form.subject || null,
          message: this.form.message.trim(),
        });
        if (data?.error) {
          this.error = data.error_msg || fail;
          return;
        }
        this.sentTo = this.form.email;
        this.sent = true;
        this.$emit("sent", data?.message || null);
      } catch (e: any) {
        const d = e?.response?.data;
        // the session ended (Selldone answers 401 "Unauthorized."): say what to do, not the server's word
        if (e?.response?.status === 401) {
          this.error = t("dx.ask.login", "Log in to send your question.");
          me.NeedLogin();
          return;
        }
        const first = d?.errors && (Object.values(d.errors)[0] as any);
        this.error = (Array.isArray(first) ? first[0] : first) || d?.error_msg || d?.message || fail;
      } finally {
        this.busy = false;
      }
    },
  },
};
</script>
