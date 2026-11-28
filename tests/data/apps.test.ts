import { describe, expect, it } from 'vitest'
import { appsByPeriod, filterByMonth, filterPlays, monthsWithPlays, playsForApp, sameFilter, services } from '../../src/data/stats'
import { at, play, sorted } from '../helpers'

const spotifyA = play(at(2024, 1, 10), { artist: 'A', source: 'spotify' })
const spotifyB = play(at(2024, 3, 5), { artist: 'B', source: 'spotify' })
const youtubeA = play(at(2024, 3, 6), { artist: 'A', source: 'youtube', msPlayed: 120_000 })
const youtubeCovered = play(at(2024, 1, 10, 18), { artist: 'B', source: 'youtube' })
const lastfm = play(at(2025, 7, 1), { artist: 'C', source: 'lastfm' })
const PLAYS = sorted([spotifyA, spotifyB, youtubeA, lastfm])
const OVERLAP = [youtubeCovered]

describe('playsForApp', () => {
  it('keeps everything for All apps, without the plays a richer export replaced', () => {
    expect(playsForApp(PLAYS, OVERLAP, null)).toBe(PLAYS)
  })

  it('shows one app with everything it recorded, in order', () => {
    expect(playsForApp(PLAYS, OVERLAP, 'youtube')).toEqual([youtubeCovered, youtubeA])
    expect(playsForApp(PLAYS, OVERLAP, 'spotify')).toEqual([spotifyA, spotifyB])
    expect(playsForApp(PLAYS, OVERLAP, 'apple')).toEqual([])
  })
})

describe('filterPlays with one artist', () => {
  it('keeps only that artist, even one that is hidden, and still follows the years', () => {
    const filter = { musicOnly: true, hidden: new Set(['A']), only: 'A' }
    expect(filterPlays(PLAYS, filter)).toEqual([spotifyA, youtubeA])
    expect(filterPlays(PLAYS, { ...filter, years: [2025, 2025] as const })).toEqual([])
  })

  it('tells filters with a different app or artist apart', () => {
    const base = { musicOnly: true, hidden: new Set<string>() }
    expect(sameFilter(base, { ...base, app: null, only: null })).toBe(true)
    expect(sameFilter(base, { ...base, app: 'youtube' })).toBe(false)
    expect(sameFilter(base, { ...base, only: 'A' })).toBe(false)
  })
})

describe('months', () => {
  it('lists the months with plays and narrows to one', () => {
    const in2024 = PLAYS.filter((p) => p !== lastfm)
    expect(monthsWithPlays(in2024)).toEqual([0, 2])
    expect(filterByMonth(in2024, 2)).toEqual([spotifyB, youtubeA])
    expect(filterByMonth(in2024, null)).toBe(in2024)
  })
})

describe('services and appsByPeriod', () => {
  it('totals each app, most first', () => {
    expect(services(PLAYS).map((s) => [s.source, s.ms, s.plays])).toEqual([
      ['spotify', 360_000, 2],
      ['lastfm', 180_000, 1],
      ['youtube', 120_000, 1],
    ])
  })

  it('splits each year and each month by app', () => {
    const years = appsByPeriod(PLAYS, 'year')
    expect(years.map((r) => r.key)).toEqual([2024, 2025])
    expect(years[0]).toMatchObject({ ms: { spotify: 360_000, youtube: 120_000 }, totalMs: 480_000, totalPlays: 3 })
    const months = appsByPeriod(PLAYS, 'month')
    expect(months.map((r) => r.key)).toEqual([2024 * 12, 2024 * 12 + 2, 2025 * 12 + 6])
    expect(months[1].plays).toEqual({ spotify: 1, youtube: 1 })
  })
})
