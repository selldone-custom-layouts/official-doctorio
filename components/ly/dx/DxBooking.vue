<!--
  Doctorio – the appointment calendar of one specialist (the profile's booking box and the visit's product page).

  The specialist's listing profile points at a SERVICE product (item.meta.product_id). That product
  carries Selldone's native appointment settings: outputs.timezone, outputs.days (bookable hours per
  weekday), outputs.disabled (blocked dates) and outputs.capacity.hourly. This component only draws
  them differently; availability rules are Selldone's own (dx-data, "Appointment times": the day's times are
  cut from the weekday's hours by the visit's length, outputs.slot_minutes, and limited by
  outputs.min_notice_minutes and outputs.max_days_ahead), remaining seats come from the service-capacity
  endpoint, and the booking itself is a normal basket item with preferences.appointment = { date, hour }
  (and the minute, for a visit shorter than an hour) added through the storefront mixin. A time is kept
  here as a decimal hour (10.5 is 10:30).

  Visit details (visit type, reason for visit, …) are the product's native "inputs": the clinic
  defines the fields on the visit, the patient's answers are stored as the basket item's message
  (the same endpoint the stock basket form uses), so the clinic reads them on the order as usual.

  The look is the Layout's (family tokens only: open days and hours on the soft action tint, the chosen one on
  the action colour); what is sent is unchanged from Doctorio 1.0.2, except in deposit mode.

  Deposit mode (1.1.1): the page gives the profile's visit fee (fee, feeCurrency, feeUnit, itemId). When the
  visit's offer price is lower than that fee, the offer price is a booking deposit: the box says so (the summary,
  the button, the note) and keeps { fee, currency, unit, item } with the line as preferences.dx_deposit, next to
  the appointment, so the cart, the checkout and the order page can say "Booking deposit" too. With the fee equal
  to (or under) the offer price nothing changes and nothing extra is sent. Without a fee (the visit's page when
  its profile was not found) the amount reads "Due now to book" and no fee is named.

  The patient's own time (1.4.0, Selldone's update of 26 Dec 2026): when the shop allows it
  (shop.service_customer_timezone is not false) the box knows the patient's time zone (the device's, or the one
  chosen here) and sends it with the booking as preferences.appointment.customer_timezone. The visit stays on the
  clinic's clock; when the two clocks differ, each time also shows the patient's own time under it and the summary
  names both. "Email me a reminder" is Selldone's email_reminder (one hour before, sent by Selldone when the visit
  tracks its places and the booking carries the patient's zone). A zone name is sent only when it is one Selldone
  takes (dx-zones); if Selldone still refuses it, the booking is sent again without it.
