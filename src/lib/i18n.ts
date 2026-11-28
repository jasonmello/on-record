import { createContext, useContext } from 'react'

/*
 * The page in English or Brazilian Portuguese. Text sits next to where it's used, as a pair:
 * tr('Every day', 'Todo dia'). The language lives in one module variable rather than being passed
 * down, because the words are also chosen deep in data/ and viz/ (the takes, the posters, the
 * loader's warnings), and App remounts the page when it changes, so everything is worked out again
 * in the new language.
 *
 * Like every other setting, the choice isn't stored: it starts from the browser's language on each
 * visit. The build prerenders in English, and the client switches as it loads.
 */

export type Locale = 'en' | 'pt'

let current: Locale = 'en'

export function getLocale(): Locale {
  return current
}

/** Changes the language for everything worked out from now on. App remounts the page after calling it. */
export function setLocale(locale: Locale) {
  current = locale
  formatters.clear()
}

/** The text in the page's language */
export function tr(en: string, pt: string): string {
  return current === 'pt' ? pt : en
}

export const isPt = () => current === 'pt'

/**
 * A count with its word, in the page's language: plural(3, 'play', 'plays', 'reprodução', 'reproduções').
 * The number is formatted the way formatNumber does.
 */
export function plural(n: number, enOne: string, enMany: string, ptOne: string, ptMany: string): string {
  const one = Math.round(n) === 1
  const word = current === 'pt' ? (one ? ptOne : ptMany) : one ? enOne : enMany
  return `${intl('number', () => new Intl.NumberFormat(intlLocale())).format(Math.round(n))} ${word}`
}

/**
 * The locale Intl formatters take. Portuguese is pt-BR. English keeps the browser's own English (en-GB writes
 * dates day first), and a browser set to another language gets plain English, so an English page never shows
 * "14 de jan." beside English words.
 */
export function intlLocale(): string | undefined {
  if (current === 'pt') return 'pt-BR'
  const browser = typeof navigator === 'undefined' ? undefined : navigator.language
  return browser?.toLowerCase().startsWith('en') ? undefined : 'en'
}

const formatters = new Map<string, unknown>()

/** An Intl formatter for the page's language, made once per language and kept */
export function intl<F>(key: string, make: () => F): F {
  let f = formatters.get(key) as F | undefined
  if (f === undefined) {
    f = make()
    formatters.set(key, f)
  }
  return f
}

/** Portuguese when the browser's first language is, otherwise English. The build, with no browser, gets English. */
export function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  const first = navigator.languages?.[0] ?? navigator.language ?? ''
  return first.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

export interface LocaleState {
  locale: Locale
  onLocale: (locale: Locale) => void
}

export const LocaleContext = createContext<LocaleState>({ locale: 'en', onLocale: () => {} })

export const useLocale = () => useContext(LocaleContext)
