/*
 * What the home's sections share: the directory (the listing's own title, description and specialties, read once
 * for the shell and the pages) and the routes of the specialist search. Live data only; no ids, names or counts.
 */
import { t } from "../../kalio/i18n/kalio-i18n";
import { guestCheckout } from "../ly";
import { dxCategoryRoute, dxDir, dxItemRoute, dxLoadDir, dxSearchRoute } from "./dx-data";

export default {
  props: {
    band: { type: Boolean, default: false },
    variant: { type: String, default: "" },
  },
  data: () => ({ dir: dxDir }),
  computed: {
    shop(this: any) {
      return this.$store.getters.getShop;
    },
    shopKey(this: any): string {
      return String(this.shop?.name || "");
    },
    /* the shop's own title, as the wordmark writes it */
    shopTitle(this: any): string {
      const n = String(this.shop?.title || "");
      return n.charAt(0).toUpperCase() + n.slice(1);
    },
    specialties(this: any): any[] {
      return this.dir.cats;
    },
    allTo() {
      return dxSearchRoute();
    },
    guest(this: any): boolean {
      return guestCheckout(this.shop);
    },
  },
  created(this: any) {
    dxLoadDir(this.shopKey);
  },
  methods: {
    t,
    categoryRoute: dxCategoryRoute,
    itemRoute: dxItemRoute,
  },
};
