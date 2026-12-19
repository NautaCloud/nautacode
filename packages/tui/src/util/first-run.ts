import { translate, type Lang } from "./i18n"

/** The guide a person sees on the home screen before any model is chosen (NC-030). Skippable: it is only text. */
export const KEYS = ["firstrun.title", "firstrun.connect", "firstrun.models", "firstrun.privacy", "firstrun.offline"] as const

export const lines = (lang: Lang) => KEYS.map((key) => translate(lang, key))

/**
 * Whether to show it: the model catalog has loaded and no model is selected yet, so it never flashes during start-up
 * and goes away on its own once a model is chosen. It makes no network request and needs none.
 */
export const visible = (input: { readonly catalogReady: boolean; readonly selected: boolean }) =>
  input.catalogReady && !input.selected
