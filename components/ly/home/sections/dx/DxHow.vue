<!--
  "How booking works" (sections.json "dx-how"): three numbered steps; the third follows the shop's checkout
  setting (guest checkout or sign-in). Beside them the "how" photo when the skin has one.
-->
<template>
  <section id="how" aria-labelledby="dx-how-h" :class="['dx-sec', 'dx-how', { 'dx-band': band, '-photo': !!photo }]">
    <div class="wrap dx-how-in">
      <ly-photo v-if="photo" :alt="t('dx.home.howAlt', 'A doctor showing a patient a result on a tablet')" class="dx-how-ph" name="how" />
      <div class="dx-how-tx">
        <h2 id="dx-how-h" class="dx-h2">{{ t("dx.home.howH", "How booking works") }}</h2>
        <ol class="dx-steps">
          <li v-for="(s, i) in steps" :key="i">
            <span aria-hidden="true" class="dx-step-n">{{ i + 1 }}</span>
            <div>
              <h3>{{ s[0] }}</h3>
              <p>{{ s[1] }}</p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>

<script>
import LyPhoto from "../../../LyPhoto.vue";
import { slotPhoto } from "../../../ly-photos";
import dxHome from "../../../dx/dx-home";

export default {
  name: "DxHow",
  components: { LyPhoto },
  mixins: [dxHome],
  computed: {
    photo() {
      return slotPhoto("how");
    },
    steps() {
      const t = this.t;
      return [
        [t("dx.home.step1", "Find the right specialist"), t("dx.home.step1P", "Filter by specialty, language, visit type and distance.")],
        [t("dx.home.step2", "Pick a day and time"), t("dx.home.step2P", "Open times come straight from each clinic’s calendar.")],
        /* what is paid at booking depends on the visit (nothing, its fee, or a deposit when the clinic takes one): the
           words hold for all three */
        [
          t("dx.home.step3Confirm", "Confirm your booking"),
          (this.guest
            ? t("dx.home.step3Guest", "Check out as a guest or sign in to keep your visits in one place.")
            : t("dx.home.step3SignIn", "Sign in, tell the clinic why you are coming and check out. Your visits stay in one place.")) +
            " " +
            t("dx.home.step3Pay", "You pay the clinic at your visit; where a clinic takes a payment or a deposit to book, you see the amount before you confirm."),
        ],
      ];
    },
  },
};
</script>