-->
<template>
  <div class="dx-box dx-book" aria-live="polite">
    <div class="dx-book-hd">
      <h2 class="dx-t">{{ t("dx.bk.title", "Book a visit") }}</h2>
      <p v-if="timezone" class="dx-note dx-book-zone">
        <template v-if="twoClocks">{{ t("dx.bk.zoneBoth", "Times are the clinic’s: {clinic}. Under each time you see your own: {mine}.", { clinic: clinicZoneWord, mine: myZoneWord }) }}</template>
        <template v-else>{{ t("dx.bk.zoneOne", "Times are shown in the clinic’s time zone: {zone}.", { zone: clinicZoneWord }) }}</template>
        <!-- the space is written out (the release build drops a space between a text and a tag) -->
        <template v-if="canZone">{{ " " }}<button type="button" class="dx-textbtn dx-book-zbtn" :aria-expanded="zoneOpen" @click="zoneOpen = !zoneOpen">{{ twoClocks ? t("dx.bk.zoneChange", "Change my time zone") : t("dx.bk.zoneOther", "I am in another time zone") }}</button></template>
      </p>
      <div v-if="zoneOpen && canZone" class="dx-fld dx-book-zpick">
        <label :for="'dx-zone-' + productId">{{ t("dx.bk.zoneMine", "Your time zone") }}</label>
        <select :id="'dx-zone-' + productId" v-model="myZone">
          <optgroup v-if="zoneTop.length" :label="t('dx.vp.h.zoneTop', 'Suggested')">
            <option v-for="z in zoneTop" :key="'top-' + z.id" :value="z.id">{{ z.word }}</option>
          </optgroup>
          <optgroup v-for="g in zoneGroups" :key="g.region" :label="regionWord(g.region)">
            <option v-for="z in g.zones" :key="z.id" :value="z.id">{{ z.word }}</option>
          </optgroup>
        </select>
      </div>
    </div>

    <div v-if="loading || !feeReady" class="dx-skel" style="min-height: 260px"></div>

    <template v-else-if="!bookable">
      <p class="dx-warn">
        {{
          isMarketplace && product && !vendorProduct
            ? t("dx.bk.notTaking", "This specialist is not taking online bookings yet.")
            : t("dx.bk.notSetUp", "Online booking is not set up for this specialist yet.")
        }}
        <template v-if="error"> {{ error }}</template>
      </p>
      <router-link v-if="productId && !onProductPage" class="dx-btn -line -block" :to="productRoute">{{ t("dx.bk.openVisit", "Open visit page") }}</router-link>
    </template>

    <template v-else>
      <!-- Month (its own block, so a wide box can put the hours beside it: 1.1.13) -->
      <div class="dx-book-cal">
      <div class="dx-calhead">
        <button type="button" :disabled="!canGoBack" :aria-label="t('dx.bk.prevMonth', 'Previous month')" @click="shiftMonth(-1)"><ly-icon name="left" /></button>
        <strong>{{ monthLabel }}</strong>
        <button type="button" :disabled="!canGoForward" :aria-label="t('dx.bk.nextMonth', 'Next month')" @click="shiftMonth(1)"><ly-icon name="right" /></button>
      </div>

      <div class="dx-cal" role="grid" :aria-label="monthLabel">
        <div v-for="w in weekdayNames" :key="w" class="dx-wd" role="columnheader">{{ w }}</div>
        <template v-for="cell in cells" :key="cell.key">
          <span v-if="!cell.date" aria-hidden="true"></span>
          <button
            v-else
            type="button"
            class="dx-day"
            :class="{ 'dx-ok': cell.open, 'dx-sel': cell.date === date }"
            :disabled="!cell.open"
            :aria-pressed="cell.date === date"
            :aria-label="dayLabel(cell.date) + (cell.open ? '' : ', ' + t('dx.bk.unavailable', 'unavailable'))"
            @click="selectDate(cell.date)"
          >
            {{ cell.day }}
          </button>
        </template>
      </div>
      </div>

      <div class="dx-book-rest">
      <!-- Slots -->
      <div v-if="date" class="dx-slots">
        <div class="dx-slots-hd">
          <strong>{{ dayLabel(date) }}</strong>
          <span v-if="capacityLoading" class="dx-note">{{ t("dx.bk.checking", "Checking availability…") }}</span>
        </div>

        <p v-if="!hours.length" class="dx-note">{{ t("dx.bk.noTimes", "No times left on this day.") }}</p>
        <p v-else-if="slotMinutes < 60" class="dx-note">{{ t("dx.bk.each", "Each visit takes {n} minutes.", { n: slotMinutes }) }}</p>

        <template v-for="part in parts" :key="part.key">
          <div class="dx-part">{{ part.title }}</div>
          <div class="dx-slotgrid">
            <button
              v-for="h in part.hours"
              :key="h"
              type="button"
              class="dx-slot"
              :class="{ 'dx-sel': hour === h }"
              :disabled="isFull(h) || busy"
              :aria-pressed="hour === h"
              :aria-label="slotAria(h)"
              @click="hour = h"
            >
              {{ hourLabel(h) }}
              <small v-if="twoClocks" class="dx-slot-my">{{ myLabel(h) }}</small>
              <small v-if="leftLabel(h)">{{ leftLabel(h) }}</small>
            </button>
          </div>
        </template>
        <p v-if="capacityError" class="dx-note">
          {{ t("dx.bk.noLive", "Live availability could not be checked; the clinic confirms the time after you book.") }}
        </p>
      </div>
      <p v-else class="dx-note">{{ t("dx.bk.pickDay", "Pick a highlighted day to see open times.") }}</p>

      <!-- Visit details: the fields the clinic defined on this visit -->
      <div v-if="fields.length && date && hour != null" class="dx-intake">
        <div>
          <h3 class="dx-t -sm">{{ t("dx.bk.details", "Visit details") }}</h3>
          <p v-if="intro" class="dx-note" data-shop-text>{{ intro }}</p>
        </div>

        <template v-for="f in fields" :key="f.name">
          <fieldset v-if="f.kind === 'choice'" class="dx-fld">
            <legend data-shop-text>{{ f.title }}</legend>
            <div class="dx-seg">
              <button v-for="o in f.options" :key="o" type="button" :disabled="busy" :aria-pressed="answers[f.name] === o" data-shop-text @click="answers[f.name] = o">
                {{ o }}
              </button>
            </div>
          </fieldset>

          <div v-else-if="f.kind === 'select'" class="dx-fld">
            <label :for="fieldId(f)" data-shop-text>{{ f.title }}</label>
            <select :id="fieldId(f)" v-model="answers[f.name]" :multiple="f.multiple" :disabled="busy">
              <option v-if="!f.multiple" :value="undefined">{{ t("dx.bk.choose", "Choose…") }}</option>
              <option v-for="o in f.options" :key="o" :value="o">{{ o }}</option>
            </select>
          </div>

          <fieldset v-else-if="f.kind === 'yesno'" class="dx-fld">
            <legend data-shop-text>{{ f.title }}</legend>
            <div class="dx-seg">
              <button type="button" :disabled="busy" :aria-pressed="answers[f.name] === true" @click="answers[f.name] = true">
                {{ t("dx.bk.yes", "Yes") }}
              </button>
              <button type="button" :disabled="busy" :aria-pressed="answers[f.name] === false" @click="answers[f.name] = false">
                {{ t("dx.bk.no", "No") }}
              </button>
            </div>
          </fieldset>

          <div v-else class="dx-fld">
            <label :for="fieldId(f)" data-shop-text>{{ f.title }}</label>
            <input
              :id="fieldId(f)"
              v-model.trim="answers[f.name]"
              type="text"
              maxlength="200"
              autocomplete="off"
              :placeholder="f.hint.length <= HINT_INLINE_MAX ? f.hint : undefined"
              :aria-describedby="f.hint.length > HINT_INLINE_MAX ? fieldId(f) + '-hint' : undefined"
              :disabled="busy"
            />
            <!-- A long hint would be cut off inside the field. -->
            <span v-if="f.hint.length > HINT_INLINE_MAX" :id="fieldId(f) + '-hint'" class="dx-note" data-shop-text>{{ f.hint }}</span>
          </div>
        </template>
      </div>

      <!-- Summary -->
      <dl v-if="date && hour != null" class="dx-kv">
        <dt>{{ t("dx.bk.when", "When") }}</dt>
        <dd>
          {{ dayLabel(date) }}, {{ shared ? hourRange(hour) : hourLabel(hour) }}<template v-if="twoClocks">{{ " " + t("dx.bk.atClinic", "at the clinic") }}</template>
          <small v-if="twoClocks" class="dx-kv-my">{{ t("dx.bk.yourWhen", "{when} your time ({zone})", { when: myWhen, zone: myZonePlace }) }}</small>
        </dd>
        <dt>{{ t("dx.bk.length", "Length") }}</dt>
        <dd>{{ sessionLabel }}</dd>
        <template v-for="row in answerRows" :key="row.k">
          <dt data-shop-text>{{ row.k }}</dt>
          <dd data-shop-text>{{ row.v }}</dd>
        </template>
        <!-- booked without a payment: the fee is paid to the clinic at the visit -->
        <template v-if="payMode === 'agreed'">
          <dt>{{ t("dx.bk.fee", "Fee") }}</dt>
          <dd class="dx-dep-v">
            <b v-if="feeLabel" class="money">{{ feeLabel }}</b> <span>{{ payWhere }}</span>
          </dd>
          <dt>{{ t("dx.dep.dueTotal", "Due now") }}</dt>
          <dd>{{ t("dx.req.nothing", "Nothing") }}</dd>
        </template>
        <template v-else-if="payMode === 'full'">
          <dt>{{ t("dx.bk.fee", "Fee") }}</dt>
          <dd class="money">{{ dueLabel }}</dd>
        </template>
        <template v-else>
          <dt>{{ payMode === "deposit" ? t("dx.dep.toBook", "Deposit to book") : t("dx.dep.dueNow", "Due now to book") }}</dt>
          <dd class="dx-dep-v">
            <b class="money">{{ dueLabel }}</b> <span v-if="payMode === 'deposit'">{{ t("dx.dep.now", "due now") }}</span>
          </dd>
          <dt>{{ t("dx.dep.atClinic", "At the clinic") }}</dt>
          <dd class="dx-dep-v">
            <b v-if="restLabel" class="money">{{ t("dx.dep.fromAmount", "from {amount}", { amount: restLabel }) }}</b>
            <span>{{ payMode === "deposit" ? t("dx.dep.rest", "The rest of the fee and any extra services, billed by the clinic") : t("dx.dep.restOpen", "Any remaining fee and extra services, billed by the clinic") }}</span>
          </dd>
        </template>
      </dl>

      <p v-if="shared && date && hour != null" class="dx-note">
        {{ t("dx.bk.window", "Your visit starts within this hour. The clinic confirms the exact time.") }}
      </p>

      <!-- Selldone's own reminder email, one hour before the visit (needs the patient's zone on the booking) -->
      <label v-if="canRemind && date && hour != null" class="dx-check dx-book-remind">
        <input v-model="remind" type="checkbox" :disabled="busy" />
        <span>{{ t("dx.bk.remind", "Email me a reminder one hour before the visit") }}</span>
      </label>

      <!-- how a booking of this visit is confirmed (the product's capacity.approval); nothing when capacity is not tracked -->
      <p v-if="approvalLine" class="dx-note dx-how"><ly-icon :name="approval === 'manual' ? 'clock' : 'check'" /><span>{{ approvalLine }}</span></p>

      <p v-if="inBasket" class="dx-notice">
        {{ savedLabel ? t("dx.bk.inCartFor", "This visit is already in your cart for {when}.", { when: savedLabel }) : t("dx.bk.inCart", "This visit is already in your cart.") }}
      </p>

      <button type="button" class="dx-btn -lg -block dx-book-go" :disabled="busy || !date || hour == null || !!missing" @click="book">
        {{ busy ? t("dx.bk.adding", "Adding…") : inBasket ? t("dx.bk.change", "Change to this time") : payMode === "deposit" ? t("dx.dep.book", "Book with a {amount} deposit", { amount: dueLabel }) : t("dx.bk.book", "Book this time") }}
      </button>
      <router-link v-if="inBasket" class="dx-btn -line -block" :to="basketRoute">{{ t("dx.bk.toCheckout", "Go to checkout") }}</router-link>
      <p class="dx-note">
        <!-- the space is written out: the release build drops a space at the end of a template (seen live, 23 Dec 2026) -->
        <template v-if="missing && date && hour != null">{{ t("dx.bk.missing", "Choose “{field}” to continue.", { field: missing }) + " " }}</template>
        <template v-if="payMode === 'agreed'">{{ t("dx.pc.next", "You review and confirm the booking on the next step. Nothing is charged now; you pay the clinic at your visit.") }}</template>
        <template v-else-if="payMode === 'deposit'">{{ t("dx.dep.next", "You review and pay on the next step. Only the {amount} deposit is charged now; the clinic bills the rest of the visit.", { amount: dueLabel }) }}</template>
        <template v-else-if="payMode === 'open'">{{ t("dx.dep.nextOpen", "You review and pay {amount} on the next step. The clinic bills any remaining fee and extra services.", { amount: dueLabel }) }}</template>
        <template v-else>{{ t("dx.bk.next", "You review and pay on the next step. Nothing is charged yet.") }}</template>
        <template v-if="needsLogin"> {{ t("dx.bk.signIn", "You will be asked to sign in first; your selection is kept.") }}</template>
      </p>
      </div>
    </template>
  </div>
</template>

<script lang="ts">
import {
  formatAppointmentRequest,
  getServiceClock,
  getServiceTimezone,
} from "@selldone/components-vue/storefront/product/service/service-appointment";
import { ShopOptionsHelper } from "@selldone/core-js/helper/shop/ShopOptionsHelper";
import { BusinessModel } from "@selldone/core-js/enums/shop/BusinessModel";
import AuthMixin from "@selldone/components-vue/mixin/auth/AuthMixin.ts";
import NotificationService from "@selldone/components-vue/plugins/notification/NotificationService.ts";
import LyIcon from "../LyIcon.vue";
import { t } from "../../kalio/i18n/kalio-i18n";
import { DX_DEPOSIT_KEY, dxApproval, dxApprovalLine, dxCapacity, dxCapacityKey, dxDayLabel, dxDaySlots, dxDepositNote, dxHourLabel, dxHourRange, dxIsAgreed, dxIsDeposit, dxMoney, dxOffer, dxPayWhere, dxProduct, dxSeats, dxSlotMinutes, dxSlotOf, dxSlotParts } from "./dx-data";
import type { DxDepositNote } from "./dx-data";
import { clockIn, deviceZone, sameClock, zoneKnown, zoneList, zoneOffset, zonePlace, zoneRegionWord, zoneWord, zonedInstant } from "./dx-zones";

declare const window: any;
declare const axios: any;

const MONTHS_AHEAD = 3;
/** A selection kept across a sign-in redirect is only restored for this long. */
const PENDING_TTL_MS = 30 * 60000;
/** The time zone a patient chose here is kept on the device for their next booking. */
const ZONE_KEY = "dx-my-zone";

type Field = {
  name: string;
  title: string;
  hint: string;
  kind: "choice" | "select" | "yesno" | "text";
  options: string[];
  multiple: boolean;
};

export default {
  name: "DxBooking",
  components: { LyIcon },
  mixins: [AuthMixin],
  inject: ["$shop"],
  props: {
    productId: { type: [Number, String], default: null },
    sessionMin: { type: [Number, String], default: null },
    /** on the visit's own product page there is no "open visit page" link */
    onProductPage: { type: Boolean, default: false },
    /** the visit fee on the specialist's profile (the listing item), when the page knows it */
    fee: { type: [Number, String], default: null },
    feeCurrency: { type: String, default: "" },
    feeUnit: { type: String, default: "" },
    /** the profile (listing item) the fee comes from */
    itemId: { type: [Number, String], default: null },
    /** false while the page is still looking for the profile's fee */
    feeReady: { type: Boolean, default: true },
  },
  emits: ["loaded"],
  data: () => ({
    loading: true,
    error: "",
    product: null as any,
    now: Date.now(),
    timer: null as any,
    month: "" as string, // YYYY-MM
    date: null as string | null,
    /** the chosen time, a decimal hour on the clinic's clock (10.5 is 10:30) */
    hour: null as number | null,
    /** Time to select once the watcher of a restored date has run. */
    restoreHour: null as number | null,
    remaining: null as Record<string, number> | null,
    capacityLoading: false,
    capacityError: false,
    capacitySeq: 0,
    busy: false,
    answers: {} as Record<string, any>,
    HINT_INLINE_MAX: 36,
    /** the patient's own time zone (an IANA name Selldone takes), "" when the device does not say */
    myZone: "",
    zoneOpen: false,
    /** Selldone's reminder email, one hour before */
    remind: true,
  }),
  computed: {
    shopName(): string {
      return String((this as any).$shop?.name || "");
    },
    outputs(): any {
      return this.product?.outputs || null;
    },
    timezone(): string | null {
      return this.outputs ? getServiceTimezone(this.outputs) : null;
    },
    /** The shop lets a booking keep the customer's time zone (Selldone's service_customer_timezone, on unless the
     *  marketplace switched it off). */
    canZone(): boolean {
      const shop = (this as any).getShop?.() || {};
      return (shop.service_customer_timezone ?? shop.marketplace?.service_customer_timezone) !== false;
    },
    /** The zone that goes with the booking: the patient's, when the shop takes one and Selldone knows the name. */
    sendZone(): string {
      return this.canZone && zoneKnown(this.myZone) ? this.myZone : "";
    },
    /** A moment to compare the two clocks at: the chosen time, else noon of the chosen day, else now. */
    zoneMoment(): number {
      if (!this.timezone || !this.date) return this.now;
      const at = zonedInstant(this.date, this.hour != null ? Math.round((this.hour as number) * 60) : 12 * 60, this.timezone);
      return Number.isFinite(at) ? at : this.now;
    },
    /** The patient's clock reads another time than the clinic's: every time then shows both. */
    twoClocks(): boolean {
      return !!this.sendZone && !!this.timezone && !sameClock(this.sendZone, this.timezone, this.zoneMoment);
    },
    /** "Los Angeles, Pacific Time (GMT−8)" */
    clinicZoneWord(): string {
      return this.timezone ? zoneWord(this.timezone, true) : "";
    },
    myZoneWord(): string {
      return this.sendZone ? zoneWord(this.sendZone) : "";
    },
    myZonePlace(): string {
      return this.sendZone ? zonePlace(this.sendZone) : "";
    },
    /** The chosen time on the patient's own clock: "Tue, Dec 29, 6:00 PM". */
    myWhen(): string {
      if (!this.twoClocks || !this.date || this.hour == null) return "";
      const c = clockIn(zonedInstant(this.date, Math.round((this.hour as number) * 60), this.timezone as string), this.sendZone);
      return dxDayLabel(c.date) + ", " + (this.shared ? dxHourRange(c.minutes / 60) : dxHourLabel(c.minutes / 60));
    },
    zoneGroups(): { region: string; zones: { id: string; word: string }[] }[] {
      return this.zoneOpen ? zoneList(this.myZone) : [];
    },
    /** On top of the list: this device's zone and the clinic's. */
    zoneTop(): { id: string; word: string }[] {
      const top: { id: string; word: string }[] = [];
      const here = deviceZone();
      if (zoneKnown(here)) top.push({ id: here, word: t("dx.bk.zoneHere", "{zone}: this device", { zone: zoneWord(here) }) });
      if (this.timezone && this.timezone !== here && zoneKnown(this.timezone)) top.push({ id: this.timezone, word: t("dx.bk.zoneClinic", "{zone}: the clinic", { zone: zoneWord(this.timezone) }) });
      return top;
    },
    /** Selldone sends the reminder for a visit that tracks its places, to a booking that carries the patient's zone. */
    canRemind(): boolean {
      return !!this.sendZone && this.hourlyCapacity;
    },
    bookable(): boolean {
      if (!this.product || this.product.type !== "SERVICE" || !this.timezone || !this.outputs?.days) return false;
      // In a marketplace a visit without a vendor offer cannot be put in a basket.
      return !this.isMarketplace || !!this.vendorProduct;
    },
    today(): string {
      return this.timezone ? getServiceClock(this.timezone, this.now).date : "";
    },
    firstMonth(): string {
      return this.today.slice(0, 7);
    },
    /** The visit's length in minutes (Selldone's slot_minutes: 15, 20, 30, 45 or 60). */
    slotMinutes(): number {
      return dxSlotMinutes(this.outputs);
    },
    lastMonth(): string {
      const far = this.addMonths(this.firstMonth, MONTHS_AHEAD);
      /* a clinic that takes bookings only so many days ahead: the calendar ends in that day's month */
      const ahead = this.outputs?.max_days_ahead;
      if (ahead == null || ahead === "" || !Number.isFinite(Number(ahead)) || !this.today) return far;
      const last = new Date(`${this.today}T12:00:00Z`);
      last.setUTCDate(last.getUTCDate() + Math.max(0, Number(ahead)));
      const month = last.toISOString().slice(0, 7);
      return month < far ? month : far;
    },
    canGoBack(): boolean {
      return this.month > this.firstMonth;
    },
    canGoForward(): boolean {
      return this.month < this.lastMonth;
    },
    monthLabel(): string {
      if (!this.month) return "";
      return new Intl.DateTimeFormat(document.documentElement.lang || undefined, { timeZone: "UTC", month: "long", year: "numeric" }).format(
        new Date(`${this.month}-01T12:00:00Z`),
      );
    },
    cells(): { key: string; date: string | null; day: number; open: boolean }[] {
      if (!this.month) return [];
      const first = new Date(`${this.month}-01T12:00:00Z`);
      const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
      const out: any[] = [];
      for (let i = 0; i < first.getUTCDay(); i++) out.push({ key: `p${i}`, date: null, day: 0, open: false });
      for (let d = 1; d <= count; d++) {
        const date = `${this.month}-${String(d).padStart(2, "0")}`;
        out.push({ key: date, date, day: d, open: dxDaySlots(this.outputs, date, this.now).length > 0 });
      }
      return out;
    },
    /** The chosen day's times (decimal hours), by Selldone's slot rule. */
    hours(): number[] {
      return this.date ? dxDaySlots(this.outputs, this.date, this.now) : [];
    },
    /** Su Mo Tu … in the visitor's language (4 Jan 1970 was a Sunday). */
    weekdayNames(): string[] {
      const f = new Intl.DateTimeFormat(document.documentElement.lang || undefined, { weekday: "short", timeZone: "UTC" });
      return [0, 1, 2, 3, 4, 5, 6].map((i) => f.format(new Date(Date.UTC(1970, 0, 4 + i))).slice(0, 2));
    },
    parts(): { key: string; title: string; hours: number[] }[] {
      const groups = [
        { key: "am", title: t("dx.bk.morning", "Morning"), hours: this.hours.filter((h) => h % 24 < 12) },
        { key: "pm", title: t("dx.bk.afternoon", "Afternoon"), hours: this.hours.filter((h) => h % 24 >= 12 && h % 24 < 17) },
        { key: "ev", title: t("dx.bk.evening", "Evening"), hours: this.hours.filter((h) => h % 24 >= 17) },
      ];
      return groups.filter((g) => g.hours.length);
    },
    hourlyCapacity(): boolean {
      return this.outputs?.capacity?.hourly != null;
    },
    /** The clinic takes several patients at one time (Selldone's places per time). */
    multi(): boolean {
      return Number(this.outputs?.capacity?.hourly) > 1;
    },
    /**
     * Several patients share one whole hour (three 20-minute visits set up as "3 per hour", from before a visit
     * could be shorter than an hour). The platform then books the hour, not the minute, so the patient is shown
     * the hour as a window. A visit with its own length (slot_minutes under 60) is booked at its exact time.
     */
    shared(): boolean {
      return this.multi && this.slotMinutes === 60;
    },
    isMarketplace(): boolean {
      return (this as any).getShop()?.model === BusinessModel.MARKETPLACE.code;
    },
    /**
     * Marketplace: a visit is sold by a vendor, so the basket line needs that vendor's offer.
     * Same pick as the stock product page: offers for the product itself, first one by default.
     */
    vendorProduct(): any {
      const offers = Array.isArray(this.product?.vendor_products) ? this.product.vendor_products : [];
      return offers.find((o: any) => !o.variant_id) || offers[0] || null;
    },
    /** How a booking is confirmed: "automatic", "manual", or "" (the service does not track capacity). */
    approval(): string {
      return dxApproval(this.product);
    },
    approvalLine(): string {
      return dxApprovalLine(this.product);
    },
    /** What the cart charges for this visit (the vendor's offer in a marketplace). */
    offer(): { price: number; currency: string } | null {
      return dxOffer(this.product);
    },
    dueLabel(): string {
      return this.offer ? dxMoney(this.offer.price, this.offer.currency || undefined) : "";
    },
    /** The note a deposit booking already kept with this visit's line in the cart. */
    keptNote(): DxDepositNote | null {
      return dxDepositNote(this.basketItem);
    },
    /**
     * agreed: the clinic sets the fee after the request (the product's pricing mode is not FIX), nothing is charged
     * at booking · deposit: the offer price is lower than the profile's fee · full: the fee is charged at booking ·
     * open: no fee is known here, so the amount is only "due now".
     */
    payMode(): "agreed" | "deposit" | "full" | "open" {
      if (dxIsAgreed(this.product)) return "agreed";
      if (!this.offer) return "full";
      const fee = Number(this.fee);
      if (this.fee != null && this.fee !== "" && fee > 0)
        return dxIsDeposit(this.offer.price, fee, this.offer.currency, this.feeCurrency) ? "deposit" : "full";
      return this.keptNote && dxIsDeposit(this.offer.price, this.keptNote.fee, this.offer.currency, this.keptNote.currency) ? "deposit" : "open";
    },
    /** What a deposit booking keeps with the line (from the profile's fee, else the note already on the line). A
     *  visit whose fee the clinic sets keeps the profile's fee the same way, so the cart and the order can name it. */
    depositNote(): DxDepositNote | null {
      if ((this.payMode !== "deposit" && this.payMode !== "agreed") || !this.offer) return null;
      const fee = Number(this.fee);
      if (this.fee != null && this.fee !== "" && fee > 0)
        return {
          fee,
          currency: this.feeCurrency || this.offer.currency,
          unit: String(this.feeUnit || ""),
          item: Number(this.itemId) || null,
          ...(this.payMode === "agreed" ? { mode: "agreed" as const } : {}),
        };
      return this.payMode === "deposit" ? this.keptNote : null;
    },
    /** "Pay at the clinic", or "Pay the clinic directly" once a video visit is chosen. */
    payWhere(): string {
      return dxPayWhere(this.answerRows.find((r) => /visit\s*type/i.test(r.k))?.v || "");
    },
    /** The profile's fee as money ("" when no fee is known here). */
    feeLabel(): string {
      const fee = Number(this.fee);
      return this.fee != null && this.fee !== "" && fee > 0 ? dxMoney(fee, this.feeCurrency || this.offer?.currency || undefined) : "";
    },
    /** The rest of the fee, a number only when the fee is known. */
    restLabel(): string {
      const note = this.depositNote;
      return note && this.offer ? dxMoney(note.fee - this.offer.price, note.currency || undefined) : "";
    },
    sessionLabel(): string {
      /* the visit's own length when the clinic set one; else the profile's, else the hour that is booked */
      if (this.slotMinutes < 60) return t("dx.bk.minutes", "{n} min", { n: this.slotMinutes });
      const n = Number(this.sessionMin);
      return Number.isFinite(n) && n > 0 ? t("dx.bk.minutes", "{n} min", { n }) : t("dx.bk.hourSlot", "1 hour slot");
    },
    /** Fields the patient can answer here. Files stay on the basket page, where uploads are handled. */
    fields(): Field[] {
      const inputs = Array.isArray(this.product?.inputs) ? this.product.inputs : [];
      return inputs
        .filter((i: any) => i?.name && [undefined, null, "text", "select", "switch"].includes(i.type))
        .map((i: any) => {
          const options = Array.isArray(i.selects) ? i.selects.map(String) : [];
          const multiple = !!i.multiple;
          const kind =
            i.type === "select" ? (!multiple && options.length <= 4 ? "choice" : "select") : i.type === "switch" ? "yesno" : "text";
          return { name: String(i.name), title: String(i.title || i.name), hint: String(i.hint || ""), kind, options, multiple };
        });
    },
    /** The clinic's instructions for the form (plain text only). */
    intro(): string {
      return String(this.product?.message || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    },
    /** A single-choice field (visit type, …) must be decided before booking. */
    missing(): string {
      const f = this.fields.find((x) => (x.kind === "choice" || (x.kind === "select" && !x.multiple)) && !this.answers[x.name]);
      return f ? f.title : "";
    },
    answerRows(): { k: string; v: string }[] {
      return this.fields
        .filter((f) => f.kind === "choice" && this.answers[f.name])
        .map((f) => ({ k: f.title, v: String(this.answers[f.name]) }));
    },
    basket(): any {
      return typeof (this as any).getBasket === "function" ? (this as any).getBasket("SERVICE") : null;
    },
    basketItem(): any {
      return this.basket?.items?.find((i: any) => i.product_id === this.product?.id) || null;
    },
    inBasket(): boolean {
      return !!this.basketItem;
    },
    savedLabel(): string | null {
      /* the time the cart holds, in the box's own words (the platform helper's text when the line has no usable hour) */
      const ap = this.basketItem?.preferences?.appointment;
      if (ap?.date && Number.isFinite(Number(ap.hour))) return dxDayLabel(String(ap.date)) + ", " + (this.shared && ap.minute == null ? dxHourRange(Number(ap.hour)) : dxHourLabel(dxSlotOf(ap)));
      return formatAppointmentRequest(ap, undefined);
    },
    needsLogin(): boolean {
      const me = this as any;
      return !me.USER() && !ShopOptionsHelper.HasGuestCheckout(me.getShop());
    },
    productRoute(): any {
      return { name: window.$storefront.routes.PRODUCT_PAGE, params: { product_id: String(this.productId) }, query: this.itemId ? { from: String(this.itemId) } : {} };
    },
    basketRoute(): any {
      return { name: window.$storefront.routes.BASKET_PAGE, params: { type: "SERVICE" } };
    },
    pendingKey(): string {
      return `dx-booking:${this.shopName}:${this.productId}`;
    },
  },
  watch: {
    productId: {
      immediate: true,
      handler() {
        this.load();
      },
    },
    date() {
      this.hour = this.restoreHour != null && this.hours.includes(this.restoreHour) ? this.restoreHour : null;
      this.restoreHour = null;
      this.loadCapacity();
    },
    /** The basket can arrive after the visit: show the answers already saved with it. */
    "basketItem.id"() {
      this.syncAnswers();
      this.syncZone();
    },
    myZone(zone: string) {
      try {
        if (zone && zone !== deviceZone()) localStorage.setItem(ZONE_KEY, zone);
        else localStorage.removeItem(ZONE_KEY);
      } catch {
        // Storage can be unavailable; the choice then lasts for this page.
      }
    },
  },
  created() {
    /* the patient's zone: the one chosen here before, else the device's (by the name Selldone takes) */
    let kept = "";
    try {
      kept = localStorage.getItem(ZONE_KEY) || "";
    } catch {
      kept = "";
    }
    const zone = zoneKnown(kept) ? kept : deviceZone();
    this.myZone = zoneKnown(zone) ? zone : "";
  },
  mounted() {
    this.timer = setInterval(() => (this.now = Date.now()), 60000);
  },
  beforeUnmount() {
    clearInterval(this.timer);
    this.capacitySeq++;
  },
  methods: {
    t,
    hourLabel: dxHourLabel,
    hourRange: dxHourRange,
    dayLabel: dxDayLabel,
    regionWord: zoneRegionWord,
    /** A time of the chosen day on the patient's own clock: "6:00 PM", with the weekday when it is another day there. */
    myLabel(h: number): string {
      if (!this.date || !this.timezone || !this.sendZone) return "";
      const at = zonedInstant(this.date, Math.round(h * 60), this.timezone);
      if (!Number.isFinite(at)) return "";
      const c = clockIn(at, this.sendZone);
      const time = dxHourLabel(c.minutes / 60);
      if (c.date === this.date) return time;
      const day = new Intl.DateTimeFormat(document.documentElement.lang || undefined, { timeZone: "UTC", weekday: "short" }).format(new Date(c.date + "T12:00:00Z"));
      return time + " " + day;
    },
    /** A visit already in the cart keeps the zone and the reminder it was booked with. */
    syncZone() {
      const ap = this.basketItem?.preferences?.appointment;
      if (!ap) return;
      if (zoneKnown(String(ap.customer_timezone || ""))) this.myZone = String(ap.customer_timezone);
      if (typeof ap.email_reminder === "boolean") this.remind = ap.email_reminder;
    },

    async load() {
      this.loading = true;
      this.error = "";
      this.product = null;
      this.date = null;
      this.hour = null;
      this.restoreHour = null;
      this.answers = {};
      if (!this.productId || !this.shopName) {
        this.loading = false;
        return;
      }
      try {
        this.product = await dxProduct(this.shopName, this.productId);
        this.now = Date.now();
        this.month = this.firstMonth;
        this.syncAnswers();
        this.syncZone();
        if (!this.restorePending()) this.selectFirstOpenDay();
        this.$emit("loaded", this.product);
      } catch (e: any) {
        this.error = e?.message || "";
      } finally {
        this.loading = false;
      }
    },
    addMonths(month: string, delta: number): string {
      if (!month) return "";
      const [y, m] = month.split("-").map(Number);
      const d = new Date(Date.UTC(y, m - 1 + delta, 1));
      return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    },
    shiftMonth(delta: number) {
      const next = this.addMonths(this.month, delta);
      if (next < this.firstMonth || next > this.lastMonth) return;
      this.month = next;
    },
    /** Land the patient on the first bookable day instead of an empty calendar. */
    selectFirstOpenDay() {
      if (!this.bookable) return;
      for (let i = 0; i <= MONTHS_AHEAD; i++) {
        const month = this.addMonths(this.firstMonth, i);
        const first = new Date(`${month}-01T12:00:00Z`);
        const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
        for (let d = 1; d <= count; d++) {
          const date = `${month}-${String(d).padStart(2, "0")}`;
          if (dxDaySlots(this.outputs, date, this.now).length) {
            this.month = month;
            this.date = date;
            return;
          }
        }
      }
    },
    selectDate(date: string) {
      this.date = date;
    },

    //―――――――――――――――――――――― Visit details ――――――――――――――――――――

    fieldId(f: Field): string {
      return `dx-in-${this.productId}-${f.name}`;
    },
    /** Answers saved with the basket item win; otherwise the clinic's defaults. */
    syncAnswers() {
      const saved = this.basketItem?.message;
      const stored = saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
      const inputs = Array.isArray(this.product?.inputs) ? this.product.inputs : [];
      const next: Record<string, any> = {};
      for (const f of this.fields) {
        const current = this.answers[f.name];
        const fallback = inputs.find((i: any) => String(i?.name) === f.name)?.default;
        const value = current !== undefined && current !== "" ? current : (stored[f.name] ?? fallback);
        if (value !== undefined && value !== null) next[f.name] = value;
      }
      this.answers = next;
    },
    /** Store the answers as the basket item's message (same endpoint as the stock basket form). */
    async saveAnswers(basket: any, item: any) {
      if (!this.fields.length || !basket?.id || !item?.id) return;
      const before = item.message && typeof item.message === "object" && !Array.isArray(item.message) ? item.message : {};
      const message: Record<string, any> = { ...before };
      for (const f of this.fields) {
        const v = this.answers[f.name];
        if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) delete message[f.name];
        else message[f.name] = v;
      }
      if (JSON.stringify(message) === JSON.stringify(before)) return;

      const form = new FormData();
      form.append("basket_id", String(basket.id));
      form.append("basket_item_id", String(item.id));
      form.append("message", JSON.stringify(message));
      const { data } = await axios.post(window.XAPI.POST_BASKET_ITEM_MESSAGE(this.shopName, this.product.id), form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (data?.error) throw new Error(data.error_msg || "");
      if (data?.item) {
        item.message = data.item.message;
        /* The cart reads the store's own line (a reactive copy of the basket add-to-cart returned): give it the
           saved answers too, so the cart shows them without a reload. */
        const stored = this.basket?.items?.find((i: any) => i.id === item.id);
        if (stored && stored !== item) stored.message = data.item.message;
      }
    },
    /** The visit is booked either way; the basket page shows the same form if saving failed here. */
    async saveAnswersSafely(basket: any, item: any) {
      try {
        await this.saveAnswers(basket, item);
      } catch {
        NotificationService.showErrorAlert(
          null,
          t("dx.bk.notSaved", "Your visit was added, but the visit details were not saved. Please fill them in on the next step."),
        );
      }
    },

    //―――――――――――――――――――――― Selection kept across sign-in ――――――――――――――――――――

    savePending() {
      try {
        sessionStorage.setItem(
          this.pendingKey,
          JSON.stringify({ date: this.date, hour: this.hour, answers: this.answers, ts: Date.now() }),
        );
      } catch {
        // Storage can be unavailable (private mode); the patient then picks the time again.
      }
    },
    clearPending() {
      try {
        sessionStorage.removeItem(this.pendingKey);
      } catch {
        // Nothing to clear.
      }
    },
    /** After a sign-in that reloaded the page, put the patient back on the time they chose. */
    restorePending(): boolean {
      let saved: any = null;
      try {
        saved = JSON.parse(sessionStorage.getItem(this.pendingKey) || "null");
      } catch {
        saved = null;
      }
      this.clearPending();
      if (!this.bookable || !saved || !(Date.now() - Number(saved.ts) < PENDING_TTL_MS)) return false;
      if (typeof saved.date !== "string" || !dxDaySlots(this.outputs, saved.date, this.now).includes(saved.hour)) {
        return false;
      }
      const month = saved.date.slice(0, 7);
      if (month < this.firstMonth || month > this.lastMonth) return false;

      if (saved.answers && typeof saved.answers === "object") {
        for (const f of this.fields) {
          if (saved.answers[f.name] !== undefined) this.answers[f.name] = saved.answers[f.name];
        }
      }
      this.month = month;
      this.restoreHour = saved.hour;
      this.date = saved.date;
      return true;
    },

    //―――――――――――――――――――――― Capacity ――――――――――――――――――――

    async loadCapacity() {
      const seq = ++this.capacitySeq;
      this.remaining = null;
      this.capacityError = false;
      this.capacityLoading = false;
      if (!this.hourlyCapacity || !this.date) return;
      this.capacityLoading = true;
      try {
        const remaining = await dxCapacity(this.shopName, this.product.id, this.date);
        if (seq !== this.capacitySeq) return;
        if (!remaining) throw new Error("capacity");
        this.remaining = remaining;
      } catch {
        if (seq === this.capacitySeq) this.capacityError = true;
      } finally {
        if (seq === this.capacitySeq) this.capacityLoading = false;
      }
    },
    configuredSeats(hour: number): number {
      return dxSeats(this.outputs, this.date as string, hour);
    },
    seatsLeft(hour: number): number | null {
      if (!this.hourlyCapacity) return null;
      if (this.remaining) return Number(this.remaining[dxCapacityKey(this.date as string, hour)] ?? 0);
      // No live data: fall back to the configured capacity (the server stays authoritative).
      return this.configuredSeats(hour);
    },
    isFull(hour: number): boolean {
      const left = this.seatsLeft(hour);
      return left != null && !(left >= 1);
    },
    /** Shown only when someone already booked into this time and the number is live. */
    leftLabel(hour: number): string {
      if (!this.multi || !this.remaining) return "";
      const left = this.seatsLeft(hour);
      return left != null && left >= 1 && left < this.configuredSeats(hour) ? t("dx.bk.left", "{n} left", { n: left }) : "";
    },
    slotAria(hour: number): string {
      // Starts with the visible text so voice control can target the button by what it shows.
      const own = this.twoClocks ? this.myLabel(hour) : "";
      const label = this.hourLabel(hour) + (own ? ", " + t("dx.bk.yourShort", "{time} your time", { time: own }) : "");
      if (this.isFull(hour)) return `${label}, ${t("dx.bk.full", "fully booked")}`;
      const left = this.leftLabel(hour);
      return left ? `${label}, ${left}` : label;
    },

    //―――――――――――――――――――――― Book ――――――――――――――――――――

    async book(plain: any = false) {
      plain = plain === true;
      if ((this.busy && !plain) || !this.date || this.hour == null || !this.product || this.missing) return;

      // Same gate as the stock buy button: without guest checkout the shopper signs in first.
      const me = this as any;
      if (!me.USER() && !ShopOptionsHelper.HasGuestCheckout(me.getShop())) {
        this.savePending();
        me.NeedLogin();
        return;
      }

      /* Selldone's cart protocol: whole clock parts; the minute only for a visit shorter than an hour */
      const at = dxSlotParts(this.hour as number);
      /* the patient's own zone and Selldone's reminder go with the time (never sent when the shop switched them off) */
      const mine: Record<string, any> = !plain && this.sendZone ? { customer_timezone: this.sendZone, ...(this.canRemind ? { email_reminder: !!this.remind } : {}) } : {};
      const preferences: Record<string, any> = { appointment: { date: this.date, hour: at.hour, ...(this.slotMinutes < 60 ? { minute: at.minute } : {}), ...mine } };
      /* Selldone refused the zone's name: the booking matters more than the second clock, so it goes without it */
      const zoneRefused = (message: any) => !!mine.customer_timezone && /time ?zone|valid zone/i.test(String(message || ""));
      /* deposit mode: the fee the patient was shown stays with the line (see dx-data, "Booking deposit") */
      if (this.depositNote) preferences[DX_DEPOSIT_KEY] = { ...this.depositNote };
      this.busy = true;

      // Same visit already in the basket: move it to the new time instead of adding a second line.
      if (this.basketItem) {
        let again = false;
        try {
          const { data } = await axios.put(
            window.XAPI.PUT_BASKET_ITEM_PREFERENCES(this.shopName, this.product.id),
            { basket_id: this.basket.id, basket_item_id: this.basketItem.id, variant_id: null, preferences },
          );
          if (data?.error) {
            if (zoneRefused(data.error_msg)) {
              again = true;
              return;
            }
            NotificationService.showErrorAlert(null, data.error_msg);
            return;
          }
          if (data?.item) Object.assign(this.basketItem, data.item);
          await this.saveAnswersSafely(this.basket, this.basketItem);
          this.clearPending();
          this.$router.push(this.basketRoute);
        } catch (error) {
          NotificationService.showLaravelError(error);
        } finally {
          this.busy = false;
          if (again) this.book(true);
          else this.loadCapacity();
        }
        return;
      }

      (this as any).AddToBasket(
        this.shopName,
        this.product,
        null,
        1,
        (message: any) => {
          if (zoneRefused(message)) return this.book(true);
          this.busy = false;
          this.loadCapacity();
        },
        async (basket: any) => {
          const item = basket?.items?.find((i: any) => i.product_id === this.product?.id) || this.basketItem;
          /* the add was refused and the basket came back without the visit: the other callback says why */
          if (!item) return;
          await this.saveAnswersSafely(basket, item);
          this.clearPending();
          this.busy = false;
          this.$router.push(this.basketRoute);
        },
        preferences,
        this.vendorProduct, // 🟣 Marketplace 🟣
      );
    },
  },
};
</script>
