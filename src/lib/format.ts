import type { DataSource } from '../types'
import { intl, intlLocale, isPt, plural, tr } from './i18n'

// Made for the page's language the first time they're needed (lib/i18n.ts)
const number = () => intl('number', () => new Intl.NumberFormat(intlLocale()))
const oneDecimal = () => intl('oneDecimal', () => new Intl.NumberFormat(intlLocale(), { maximumFractionDigits: 1 }))
const percent = () => intl('percent', () => new Intl.NumberFormat(intlLocale(), { style: 'percent', maximumFractionDigits: 0 }))
const date = () => intl('date', () => new Intl.DateTimeFormat(intlLocale(), { year: 'numeric', month: 'short', day: 'numeric' }))
const monthShort = () => intl('monthShort', () => new Intl.DateTimeFormat(intlLocale(), { month: 'short' }))

export function formatNumber(n: number): string {
  return number().format(Math.round(n))
}

/** "1 play", "312 plays" */
export function formatPlays(n: number): string {
  return plural(n, 'play', 'plays', 'reprodução', 'reproduções')
}

/** A span of listening in days, for when "0 days" or "1 days" would read wrong: "less than a day", "1 day", "12 days" */
export function formatDays(ms: number): string {
  const days = ms / 86_400_000
  // Rounded the same way formatNumber does, so "less than a day" covers exactly what would have printed as 0
  const rounded = Math.round(days)
  if (rounded < 1) return tr('less than a day', 'menos de um dia')
  if (rounded === 1) return tr('1 day', '1 dia')
  return `${formatNumber(days)} ${tr('days', 'dias')}`
}

export function formatHours(ms: number): string {
  return `${formatNumber(ms / 3_600_000)} ${tr('hrs', 'h')}`
}

/** Picks a readable unit: "45 min", "4.5 hrs", "1,234 hrs" */
export function formatDuration(ms: number): string {
  const hours = ms / 3_600_000
  if (hours < 1) return `${formatNumber(ms / 60_000)} min`
  if (hours < 10) return `${oneDecimal().format(hours)} ${tr('hrs', 'h')}`
  return formatHours(ms)
}

export function formatPercent(fraction: number): string {
  return percent().format(fraction)
}

export function formatDate(d: number | Date): string {
  return date().format(d)
}

export function formatMonthShort(month: number): string {
  return monthShort().format(new Date(2000, month, 1))
}

/** What the history is called where a poster credits its data */
export function historyName(sources: DataSource[]): string {
  // A scrobble doesn't say how long it played, and the poster's hours shouldn't look like they were recorded
  if (sources.length === 1 && sources[0] === 'lastfm') return tr('Last.fm scrobbles, hours estimated', 'Scrobbles do Last.fm, horas estimadas')
  if (sources.length === 1 && sources[0] === 'apple') return tr('Apple Music listening history', 'Histórico do Apple Music')
  if (sources.length === 1 && sources[0] === 'youtube') return tr('YouTube Music history, hours estimated', 'Histórico do YouTube Music, horas estimadas')
  if (sources.length < 2) return tr('Spotify Extended Streaming History', 'Histórico estendido do Spotify')
  const names = sources.map(sourceName)
  const list = `${names.slice(0, -1).join(', ')} ${tr('and', 'e')} ${names[names.length - 1]}`
  return tr(`${list} listening history`, `Histórico de ${list}`)
}

/** A service's name as people know it */
export function sourceName(source: DataSource): string {
  return { spotify: 'Spotify', apple: 'Apple Music', youtube: 'YouTube Music', lastfm: 'Last.fm' }[source]
}

/** A device family as it reads on the page. The stored values (data/parse.ts, data/apple.ts) stay English, since plays are grouped by them. */
export function platformName(platform: string): string {
  const pt: Record<string, string> = { Unknown: 'Desconhecido', Other: 'Outro', 'Speakers & cast': 'Caixas de som e transmissão' }
  return isPt() ? (pt[platform] ?? platform) : platform
}

/** Services that only say what started and when, so their hours are worked out rather than recorded */
export function isEstimated(source: DataSource): boolean {
  return source === 'youtube' || source === 'lastfm'
}

/**
 * What one listen is called on a poster. Only a history that's all Last.fm counts in scrobbles: once
 * another export is in the mix most of its listens were never scrobbled, so they're plain plays
 */
export function playWord(sources: DataSource[]): 'play' | 'scrobble' {
  return sources.length === 1 && sources[0] === 'lastfm' ? 'scrobble' : 'play'
}

/** Portuguese agrees with the hour: "à 1h" and "à 0h" but "às 21h", "da 1h" but "das 21h" */
export function ptHourArticle(hour: number): { at: string; of: string } {
  const one = hour % 24 <= 1
  return { at: one ? 'à' : 'às', of: one ? 'da' : 'das' }
}

/** Hour of day as "12 AM", "9 PM", or "0h", "21h" in Portuguese */
export function formatHour(hour: number): string {
  if (isPt()) return `${hour}h`
  const h = hour % 12 === 0 ? 12 : hour % 12
  return `${h} ${hour < 12 ? 'AM' : 'PM'}`
}

const time = () => intl('time', () => new Intl.DateTimeFormat(intlLocale(), { hour: 'numeric', minute: '2-digit' }))
const longDate = () => intl('longDate', () => new Intl.DateTimeFormat(intlLocale(), { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }))
const monthYearShort = () => intl('monthYearShort', () => new Intl.DateTimeFormat(intlLocale(), { year: 'numeric', month: 'short' }))
const shortDate = () =>
  intl('shortDate', () => new Intl.DateTimeFormat(intlLocale(), { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }))

/** "9:41 PM" */
export function formatTime(d: number | Date): string {
  return time().format(d)
}

/** "Tuesday, March 4, 2024" */
export function formatLongDate(d: number | Date): string {
  return longDate().format(d)
}

/** "Tue, Mar 4, 2024": the long date for a phone's narrow card */
export function formatShortDate(d: number | Date): string {
  return shortDate().format(d)
}

/** "Mar 2024" */
export function formatMonthYearShort(d: number | Date): string {
  return monthYearShort().format(d)
}

const monthYear = () => intl('monthYear', () => new Intl.DateTimeFormat(intlLocale(), { year: 'numeric', month: 'long' }))

/** "March 2024" */
export function formatMonthYear(d: number | Date): string {
  return monthYear().format(d)
}

/** "Jan – Jul 2024", or "Nov 2023 – Feb 2024" across a new year */
export function formatMonthRange(from: number | Date, to: number | Date): string {
  return monthYearShort().formatRange(from, to)
}
