/*
 * Doctorio – the specialist panel's "you have not saved this" keeper.
 *
 * A doctor changes the week (or the profile) and moves on: to another section, another profile, the site, or
 * closes the tab. Until Save is pressed Selldone has none of it, and patients keep seeing the old hours. The form
 * that holds such work says so here; the page frame reads it and, before it lets the doctor leave, asks once:
 * save and go on, leave without saving, or keep editing.
 *
 * One form at a time (a section shows one), so this is one record, not a list.
 */
import { reactive } from "vue";

export type UnsavedWhat = "hours" | "profile";

export const panelUnsaved = reactive({
  on: false,
  what: "" as UnsavedWhat | "",
  /* saves the form; true when Selldone took it, otherwise the sentence to show the doctor */
  save: null as null | (() => Promise<true | string>),
});

export function holdUnsaved(what: UnsavedWhat, save: () => Promise<true | string>) {
  panelUnsaved.on = true;
  panelUnsaved.what = what;
  panelUnsaved.save = save;
}

/* the form is saved, emptied or gone; only the form that holds the record lets it go */
export function freeUnsaved(what: UnsavedWhat) {
  if (panelUnsaved.what && panelUnsaved.what !== what) return;
  panelUnsaved.on = false;
  panelUnsaved.what = "";
  panelUnsaved.save = null;
}
