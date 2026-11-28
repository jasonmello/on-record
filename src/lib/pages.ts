import type { Locale } from './i18n'

/** The step-by-step tutorial for getting every app's data, by language, from the site's root (components/GetYourData.tsx) */
export const TUTORIAL: Record<Locale, string> = { en: 'guides/get-your-data/', pt: 'pt/como-baixar-seus-dados/' }

/**
 * Where this copy of the site lives. Posters and the race video print it so a reshared image says where it
 * came from; the HTML pages, sitemap and robots.txt spell out the same address.
 */
export const SITE_HOST = 'my-listening-record.pages.dev'

/** This version's code, where bug reports go */
export const REPO = 'https://github.com/jasonmello/on-record'
