/*
 * Doctorio – the specialist panel's one line of feedback after a step ("Booking confirmed", "Visit marked as
 * done", "Marked: the patient did not come · Undo"). A doctor sees at once that the click was taken; a step that
 * Selldone can take back (a decline, a no-show) carries its Undo here for a few seconds.
 */
import { reactive } from "vue";

export const panelToast = reactive({ text: "", undo: null as null | (() => void | Promise<void>), busy: false });

/* the page frame puts its "read the bookings again" here, so an Undo can refresh the lists it left */
export const panelBus: { refresh: null | (() => void | Promise<void>) } = { refresh: null };

let timer = 0;

export function say(text: string, undo: null | (() => void | Promise<void>) = null) {
  panelToast.text = text;
  panelToast.undo = undo;
  panelToast.busy = false;
  window.clearTimeout(timer);
  timer = window.setTimeout(hush, undo ? 10000 : 5000);
}

export function hush() {
  window.clearTimeout(timer);
  panelToast.text = "";
  panelToast.undo = null;
  panelToast.busy = false;
}

export async function undoNow() {
  const undo = panelToast.undo;
  if (!undo || panelToast.busy) return;
  panelToast.busy = true;
  try {
    await undo();
  } finally {
    hush();
    if (panelBus.refresh) await panelBus.refresh();
  }
}
