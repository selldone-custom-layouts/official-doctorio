<!--
  "Health guides" (sections.json "dx-guides"): the shop's newest posts as cards (cover, date, title), three across
  (two or one when the shop has fewer). Hidden without posts; Selldone's demo posts never show once the shop has
  its own, and never on the home.
-->
<template>
  <section v-if="posts.length" id="guides" aria-labelledby="dx-gd-h" :class="['dx-sec', 'dx-gd', { 'dx-band': band }]">
    <div class="wrap">
      <header class="dx-sec-hd">
        <h2 id="dx-gd-h" class="dx-h2">{{ t("dx.home.guidesH", "Health guides") }}</h2>
        <router-link :to="blogTo" class="dx-btn -line">{{ t("dx.home.allGuides", "All guides") }}<ly-icon name="arrow" /></router-link>
      </header>
      <ul :class="['dx-posts', 'n' + posts.length]">
        <li v-for="b in posts" :key="b.id">
          <router-link :to="postRoute(b)" class="dx-post">
            <span class="dx-post-ph"><img v-if="postImg(b)" :src="postImg(b)" alt="" decoding="async" loading="lazy" /><ly-icon v-else name="doc" /></span>
            <span class="dx-post-tx">
              <time v-if="b.created_at" :datetime="b.created_at">{{ fmtDate(b.created_at) }}</time>
              <b data-shop-text><bdi>{{ b.title }}</bdi></b>
              <span v-if="b.description" data-shop-text>{{ b.description }}</span>
            </span>
          </router-link>
        </li>
      </ul>
    </div>
  </section>
</template>

<script>
import LyIcon from "../../../LyIcon.vue";
import dxHome from "../../../dx/dx-home";
import { fmtDate } from "../../../ly";
import { isDemoPost, journalPage, journalRoute, postRoute } from "../../../../kalio/pages/kalio-journal";

export default {
  name: "DxGuides",
  components: { LyIcon },
  mixins: [dxHome],
  data: () => ({ posts: [] }),
  computed: {
    blogTo() {
      return journalRoute();
    },
  },
  mounted() {
    journalPage({ page: 1, limit: 8 })
      .then(({ articles }) => {
        const list = (articles || [])
          .filter((a) => !isDemoPost(a, this.shop))
          .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
        this.posts = list.slice(0, 3);
      })
      .catch(() => (this.posts = []));
  },
  methods: {
    postRoute,
    fmtDate,
    postImg(b) {
      return b.image ? window.CDN.GET_SHOP_IMAGE_PATH(b.image, null) : null;
    },
  },
};
</script>
