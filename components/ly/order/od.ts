/*
 * What the order page (order-b.html, pages-buy.js order) reads
 * from Selldone's basket: its tone (paid or paying on delivery, waiting,
 * cancelled), the mockup's four steps over Selldone's delivery states
 * (Placed · Baking · On the way · Delivered), the words of the title band
 * and when it was placed. Shared by the page's band and its body.
 */
import { t } from "../../kalio/i18n/kalio-i18n";
import { money } from "../../region-switcher/region";
import { wayWindowLine } from "../buy/ly-cart";
import { dxAllReleased, dxOrderAgreed, dxOrderAwaitsFee, dxReservation, dxVisitStage } from "../dx/dx-data";

export type OrderTone = "ok" | "wait" | "off";

/** ok: paid or paying on delivery · wait: not paid yet · off: cancelled */
export function orderTone(basket: any): OrderTone {
  const status = basket?.status;
  if (status === "Canceled") return "off";
  if (status === "Payed" || status === "COD") return "ok";
  return "wait";
}

/* `type` is the order's way (delivery_info.type): a truck or a car order shows the truck on its "On the way" step */
export function orderSteps(pickup = false, type = "") {
  return [
    { key: "placed", label: t("ly.od.stPlaced", "Placed"), icon: "check", codes: ["CheckQueue", "OrderConfirm"] },
    { key: "baking", label: t("ly.od.stBaking", "Baking"), icon: "gift", codes: ["PreparingOrder"] },
    pickup
      ? { key: "ready", label: t("ly.od.stReady", "Ready to collect"), icon: "store", codes: ["SentOrder"] }
      : { key: "way", label: t("ly.od.stWay", "On the way"), icon: type === "Truck" || type === "Car" ? "truck" : "bike", codes: ["SentOrder"] },
    pickup
      ? { key: "done", label: t("ly.od.stCollected", "Collected"), icon: "home", codes: ["ToCustomer"] }
      : { key: "done", label: t("ly.od.stDone", "Delivered"), icon: "home", codes: ["ToCustomer"] },
  ];
}

export function orderStep(basket: any): number {
  const at = orderSteps().findIndex((s) => s.codes.includes(basket?.delivery_state));
  return at < 0 ? 0 : at;
}

/** The band's lead: "Thank you — it's in the oven." and the date. */
export function orderLead(basket: any): string {
  const tone = orderTone(basket);
  let first: string;
  /* Doctorio: a booking the clinic rejected, or whose every time was released, is cancelled whatever was paid */
  /* Doctorio 1.4.0: the doctor's own steps on the patient's order (dx-data, dxVisitStage) */
  const stage = basket?.type === "SERVICE" ? dxVisitStage(basket) : null;
  if (tone === "off" || (basket?.type === "SERVICE" && (basket?.reject || dxAllReleased(basket) || stage?.ended === "rejected" || stage?.ended === "canceled"))) first = t("ly.od.leadOff", "This order was cancelled.");
  else if (stage?.ended === "noShow") first = t("dx.od.leadNoShow", "This visit did not take place.");
  else if (stage?.fromDoctor && stage.step >= 1)
    /* the doctor confirmed, started or completed the visit (whatever the order's payment state: a visit paid at
       the clinic stays "Reserved") */
    first = stage.step >= 3 ? t("ly.od.leadDone", "Thank you — enjoy.") : stage.step === 2 ? t("dx.od.leadProgress", "Your visit is in progress.") : t("ly.od.leadBaking", "Thank you — it’s in the oven.");
  else if (tone === "wait") /* Doctorio: booked without a payment (the fee is paid to the clinic): the visit is booked, not waiting */
    first =
      dxOrderAwaitsFee(basket) || (basket?.type === "SERVICE" && dxOrderAgreed(basket))
        ? (basket?.items || []).some((it: any) => dxReservation(it)?.key === "pending")
          ? t("dx.od.leadReview", "Thank you — the clinic is reviewing your request.")
          : t("dx.pc.lead", "Thank you — your visit is booked. You pay the clinic at your visit.")
        : t("ly.od.leadWait", "Waiting for payment.");
  else if (basket?.type === "SERVICE")
    /* Doctorio: a booked visit over Selldone's four service stages (review, confirmed, in progress, completed),
       never a parcel; while a time waits for the clinic's own confirmation the visit is not called booked */
    first = ["SentOrder", "ToCustomer"].includes(basket?.delivery_state)
      ? t("ly.od.leadDone", "Thank you — enjoy.")
      : basket?.delivery_state === "PreparingOrder"
        ? t("dx.od.leadProgress", "Your visit is in progress.")
        : basket?.delivery_state === "OrderConfirm"
          ? t("ly.od.leadBaking", "Thank you — it’s in the oven.")
          : (basket?.items || []).some((it: any) => dxReservation(it)?.key === "pending")
            ? t("dx.od.leadReview", "Thank you — the clinic is reviewing your request.")
            : t("ly.od.leadPlaced", "Thank you — we have it.");
  else
    first = [
      t("ly.od.leadPlaced", "Thank you — we have it."),
      t("ly.od.leadBaking", "Thank you — it’s in the oven."),
      basket?.delivery_info?.type === "Pickup" ? t("ly.od.leadReady", "Thank you — it’s ready at the counter.") : t("ly.od.leadWay", "Thank you — it’s on the way."),
      t("ly.od.leadDone", "Thank you — enjoy."),
    ][orderStep(basket)];
  const at = placedAt(basket);
  return at ? `${first} ${t("ly.od.placed", "Placed {date}.", { date: at })}` : first;
}

