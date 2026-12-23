<!-- The pending-payment line icons (24 × 24, strokes in the current colour): bank, card, a declined card, cash,
     a clock, a list, a tick. -->
<template>
  <svg aria-hidden="true" class="ly-pp-art" focusable="false" viewBox="0 0 24 24" v-html="paths"></svg>
</template>

<script>
const ART = {
  bank: '<path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18M12 3l9 5H3z"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  cardx: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M14 14l4 4M18 14l-4 4"/>',
  cash: '<rect x="3" y="7" width="18" height="11" rx="2"/><circle cx="12" cy="12.5" r="2.5"/><path d="M6 10.5v4M18 10.5v4"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  list: '<path d="M4 7h16M4 12h16M4 17h10"/>',
  tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  receipt: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/>',
};

export default {
  name: "LyPayArt",
  props: { kind: { type: String, default: "card" } },
  computed: {
    paths() {
      return ART[this.kind] || ART.card;
    },
  },
};
</script>
