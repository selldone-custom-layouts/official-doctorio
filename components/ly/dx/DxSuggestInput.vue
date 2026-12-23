<!--
  Doctorio – a search field that suggests while the visitor types (1.1.12).

  The directory's text search matches what is typed as it stands ("tund" finds Tunde Adeyemi, "tunda" finds no one),
  and the hero's and the search page's fields showed nothing until the form was sent. This field lists, a moment
  after the last key: the specialties whose name holds the words, and the specialists the directory's own search
  finds (dx-data dxSuggest: when the words find no one, the closest shorter spellings are tried and the list says
  so). A row opens the specialty or the profile; the last row opens every result. Enter with no row chosen sends
  the form the field stands in, as before.

  A combobox (WAI-ARIA 1.2): the input owns a listbox, Up/Down move through its options, Enter opens the chosen
  one, Escape closes the list. Any element given in the default slot stands beside the input (the search page's
  round button).
-->
<template>
  <span :class="['dx-sg', { '-open': open }]" @focusout="onFocusOut" @keydown.esc="onEsc">
    <input
      :id="id"
      ref="input"
      :aria-activedescendant="cursor >= 0 ? optId(cursor) : undefined"
      :aria-controls="id + '-sg'"
      :aria-expanded="open ? 'true' : 'false'"
      :placeholder="placeholder"
      :value="modelValue"
      aria-autocomplete="list"
      autocomplete="off"
      enterkeyhint="search"
      role="combobox"
      type="search"
      @focus="onFocus"
      @input="onInput"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
      @keydown.enter="onEnter"
    />
    <slot />
    <div v-show="open" :id="id + '-sg'" :aria-label="t('dx.sg.label', 'Suggestions')" class="dx-sg-pn" role="listbox" @mousedown.prevent>
      <p v-if="loose" class="dx-sg-h" role="presentation">
        {{ t("dx.sg.loose", "No exact match for “{q}”. Closest matches:", { q: text }) }}
      </p>
      <router-link
        v-for="(row, i) in rows"
        :id="optId(i)"
        :key="row.key"
        :aria-selected="i === cursor ? 'true' : 'false'"
        :class="['dx-sg-o', { '-hl': i === cursor }]"
        :to="row.to"
        role="option"
        tabindex="-1"
        @click="close"
      >
        <span aria-hidden="true" :class="['dx-sg-th', { '-ic': !row.photo }]"
          ><img v-if="row.photo" :src="row.photo" alt="" decoding="async" loading="lazy" /><ly-icon v-else :name="row.icon"
        /></span>
        <span class="dx-sg-tx"
          ><b data-shop-text><bdi>{{ row.title }}</bdi></b
          ><small v-if="row.sub" data-shop-text><bdi>{{ row.sub }}</bdi></small></span
        >
      </router-link>
      <p v-if="searching && !rows.length" class="dx-sg-h" role="presentation">{{ t("dx.find.searching", "Searching…") }}</p>
      <p v-else-if="!rows.length" class="dx-sg-h" role="presentation">{{ t("dx.sg.none", "Nothing matches “{q}”. Try a specialty, a clinic or a city.", { q: text }) }}</p>
    </div>
  </span>
</template>

<script>
import LyIcon from "../LyIcon.vue";
import { t } from "../../kalio/i18n/kalio-i18n";
import { dxCategoryRoute, dxItemRoute, dxPhoto, dxPlace, dxRankHits, dxSearchRoute, dxSubtitle, dxSuggest } from "./dx-data";

/* fewer letters than this suggest nothing (one letter matches half the directory) */
const MIN = 2;
const SHOWN = 6;