export function placedAt(basket: any): string {
  const at = basket?.reserved_at || basket?.created_at;
  if (!at) return "";
  return new Date(at).toLocaleDateString(document.documentElement.lang || "en", { day: "numeric", month: "long", year: "numeric" });
}

/** "Bakio courier · Morning · $14.89 on delivery", from what is known
    (an order in the account's list, and its full record when read). */
export function orderLine(shop: any, order: any, full: any): string {
  const parts: string[] = [];
  const way = wayWindowLine(shop, full?.delivery_info || order?.delivery_info);
  if (way) parts.push(way);
  const amount = money(Number(order?.price) || 0, order?.currency);
  /* Doctorio: a booking the clinic could not take has nothing left to pay; a request whose fee the clinic has not
     set yet has no amount */
  if (order?.reject) parts.push(t("ly.acc.cancelled", "Cancelled"));
  else if (order?.status === "Reserved" && (full?.type || order?.type || "SERVICE") === "SERVICE" && (dxOrderAwaitsFee(full || order) || !(Number(order?.price) > 0)))
    parts.push(t("dx.pc.listPay", "you pay the clinic"));
  else if (order?.status === "Reserved" && full && dxOrderAgreed(full)) parts.push(t("dx.pc.listPayDue", "{amount} · you pay the clinic", { amount }));
  else if (order?.status === "COD") parts.push(t("ly.acc.onDelivery", "{amount} on delivery", { amount }));
  else if (order?.status === "Payed") {
    /* Doctorio: a request becomes Payed with its first paid bill; while the bills have collected less than the fee
       the row says how much (the full record carries the bills) */
    const bills = Array.isArray(full?.bills) && dxOrderAgreed(full) ? full.bills : null;
    const paid = bills ? bills.filter((b: any) => b.status === "PAYED" && (!b.currency || b.currency === order.currency)).reduce((n: number, b: any) => n + (Number(b.price) || 0), 0) : 0;
    if (bills && paid < (Number(order?.price) || 0)) parts.push(t("dx.req.listPart", "{paid} of {amount} paid", { paid: money(paid, order?.currency), amount }));
    else parts.push(t("ly.acc.paid", "{amount} paid", { amount }));
  }
  else if (order?.status === "Reserved") parts.push(t("ly.acc.toPay", "{amount} to pay", { amount }));
  else if (order?.status === "Canceled") parts.push(t("ly.acc.cancelled", "Cancelled"));
  else parts.push(amount);
  return parts.join(" · ");
}

/** "12 November 2026", in the page's language. */
export function longDate(at: string): string {
  if (!at) return "";
  return new Date(at).toLocaleDateString(document.documentElement.lang || "en", { day: "numeric", month: "long", year: "numeric" });
}