export default {
  name: "DxSuggestInput",
  components: { LyIcon },
  props: {
    modelValue: { type: String, default: "" },
    id: { type: String, required: true },
    placeholder: { type: String, default: "" },
    /* the shop's public name (the directory read) and its specialties (dx-data dxDir.cats) */
    shop: { type: String, default: "" },
    cats: { type: Array, default: () => [] },
  },
  emits: ["update:modelValue"],
  data: () => ({ open: false, cursor: -1, hits: [], term: "", exact: true, searching: false, seq: 0 }),
  computed: {
    text() {
      return String(this.modelValue || "").trim();
    },
    /* the list is of a looser spelling than what was typed */
    loose() {
      return !this.exact && this.hits.length > 0;
    },
    /* specialties whose name holds the words (of the looser spelling too, when that is what found people) */
    catRows() {
      const q = (this.loose ? this.term : this.text).toLowerCase();
      if (q.length < MIN) return [];
      return this.cats
        .filter((c) => String(c?.title || "").toLowerCase().includes(q))
        .slice(0, 3)
        .map((c) => ({ key: "c" + c.id, to: dxCategoryRoute(c), title: c.title, sub: t("dx.find.specialty", "Specialty"), photo: "", icon: "tag" }));
    },
    rows() {
      const people = this.hits.map((p) => ({
        key: "p" + p.id,
        to: dxItemRoute(p),
        title: p.title,
        sub: [dxSubtitle(p).specialty || p.category?.title, dxPlace(p)].filter(Boolean).join(" · "),
        photo: dxPhoto(p, 128) || "",
        icon: "user",
      }));
      const list = [...this.catRows, ...people];
      /* the last row: every result (of the spelling that found people) */
      if (list.length)
        list.push({
          key: "all",
          to: dxSearchRoute(this.loose ? this.term : this.text),
          title: t("ly.hdr.allFor", "See every result for “{q}”", { q: this.loose ? this.term : this.text }),
          sub: "",
          photo: "",
          icon: "arrow",
        });
      return list;
    },
  },
  beforeUnmount() {
    clearTimeout(this.timer);
  },
  methods: {
    t,
    optId(i) {
      return this.id + "-sg-" + i;
    },
    onInput(e) {
      this.$emit("update:modelValue", e.target.value);
      this.lookup(String(e.target.value || "").trim());
    },
    onFocus() {
      if (this.text.length >= MIN) {
        if (!this.hits.length && !this.searching) this.lookup(this.text);
        else this.open = true;
      }
    },
    /* the directory's own search, a moment after the last key */
    lookup(q) {
      clearTimeout(this.timer);
      const seq = ++this.seq;
      this.cursor = -1;
      if (q.length < MIN || !this.shop) {
        this.hits = [];
        this.term = "";
        this.exact = true;
        this.searching = false;
        this.open = false;
        return;
      }
      this.searching = true;
      this.open = true;
      this.timer = setTimeout(async () => {
        try {
          /* twice what is shown, so the nearest matches can be put first (dx-data dxRankHits) */
          const r = await dxSuggest(this.shop, q, SHOWN * 2);
          if (seq !== this.seq) return;
          this.hits = dxRankHits(r.items, r.term).slice(0, SHOWN);
          this.term = r.term;
          this.exact = r.exact;
        } catch {
          if (seq !== this.seq) return;
          this.hits = [];
          this.term = "";
          this.exact = true;
        } finally {
          if (seq === this.seq) this.searching = false;
        }
      }, 240);
    },
    move(d) {
      const n = this.rows.length;
      if (!n) return;
      if (!this.open) {
        this.open = true;
        return;
      }
      this.cursor = this.cursor < 0 ? (d > 0 ? 0 : n - 1) : (this.cursor + d + n) % n;
      this.$nextTick(() => document.getElementById(this.optId(this.cursor))?.scrollIntoView({ block: "nearest" }));
    },
    /* a chosen row opens; with none chosen the form the field stands in is sent */
    onEnter(e) {
      const row = this.open && this.cursor >= 0 ? this.rows[this.cursor] : null;
      this.close();
      if (!row) return;
      e.preventDefault();
      this.$router.push(row.to);
    },
    onEsc(e) {
      if (!this.open) return;
      /* the first Escape closes the list only (a search field's own Escape empties it) */
      e.preventDefault();
      e.stopPropagation();
      this.close();
    },
    onFocusOut(e) {
      if (!this.$el.contains(e.relatedTarget)) this.close();
    },
    close() {
      this.open = false;
      this.cursor = -1;
    },
  },
};
</script>
