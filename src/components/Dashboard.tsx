import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  artistGraph,
  artistSeries,
  binArtistTotals,
  dailyTotals,
  dayparts,
  findEras,
  firstListens,
  hourProfile,
  makeBins,
  raceFrames,
  records,
  sessions,
  songStats,
  takes,
} from '../data/insights'
import {
  canHide,
  canShowYears,
  filterByMonth,
  filterByYear,
  filterByYears,
  filterPlays,
  funStats,
  getYears,
  monthsWithPlays,
  platforms,
  playsForApp,
  playsPerYear,
  sameFilter,
  scrobblesLeftOut,
  withRepeats,
  summarize,
  topItems,
  UNMATCHED_ARTIST,
  replayCurve,
  services,
  wearOut,
  weekHourGrid,
  type YearRange,
} from '../data/stats'
import { formatHour, formatMonthYear, formatNumber, historyName, isEstimated, playWord, sourceName } from '../lib/format'
import { useMediaQuery } from '../lib/hooks'
import { isPt, plural, tr } from '../lib/i18n'
import { isLaunchKey, LAUNCH_KEY } from '../lib/keys'
import { COARSE } from '../lib/pointer'
import { assignColors, OTHER, TOP_ARTISTS } from '../lib/palette'
import { InCards, OnStage, resolveStop } from '../lib/stage'
import { closeTopmost, useCloseOnBack } from '../lib/back'
import { useSwipe } from '../lib/swipe'
import type { DataSource, LoadResult } from '../types'
import { layoutConstellation } from '../viz/constellation'
import { posterMoments, type PosterData, type PosterDesign } from '../viz/poster'
import { buildRecord, GROOVE, PODCAST } from '../viz/record'
import { Calendar } from './Calendar'
import { AppTable } from './AppTable'
import { CardNav } from './CardNav'
import { Clock, ClockTable } from './Clock'
import { Constellation, ConstellationTable } from './Constellation'
import { FilterBar } from './FilterBar'
import { Hero } from './Hero'
import { LanguageSwitch } from './LanguageSwitch'
import { Launcher, type LauncherMode } from './Launcher'
import { LinerNotes } from './LinerNotes'
import { LoveHate, LoveHateTable } from './LoveHate'
import { LeftOutScrobblesPanel, MissingHistoryPanel } from './Panels'
import { PosterStudio } from './PosterStudio'
import { Pulse } from './Pulse'
import { Race } from './Race'
import { River, RiverTable } from './River'
import { TopCharts } from './TopCharts'
import { Tour, UpNext } from './Tour'
import { TrackMenu, type Track } from './TrackMenu'
import { Chapter, Segmented, Side } from './ui'
import { Vinyl } from './Vinyl'

/** The record's tracks. A function, so the titles come out in the page's language; the ids never change. */
function tracks(): Track[] {
  return [
    { id: 'record', num: 'A1', title: tr('The Record', 'O Disco') },
    { id: 'eras', num: 'A2', title: tr('Eras', 'Eras') },
    { id: 'race', num: 'A3', title: tr('The Race', 'A Corrida') },
    { id: 'clock', num: 'B1', title: tr('Around the Clock', '24 Horas') },
    { id: 'days', num: 'B2', title: tr('Every Day', 'Todo Dia') },
    { id: 'lovehate', num: 'B3', title: tr('Love / Hate', 'Amor / Ódio') },
    { id: 'constellation', num: 'C1', title: tr('Constellation', 'Constelação') },
    { id: 'pulse', num: 'C2', title: tr('Pulse', 'Pulso') },
    { id: 'charts', num: 'C3', title: tr('The Charts', 'As Paradas') },
    { id: 'notes', num: 'D1', title: tr('Liner Notes', 'Encarte') },
    { id: 'poster', num: 'D2', title: tr('The Poster', 'O Pôster') },
  ]
}

/** Every track id in order, for finding the next stop the tour still has */
const ORDER = tracks().map((t) => t.id)

function sides(): Record<string, string> {
  return { A: tr('Time', 'Tempo'), B: tr('Rhythm', 'Ritmo'), C: tr('Taste', 'Gosto'), D: tr('Take it home', 'Leve para casa') }
}

/**
 * A phone held upright gets the record as a deck of cards: one track fills the screen, nothing scrolls,
 * and you deal the next one with a swipe or the bar at the bottom. Turned sideways it's the page again.
 */
const CARDS = '(pointer: coarse) and (max-width: 699px) and (orientation: portrait)'

/** What a swipe can't start on: things you drag, and fields you type or slide in */
const OWN_GESTURES = '[data-drag], input, select, textarea, .day-panel, .table-wrap'

interface Props {
  result: LoadResult
  isSample: boolean
  onReset: () => void
}

export function Dashboard({ result, isSample, onReset }: Props) {
  // The page is remounted when the language changes, so working these out once is enough
  const TRACKS = useMemo(tracks, [])
  const SIDES = useMemo(sides, [])
  const name = (id: string) => TRACKS.find((t) => t.id === id)?.title ?? id
  // Music only and hidden artists come off before anything else, so every chart, color and poster leaves them out.
  // Neither is stored: they reset with the page, like everything else here.
  const [musicOnly, setMusicOnly] = useState(true)
  // Apple Music plays with no artist in the export would rank as one big unknown artist on the
  // charts and the poster, so they start hidden, as long as some other artist is left (see canHide).
  // They have their own name, so Spotify's tracks without an artist stay put.
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() =>
    result.unmatchedArtists > 0 && result.plays.some((p) => p.kind === 'track' && p.artist !== UNMATCHED_ARTIST) ? new Set([UNMATCHED_ARTIST]) : new Set(),
  )
  // Years to leave out, for a history with a long gap in it (one service, then years on another). Null keeps them all.
  const [yearRange, setYearRange] = useState<YearRange | null>(null)
  // Last.fm's repeated scrobbles start left out. Not stored either.
  const [allScrobbles, setAllScrobbles] = useState(false)
  const everyScrobble = useMemo(() => withRepeats(result.plays, result.repeatScrobbles), [result.plays, result.repeatScrobbles])
  // One app on its own, or every app together (null). Like the rest, not stored.
  const [app, setApp] = useState<DataSource | null>(null)
  // Only one artist's songs, picked from The Charts. Null keeps everyone.
  const [only, setOnly] = useState<string | null>(null)
  const chosenPlays = useMemo(
    () => playsForApp(allScrobbles ? everyScrobble : result.plays, result.overlapPlays, app),
    [allScrobbles, everyScrobble, result.plays, result.overlapPlays, app],
  )
  const yearCounts = useMemo(() => playsPerYear(chosenPlays), [chosenPlays])
  const yearBounds = useMemo(() => {
    const ys = [...yearCounts.keys()]
    return [Math.min(...ys), Math.max(...ys)] as const
  }, [yearCounts])
  // Everything the settings and the hide list talk about is what's inside the range
  const inRange = useMemo(() => filterByYears(chosenPlays, yearRange), [chosenPlays, yearRange])
  const otherPlays = useMemo(() => inRange.filter((p) => p.kind !== 'track').length, [inRange])
  // Older Apple Music rows don't say whether shuffle was on
  const noShuffle = useMemo(() => inRange.filter((p) => p.shuffle === null).length, [inRange])
  const hasAnyMusic = otherPlays < inRange.length
  const [launcher, setLauncher] = useState<LauncherMode | null>(null)
  const [missingOpen, setMissingOpen] = useState(result.failures.length > 0)
  const leftOut = useMemo(() => scrobblesLeftOut(result), [result])
  const [leftOutSeen, setLeftOutSeen] = useState(false)
  // Waits for the missing files panel, since files that didn't load matter more and only one dialog can be up
  const leftOutOpen = leftOut !== null && !leftOutSeen && !missingOpen
  // A history with no music at all keeps its podcasts, or there would be nothing to show
  const chosen = useMemo(
    () => ({ musicOnly: musicOnly && hasAnyMusic, hidden, years: yearRange, allScrobbles, app, only }),
    [musicOnly, hasAnyMusic, hidden, yearRange, allScrobbles, app, only],
  )
  /*
   * The charts follow `applied`, which catches up with `chosen` once the launcher is
   * closed and an "Updating" note has painted. Re-running every chart over a long history holds the
   * page for a moment, so it happens once when you're done choosing, not once per artist, and never
   * without saying so. `version` counts the changes that have reached the charts, for `viewKey`.
   */
  const [applied, setApplied] = useState({ filter: chosen, version: 0 })
  const choosing = launcher !== null
  const updating = !choosing && !sameFilter(applied.filter, chosen)
  useEffect(() => {
    if (!updating) return
    let timer = 0
    // requestAnimationFrame runs just before the paint, so the timeout after it lands just after
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => setApplied((a) => ({ filter: chosen, version: a.version + 1 })))
    })
    return () => {
      cancelAnimationFrame(frame)
      window.clearTimeout(timer)
    }
  }, [updating, chosen])
  const all = useMemo(
    () => filterPlays(playsForApp(applied.filter.allScrobbles ? everyScrobble : result.plays, result.overlapPlays, applied.filter.app ?? null), applied.filter),
    [everyScrobble, result.plays, result.overlapPlays, applied.filter],
  )
  const years = useMemo(() => getYears(all), [all])
  const [pickedYear, setYear] = useState<number | null>(null)
  // Hiding an artist can empty a year; the page then falls back to all time
  const year = pickedYear !== null && years.includes(pickedYear) ? pickedYear : null
  const inYear = useMemo(() => filterByYear(all, year), [all, year])
  // A month narrows a picked year. Like the year, it falls back when a filter leaves it empty.
  const [pickedMonth, setMonth] = useState<number | null>(null)
  const months = useMemo(() => (year === null ? [] : monthsWithPlays(inYear)), [year, inYear])
  const month = year !== null && pickedMonth !== null && months.includes(pickedMonth) ? pickedMonth : null
  // Charts that lay out a whole year (the record's rings, the weeks) take the data's own span for one month
  const chartYear = month === null ? year : null
  const periodLabel = year === null ? null : month === null ? String(year) : formatMonthYear(new Date(year, month, 1))
  const [posterDesign, setPosterDesign] = useState<PosterDesign>('deep')
  const [current, setCurrent] = useState<string | null>(null)
  // Where The Long Play is: the id of the stop on stage, or null when it's put away. An id, not an index,
  // so hiding artists or switching years mid-tour (which can shorten the record) doesn't strand it.
  const [tourAt, setTourAt] = useState<string | null>(null)
  const cards = useMediaQuery(CARDS)
  // The phone's deck can't be toured: it already is one card at a time
  const touring = !cards && tourAt !== null
  // The card on screen, by id for the same reason as the tour's stop
  const [cardAt, setCardAt] = useState(ORDER[0])
  // Which way the last card was dealt, so the new one comes in from that side
  const [dealt, setDealt] = useState<'next' | 'prev'>('next')
  // Turning the phone upright again deals the card for the section you'd scrolled to on the page
  const [wasCards, setWasCards] = useState(cards)
  if (cards !== wasCards) {
    setWasCards(cards)
    if (cards && current !== null) setCardAt(current)
  }
  // Once a finger has scrubbed the record, its how-to stays hidden until new data comes in
  const [scrubLearned, setScrubLearned] = useState(false)
  const topbarRef = useRef<HTMLDivElement>(null)

  // Everything below is computed from `plays`, so the year filter scopes the whole page
  const plays = useMemo(() => filterByMonth(inYear, month), [inYear, month])
  const summary = useMemo(() => summarize(plays), [plays])

  // Colors follow the artist: all-time top 10 keep their color when you pick a year
  const allTop = useMemo(() => topItems(all, 'artist', 'time', TOP_ARTISTS).map((r) => r.label), [all])
  const topArtists = useMemo(() => topItems(plays, 'artist', 'time', 16), [plays])
  const legend = useMemo(() => topArtists.slice(0, TOP_ARTISTS).map((r) => r.label), [topArtists])
  const colors = useMemo(() => assignColors(legend, allTop), [legend, allTop])

  const bins = useMemo(() => makeBins(plays, chartYear), [plays, chartYear])
  const totals = useMemo(() => binArtistTotals(plays, bins), [plays, bins])
  const eras = useMemo(() => findEras(totals, bins.size), [totals, bins])
  const race = useMemo(() => raceFrames(totals, 10), [totals])

  const hours = useMemo(() => hourProfile(plays), [plays])
  const parts = useMemo(() => dayparts(plays), [plays])
  const grid = useMemo(() => weekHourGrid(plays), [plays])
  const days = useMemo(() => dailyTotals(plays), [plays])
  const songs = useMemo(() => songStats(plays, 250), [plays])
  const graph = useMemo(() => artistGraph(plays, 36, 3), [plays])

  const firstHeard = useMemo(() => firstListens(all), [all])
  // Every music artist, most-listened first, ranked once. The launcher's lists split it by what's hidden,
  // which stays quick with thousands of artists.
  const musicArtists = useMemo(() => topItems(inRange, 'artist', 'time', Infinity), [inRange])
  const hiddenPlays = useMemo(
    () => (applied.filter.hidden.size === 0 ? 0 : inRange.filter((p) => p.kind === 'track' && applied.filter.hidden.has(p.artist)).length),
    [inRange, applied.filter.hidden],
  )
  const pulseArtists = useMemo(
    () =>
      topArtists
        .map((r) => r.label)
        .sort((a, b) => (firstHeard.get(a) ?? 0) - (firstHeard.get(b) ?? 0)),
    [topArtists, firstHeard],
  )
  // On the page every ridge gets its own color, so only the colored top 10 make the cut
  const pulseLines = useMemo(() => pulseArtists.filter((a) => colors.has(a)), [pulseArtists, colors])

  const sessionList = useMemo(() => sessions(plays), [plays])
  const rec = useMemo(() => records(plays, sessionList), [plays, sessionList])
  const fun = useMemo(() => funStats(plays), [plays])
  const lines = useMemo(() => takes(plays, summary, rec, fun, hours, year === null), [plays, summary, rec, fun, hours, year])
  const apps = useMemo(() => services(plays), [plays])
  const devices = useMemo(() => platforms(plays), [plays])
  // Love / Hate, the wear-out curve and every line about skips need a history that records them
  const skipsKnown = summary.skipRate !== null
  const wear = useMemo(() => (skipsKnown ? wearOut(all, year) : null), [skipsKnown, all, year])
  const replays = useMemo(() => replayCurve(plays), [plays])
  // The apps on the page: the one picked, or all of them
  const viewSources = useMemo(() => (app === null ? result.sources : [app]), [app, result.sources])
  const estimatedNames = viewSources.filter(isEstimated).map(sourceName)
  const estimated = estimatedNames.length > 0
  const pageTracks = skipsKnown ? TRACKS : TRACKS.filter((t) => t.id !== 'lovehate')

  const span = years.length > 1 ? `${years[0]}–${years[years.length - 1]}` : String(years[0])
  const hasMusic = summary.musicMs > 0
  const peak = hours.reduce((best, h) => (h.ms > best.ms ? h : best), hours[0])

  // The record and the poster draw from the same model
  const record = useMemo(() => buildRecord(plays, legend, chartYear), [plays, legend, chartYear])
  const slotColors = useMemo(
    () => [...Array.from({ length: TOP_ARTISTS }, (_, i) => colors.get(legend[i]) ?? OTHER), GROOVE, PODCAST],
    [colors, legend],
  )
  /*
   * Charts that hold on to a groove, a pinned song or ridge, a hovered week or a finished video start
   * over whenever their data is worked out again: a new year, or a filter change reaching the charts
   * (hiding an artist can shift the days, the songs and the racers). One key for all of them can't
   * miss an input the way a key per chart, listing what its state points into, can.
   */
  const viewKey = `${year ?? 'all'}|${month ?? 'year'}|${applied.version}`
  const recordTitle = periodLabel ?? tr('All time', 'Todo o período')
  const hoursLabel = `${estimated ? tr('About ', 'Cerca de ') : ''}${formatNumber(summary.totalMs / 3_600_000)} ${tr('hours', 'horas')}`
  const recordSubtitle = `${hoursLabel}, ${formatNumber(summary.artists)} ${tr('artists', 'artistas')}`

  const posterData = useMemo<PosterData>(
    () => ({
      period: periodLabel ?? span,
      subtitle: periodLabel === null ? tr(`every day, ${span}`, `todo dia, ${span}`) : tr(`every day of ${periodLabel}`, `todo dia de ${periodLabel}`),
      record,
      recordColors: slotColors,
      recordTitle,
      tracklist: topArtists.slice(0, TOP_ARTISTS).map((r) => ({ name: r.label, color: colors.get(r.label) ?? OTHER, ms: r.ms })),
      graph: { ...graph, layout: layoutConstellation(graph.nodes, graph.links) },
      colors,
      pulse: { artists: pulseArtists, series: artistSeries(totals, pulseArtists, bins.size === 'month' ? 1 : 2) },
      stats: { hours: summary.totalMs / 3_600_000, streams: summary.streams, artists: summary.artists, songs: summary.tracks, peak: formatHour(peak.hour) },
      wearOut: wear,
      replays,
      moments: posterMoments(record, fun, rec, playWord(viewSources)),
      source: historyName(viewSources),
      playWord: playWord(viewSources),
    }),
    [periodLabel, span, record, slotColors, recordTitle, topArtists, colors, graph, pulseArtists, totals, bins, summary, wear, replays, peak, fun, rec, viewSources],
  )

  /*
   * The Long Play walks through the page itself, one chapter on stage at a
   * time, so every chart is the real one. A period with no music gets the
   * shorter record of what it can still draw.
   */
  const tourTracks = hasMusic ? pageTracks : TRACKS.filter((t) => t.id === 'charts' || t.id === 'notes' || t.id === 'poster')
  const tourStops = tourTracks.map((t) => t.id)
  const tourStep = !touring || tourAt === null ? null : resolveStop(tourStops, tourAt, ORDER)
  const setTourStep = (step: number | null) => setTourAt(step === null ? null : (tourStops[step] ?? null))
  const cardStep = resolveStop(tourStops, cardAt, ORDER)
  const setCardStep = (step: number) => {
    const id = tourStops[Math.max(0, Math.min(tourStops.length - 1, step))]
    setDealt(step < cardStep ? 'prev' : 'next')
    setCardAt(id)
  }
  const onStage = cards ? tourStops[cardStep] : tourStep === null ? null : tourStops[tourStep]
  const tourTopRef = useRef<HTMLDivElement>(null)

  /*
   * The tour gets its own history entry, so the back gesture (an edge swipe on
   * iPhone, the back button on Android) puts it away instead of leaving the site.
   * The entry carries a token for this opening, since history.state outlives a
   * reload and a stale entry must not count as the tour's.
   * Opened by a tap, phones that allow it also go fullscreen (the browser only
   * grants that from a gesture); iPhone Safari doesn't, so there the tour just
   * fills the window. Leaving fullscreen, as Escape or Android's back does, ends it.
   */
  const tourEntry = useRef<string | null>(null)
  const tourFullscreen = useRef(false)
  // history.back() lands later, so an entry pushed before it would be the one it pops: a reopen waits for it
  const backPending = useRef(false)

  function openTour(fromGesture: boolean) {
    tourEntry.current = `${Date.now()}-${Math.random()}`
    if (!backPending.current) history.pushState({ longPlay: tourEntry.current }, '')
    setTourAt(tourStops[0])
    const root = document.documentElement
    if (fromGesture && COARSE && document.fullscreenEnabled && !document.fullscreenElement) {
      root
        .requestFullscreen?.({ navigationUI: 'hide' })
        .then(() => (tourFullscreen.current = true))
        .catch(() => {})
    }
  }

  // Where the page lands when the tour is put away: the chapter you were on, or the top once you've seen it all
  const lastStop = useRef<string | null>(null)
  const landAtTop = useRef(false)

  function closeTour(finished = false) {
    landAtTop.current = finished
    setTourAt(null)
    tourFullscreen.current = false
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    const ours = tourEntry.current !== null && history.state?.longPlay === tourEntry.current
    tourEntry.current = null
    if (ours) {
      backPending.current = true
      history.back()
    }
  }

  useLayoutEffect(() => {
    if (onStage !== null) {
      lastStop.current = onStage
      return
    }
    const id = lastStop.current
    if (id === null) return
    lastStop.current = null
    const target = landAtTop.current ? null : document.getElementById(id)
    landAtTop.current = false
    if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
    // The top bar names where you landed; the tour's last stop could otherwise linger there
    setCurrent(target ? id : null)
  }, [onStage])

  useEffect(() => {
    // Going back to where the tour was opened shouldn't scroll the page anywhere
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    const onPop = () => {
      if (backPending.current) {
        // Our own back from closing the tour; if it was reopened meanwhile, its entry goes on now
        backPending.current = false
        if (tourEntry.current !== null) history.pushState({ longPlay: tourEntry.current }, '')
        return
      }
      if (tourEntry.current !== null && history.state?.longPlay === tourEntry.current) return
      tourEntry.current = null
      tourFullscreen.current = false
      setTourAt(null)
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    }
    const onFullscreen = () => {
      if (!document.fullscreenElement && tourFullscreen.current) closeTour()
    }
    window.addEventListener('popstate', onPop)
    document.addEventListener('fullscreenchange', onFullscreen)
    return () => {
      history.scrollRestoration = restoration
      window.removeEventListener('popstate', onPop)
      document.removeEventListener('fullscreenchange', onFullscreen)
    }
  }, [])

  // The deck owns the screen: the page behind it doesn't scroll or bounce. A layout effect, so that turning
  // the phone sideways frees the page before it scrolls to the track you were on (see the effect on onStage).
  useLayoutEffect(() => {
    if (!cards) return
    const root = document.documentElement
    root.classList.add('cards-open')
    window.scrollTo({ top: 0, behavior: 'instant' })
    return () => root.classList.remove('cards-open')
  }, [cards])

  /*
   * Leaving the page loses the export (nothing is kept), so on the deck the back gesture
   * (an edge swipe on iPhone, the back button on Android) steps back a card instead, and
   * from the first card goes back to the start page rather than off the site.
   */
  const backTo = useRef({ stops: tourStops, step: cardStep, onReset })
  useLayoutEffect(() => {
    backTo.current = { stops: tourStops, step: cardStep, onReset }
  })
  useEffect(() => {
    if (!cards) return
    // One entry for the deck, however often the phone turns back to it
    if (!history.state?.onRecordCards) history.pushState({ onRecordCards: true }, '')
    const onPop = () => {
      // Something open over the card closes first, and the deck keeps its entry
      if (closeTopmost()) return history.pushState({ onRecordCards: true }, '')
      const { stops, step, onReset: reset } = backTo.current
      if (step === 0) return reset()
      history.pushState({ onRecordCards: true }, '')
      setDealt('prev')
      setCardAt(stops[step - 1])
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [cards])

  useCloseOnBack(launcher !== null, () => setLauncher(null))
  useCloseOnBack(missingOpen, () => setMissingOpen(false))
  useCloseOnBack(leftOutOpen, () => setLeftOutSeen(true))

  // Arrow keys deal cards too, except where a slider or the day details want them
  useEffect(() => {
    if (!cards) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as Element).closest?.(OWN_GESTURES)) return
      if (e.key === 'ArrowRight') setCardStep(cardStep + 1)
      else if (e.key === 'ArrowLeft') setCardStep(cardStep - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // A quick sideways swipe on a card deals the next one; drags on things that move stay theirs
  const swipe = useSwipe((dir) => setCardStep(cardStep + dir), OWN_GESTURES)
  const swipeHandlers = cards ? swipe : {}

  /** Jumps to the poster studio with a design picked (on the tour, its last stop) */
  function makePoster(design: PosterDesign) {
    setPosterDesign(design)
    if (cards) setCardAt('poster')
    else if (touring) setTourStep(tourStops.indexOf('poster'))
    else document.getElementById('poster')?.scrollIntoView({ behavior: 'smooth' })
  }

  /** Hides artists everywhere, but always leaves at least one (see canHide) */
  function hideArtists(artists: string[]): boolean {
    if (!canHide(musicArtists, hidden, artists)) return false
    setHidden((prev) => new Set([...prev, ...artists]))
    return true
  }

  /** Leaves out years outside the range, unless that would leave nothing to show (see canShowYears) */
  function pickYears(next: YearRange): boolean {
    const [first, last] = yearBounds
    const full = next[0] <= first && next[1] >= last
    if (!full && !canShowYears(chosenPlays, hidden, next)) return false
    setYearRange(full ? null : next)
    return true
  }

  function unhideArtists(artists: string[]) {
    setHidden((prev) => {
      const next = new Set(prev)
      for (const a of artists) next.delete(a)
      return next
    })
  }

  /** From the launcher: on the tour, its stop for that chapter; otherwise a scroll */
  function jumpTo(id: string) {
    setLauncher(null)
    if (cards) return setCardStep(resolveStop(tourStops, id, ORDER))
    if (touring) {
      const stop = tourStops.indexOf(id)
      if (stop >= 0) return setTourStep(stop)
      // The shorter tour skips that chapter: put the tour away, and the page lands on it
      lastStop.current = id
      return closeTour()
    }
    // After the dialog closes and hands focus back, so that doesn't pull the page anywhere
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  function pickYear(y: number | null) {
    chooseYear(y)
    setLauncher(null)
  }

  /** A new year starts on the whole year, not the month picked in the last one */
  function chooseYear(y: number | null) {
    setYear(y)
    setMonth(null)
  }

  /** False when that app would leave nothing to show, with what's hidden and the years kept */
  function canPickApp(next: DataSource | null): boolean {
    const pool = filterByYears(playsForApp(allScrobbles ? everyScrobble : result.plays, result.overlapPlays, next), yearRange)
    return pool.some((p) => (p.kind === 'track' ? only === null ? !hidden.has(p.artist) : p.artist === only : !musicOnly || !hasAnyMusic))
  }

  /** Back to the landing page, putting the tour away first so its history entry and fullscreen go with it */
  function clearData() {
    setLauncher(null)
    if (touring) closeTour()
    onReset()
  }

  // ⌘K (Ctrl K) opens the launcher from anywhere, the tour included, and closes it again
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!isLaunchKey(e)) return
      e.preventDefault()
      setLauncher((open) => (open ? null : 'root'))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Sticky things and jump targets sit just under the top bar, whose height changes with the screen.
  // While the tour is up, its bar stands in for the page's.
  useEffect(() => {
    const bar = touring ? tourTopRef.current : topbarRef.current
    if (!bar) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--topbar-h', `${bar.getBoundingClientRect().height}px`))
    observer.observe(bar)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--topbar-h')
    }
  }, [touring])

  // Light up the current track in the side nav. Love / Hate comes and goes with skipsKnown when only some years are Last.fm's
  useEffect(() => {
    if (cards) return
    const sections = ORDER.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => el !== null)
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setCurrent(entry.target.id)
      },
      { rootMargin: '-35% 0px -60% 0px' },
    )
    sections.forEach((s) => observer.observe(s))
    return () => observer.disconnect()
  }, [hasMusic, skipsKnown, cards])

  return (
    <div className={['dash', touring && 'is-touring', cards && 'is-cards', updating && 'is-updating'].filter(Boolean).join(' ')}>
      {/* The filters stay under the top bar, and jump targets and sticky things sit below both (--topbar-h) */}
      <div className="dash__bars" ref={topbarRef}>
        <header className="topbar">
          <a
            className="brand"
            href="#top"
            aria-label={
              cards
                ? tr('My Listening Record, back to the first track', 'My Listening Record, voltar à primeira faixa')
                : tr('My Listening Record, back to the top', 'My Listening Record, voltar ao topo')
            }
            onClick={(e) => {
              if (!cards) return
              e.preventDefault()
              setCardStep(0)
            }}
          >
            <span className="brand__name">My Listening Record</span>
            <span className="brand__dot" aria-hidden="true" />
          </a>
          {/* Phones get a tracklist menu (with Poster and New data in it) and a dropdown for the year instead */}
          {!cards && <TrackMenu tracks={pageTracks} sides={SIDES} current={current} onPoster={() => makePoster(posterDesign)} onReset={onReset} />}
          <Segmented
            className="topbar__years"
            label={tr('Time period', 'Período')}
            value={year}
            onChange={chooseYear}
            options={[{ value: null, label: tr('All time', 'Todo o período') }, ...years.map((y) => ({ value: y, label: String(y) }))]}
          />
          <select
            className="topbar__select"
            aria-label={tr('Time period', 'Período')}
            value={year === null ? 'all' : String(year)}
            onChange={(e) => chooseYear(e.target.value === 'all' ? null : Number(e.target.value))}
          >
            <option value="all">{tr('All time', 'Todo o período')}</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="topbar__launch"
            aria-label={
              hidden.size > 0
                ? tr(
                    `Open the launcher (${hidden.size} artist${hidden.size === 1 ? '' : 's'} hidden)`,
                    `Abrir o menu (${plural(hidden.size, '', '', 'artista oculto', 'artistas ocultos')})`,
                  )
                : tr('Open the launcher', 'Abrir o menu')
            }
            onClick={() => setLauncher('root')}
          >
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
              <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <kbd>{LAUNCH_KEY}</kbd>
            {hidden.size > 0 && <span className="topbar__launch-dot" aria-hidden="true" />}
          </button>
          <div className="topbar__actions">
            <LanguageSwitch />
            <button type="button" className="button button--small" onClick={() => makePoster(posterDesign)}>
              {tr('Poster', 'Pôster')}
            </button>
            <button type="button" className="button button--ghost button--small" onClick={onReset}>
              {tr('New data', 'Novos dados')}
            </button>
          </div>
        </header>

        <FilterBar
          sources={result.sources}
          app={app}
          onApp={setApp}
          canPickApp={canPickApp}
          year={year}
          months={months}
          month={month}
          onMonth={setMonth}
          only={only}
          onClearOnly={() => setOnly(null)}
        />
      </div>

      <nav className="tracklist" aria-label={tr('Sections', 'Seções')}>
        <ol>
          {pageTracks.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} aria-current={current === t.id ? 'true' : undefined}>
                <span>{t.num}</span>
                {t.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <InCards value={cards}>
        <OnStage value={onStage}>
          {/* Turning a phone swaps the deck and the page, which lay their charts out differently: start them over */}
          <main key={cards ? 'cards' : 'page'} className="dash__main" data-dealt={cards ? dealt : undefined} {...swipeHandlers}>
            {!cards && (
              <Hero
                summary={summary}
                periodLabel={periodLabel}
                span={span}
                isSample={isSample}
                topArtist={topArtists[0]}
                biggestDay={fun.biggestDay}
                estimated={estimatedNames}
                onPlay={() => openTour(true)}
                onPoster={() => makePoster(posterDesign)}
              />
            )}

            {!hasMusic && (
              <p className="empty">
                {tr(
                  'There’s no music in this period, only podcasts. Most of the visuals below need songs.',
                  'Não há música neste período, só podcasts. A maioria dos gráficos abaixo precisa de músicas.',
                )}
              </p>
            )}

            <Side label={tr('Side A', 'Lado A')} title={SIDES.A} />

            <Chapter
              id="record"
              num="A1"
              title={name('record')}
              hint={tr(`${hoursLabel}, a ring for every day. Drag the needle, pinch to zoom.`, `${hoursLabel}, um anel para cada dia. Arraste a agulha, pince para dar zoom.`)}
              lede={tr(
                'Every day you listened, pressed into vinyl. Each groove represents a day, one arc per song, placed by the time it played.',
                'Cada dia em que você ouviu música, prensado em vinil. Cada sulco é um dia, com um arco por música, no horário em que ela tocou.',
              )}
            >
              <Vinyl
                key={viewKey}
                plays={plays}
                model={record}
                slotColors={slotColors}
                legend={legend}
                title={recordTitle}
                subtitle={recordSubtitle}
                onPoster={() => makePoster('record')}
                learned={scrubLearned}
                onLearned={() => setScrubLearned(true)}
              />
            </Chapter>

            <Chapter
              id="eras"
              num="A2"
              title={name('eras')}
              hint={tr('Who ruled your listening, and when.', 'Quem dominou o que você ouviu, e quando.')}
              lede={tr('Who ruled your listening, and when.', 'Quem dominou o que você ouviu, e quando.')}
              table={() => <RiverTable bins={bins} totals={totals} artists={legend} />}
            >
              {hasMusic ? <River key={viewKey} bins={bins} totals={totals} eras={eras} artists={legend} colors={colors} /> : <NotEnough />}
            </Chapter>

            <Chapter
              id="race"
              num="A3"
              title={name('race')}
              hint={tr(`Hours per artist, raced ${bins.size} by ${bins.size}.`, `Horas por artista, numa corrida ${bins.size === 'month' ? 'mês a mês' : 'semana a semana'}.`)}
              lede={tr(
                `Total hours per artist, replayed ${bins.size} by ${bins.size}. Watch who pulls ahead.`,
                `Total de horas por artista, repassado ${bins.size === 'month' ? 'mês a mês' : 'semana a semana'}. Veja quem dispara na frente.`,
              )}
            >
              {race.names.length > 1 ? <Race key={viewKey} bins={bins} race={race} colors={colors} /> : <NotEnough />}
            </Chapter>

            <Side label={tr('Side B', 'Lado B')} title={SIDES.B} />

            <Chapter
              id="clock"
              num="B1"
              title={name('clock')}
              hint={tr('Drag across the clock or the dots to read any hour.', 'Arraste pelo relógio ou pelos pontos para ver qualquer hora.')}
              lede={tr(
                'When the music happens, and who you reach for at each hour. Midnight is at the top.',
                'Quando a música acontece, e quem você procura em cada hora. A meia-noite fica no alto.',
              )}
              table={() => <ClockTable hours={hours} />}
            >
              <Clock hours={hours} parts={parts} grid={grid} plays={plays} />
            </Chapter>

            <Chapter
              id="days"
              num="B2"
              title={name('days')}
              hint={tr('Tap a day to see everything you played.', 'Toque em um dia para ver tudo o que você ouviu.')}
              lede={tr(
                'A square for every day. The brighter it glows, the longer you listened. Tap a day to see what you played.',
                'Um quadrado para cada dia. Quanto mais ele brilha, mais tempo você ouviu. Toque em um dia para ver o que tocou.',
              )}
            >
              <Calendar days={days} years={year === null ? years : [year]} plays={plays} firstHeard={firstHeard} colors={colors} />
            </Chapter>

            {summary.skipRate !== null && (
              <Chapter
                id="lovehate"
                num="B3"
                title={name('lovehate')}
                hint={tr('The song you let play, and the one you skip.', 'A música que você deixa tocar, e a que você pula.')}
                lede={tr(
                  `The song you let play the most against the one you skip the most. Then your ${formatNumber(songs.length)} most-played songs: how often you start them (across) and how often you bail (up).`,
                  `A música que você mais deixa tocar contra a que você mais pula. Depois, suas ${formatNumber(songs.length)} músicas mais tocadas: quantas vezes você começa cada uma (na horizontal) e quantas vezes desiste (na vertical).`,
                )}
                table={() => <LoveHateTable songs={songs} />}
              >
                {songs.length >= 5 ? <LoveHate key={viewKey} songs={songs} skipRate={summary.skipRate} plays={plays} /> : <NotEnough />}
              </Chapter>
            )}

            <Side label={tr('Side C', 'Lado C')} title={SIDES.C} />

            <Chapter
              id="constellation"
              num="C1"
              title={name('constellation')}
              hint={tr('Artists you play back to back, joined up. Tap a star, pinch to zoom.', 'Artistas que você ouve em sequência, ligados. Toque em uma estrela, pince para dar zoom.')}
              lede={tr(
                'Your top artists as stars, joined when you play one straight after the other. Clusters are your scenes.',
                'Seus artistas mais ouvidos como estrelas, ligadas quando você ouve um logo depois do outro. Os grupos são as suas cenas.',
              )}
              table={() => <ConstellationTable links={graph.links} />}
            >
              {graph.nodes.length >= 3 ? <Constellation nodes={graph.nodes} links={graph.links} colors={colors} /> : <NotEnough />}
            </Chapter>

            <Chapter
              id="pulse"
              num="C2"
              title={name('pulse')}
              hint={tr('Your top artists over time, one line each. Tap a line.', 'Seus artistas mais ouvidos ao longo do tempo, uma linha para cada. Toque em uma linha.')}
              lede={tr('Your top artists over time, one line each.', 'Seus artistas mais ouvidos ao longo do tempo, uma linha para cada.')}
            >
              {pulseLines.length >= 2 ? (
                <Pulse
                  key={viewKey}
                  bins={bins}
                  totals={totals}
                  artists={pulseLines}
                  firstHeard={firstHeard}
                  colors={colors}
                />
              ) : (
                <NotEnough />
              )}
            </Chapter>

            <Chapter
              id="charts"
              num="C3"
              title={name('charts')}
              hint={tr('Your rankings.', 'Seus rankings.')}
              lede={tr(
                'The rankings. Every cover is generated from the name, since nothing is fetched from anywhere.',
                'Os rankings. Cada capa é gerada a partir do nome, porque nada é buscado na internet.',
              )}
            >
              <TopCharts plays={plays} onHide={(artist) => hideArtists([artist])} hidden={hidden} onManage={() => setLauncher('artists')} only={only} onOnly={setOnly} />
            </Chapter>

            <Side label={tr('Side D', 'Lado D')} title={SIDES.D} />

            <Chapter
              id="notes"
              num="D1"
              title={name('notes')}
              hint={tr('The small print: what you’d never have guessed.', 'As letras miúdas: o que você nunca teria adivinhado.')}
              lede={tr(
                'The back of the sleeve: who played on this record, and how well you know your own habits. The table has your listening by year or month, app by app.',
                'O verso da capa: quem tocou neste disco, e quanto você conhece seus próprios hábitos. A tabela mostra suas audições por ano ou mês, app por app.',
              )}
              table={() => <AppTable plays={plays} sources={result.sources} by={year !== null || years.length === 1 ? 'month' : 'year'} />}
            >
              <LinerNotes
                takes={lines}
                fun={fun}
                rec={rec}
                summary={summary}
                devices={devices}
                apps={apps}
                topArtists={topArtists}
                hours={hours}
                wear={wear}
                period={periodLabel ?? span}
                isAllTime={year === null}
              />
            </Chapter>

            <Chapter
              id="poster"
              num="D2"
              title={name('poster')}
              hint={tr('Pinch to zoom. Touch and hold to save.', 'Pince para dar zoom. Toque e segure para salvar.')}
              lede={tr(
                'Take it home. Pick a design, a size and a background, then download it or send it straight from your phone.',
                'Leve para casa. Escolha um design, um tamanho e um fundo, depois baixe ou envie direto do celular.',
              )}
            >
              <PosterStudio data={posterData} design={posterDesign} onDesign={setPosterDesign} />
            </Chapter>

            {tourStep !== null && <UpNext tracks={tourTracks} sides={SIDES} step={tourStep} onStep={setTourStep} onFinish={() => closeTour(true)} />}

            {!cards && (
              <footer className="dash__footer">
                <p>
                  {isPt() ? (
                    <>
                      <strong>Prensado aqui mesmo.</strong> Tudo nesta página foi calculado dentro desta aba do navegador. Nada foi enviado.
                    </>
                  ) : (
                    <>
                      <strong>Pressed locally.</strong> Everything on this page was worked out inside this browser tab. Nothing was uploaded.
                    </>
                  )}
                </p>
                <details className="load-details">
                  <summary>{tr('Load details', 'Detalhes do carregamento')}</summary>
                  {isPt() ? (
                    <ul>
                      {result.sources.includes('apple') && (
                        <li>
                          O suporte ao Apple Music está em beta. Se algo parecer errado,{' '}
                          <a href="https://github.com/CarsonGodwin/on-record/issues" target="_blank" rel="noreferrer">
                            avise no GitHub
                          </a>{' '}
                          com estes detalhes.
                        </li>
                      )}
                      <li>
                        {plural(result.filesRead.length, '', '', 'arquivo lido', 'arquivos lidos')}: {result.filesRead.join(', ')}
                      </li>
                      <li>
                        {plural(result.skippedRows - result.undatedRows, '', '', 'linha sem dados da faixa ignorada', 'linhas sem dados da faixa ignoradas')} (
                        {skippedRowsHint(result.sources)})
                      </li>
                      {result.repeatScrobbles.length > 0 &&
                        (applied.filter.allScrobbles ? (
                          <li>
                            {plural(result.repeatScrobbles.length, '', '', 'repetição', 'repetições')} da mesma música no mesmo minuto{' '}
                            {result.repeatScrobbles.length === 1 ? 'está contada' : 'estão contadas'} (Mostrar todos os scrobbles), com 30 segundos cada. A
                            maioria deve ser um aparelho ou app mandando os mesmos scrobbles de novo.
                          </li>
                        ) : (
                          <li>
                            {plural(result.repeatScrobbles.length, '', '', 'scrobble do Last.fm ficou', 'scrobbles do Last.fm ficaram')} de fora por repetir uma
                            música no mesmo minuto. A maioria deve ser um aparelho ou app mandando os mesmos scrobbles de novo, e contá-los inflaria suas
                            músicas mais tocadas e seus dias mais cheios. O Last.fm conta todos, por isso o total dele é maior. Mostrar todos os scrobbles, no
                            menu {LAUNCH_KEY}, traz esses de volta.
                          </li>
                        ))}
                      {result.undatedRows > 0 && (
                        <li>
                          {plural(result.undatedRows, '', '', 'scrobble do Last.fm ficou', 'scrobbles do Last.fm ficaram')} de fora por aparecer com a data de 1º
                          de janeiro de 1970. O horário real se perdeu, então não dá para pôr na linha do tempo, nem com Mostrar todos os scrobbles ligado.
                        </li>
                      )}
                      {applied.filter.musicOnly && otherPlays > 0 && (
                        <li>{plural(otherPlays, '', '', 'reprodução de podcast e audiolivro', 'reproduções de podcast e audiolivro')} de fora (Só música)</li>
                      )}
                      {applied.filter.years && (
                        <li>
                          Reproduções fora de {applied.filter.years[0]}–{applied.filter.years[1]} ficaram de fora (Anos)
                        </li>
                      )}
                      {applied.filter.hidden.size > 0 && (
                        <li>
                          {plural(hiddenPlays, '', '', 'reprodução', 'reproduções')} de{' '}
                          {plural(applied.filter.hidden.size, '', '', 'artista oculto', 'artistas ocultos')} de fora
                        </li>
                      )}
                      {result.duplicateRows > 0 && <li>{plural(result.duplicateRows, '', '', 'linha duplicada ignorada', 'linhas duplicadas ignoradas')}</li>}
                      {viewSources.includes('lastfm') && (
                        <li>
                          As horas do Last.fm são estimadas pelos intervalos entre os scrobbles, e os horários são lidos como UTC. Ele não registra músicas
                          puladas, modo aleatório nem aparelhos, então o que depende disso deixa as reproduções dele de fora.
                        </li>
                      )}
                      {viewSources.includes('youtube') && (
                        <li>
                          As horas do YouTube Music são estimadas pelo tempo até a próxima música começar. Ele não registra álbuns, músicas puladas, modo
                          aleatório nem aparelhos, então o que depende disso deixa as reproduções dele de fora. Vídeos comuns do YouTube e anúncios não contam.
                        </li>
                      )}
                      {result.overlapRows > 0 && app === null && (
                        <li>
                          {plural(result.overlapRows, '', '', 'reprodução', 'reproduções')} de {listOfNames(result.overlapPlays)} de fora de Todos os apps, em
                          dias que seu arquivo do Spotify ou do Apple Music já cobre. Escolha o app sozinho para ver.
                        </li>
                      )}
                      {app !== null && <li>Mostrando só {sourceName(app)} (App)</li>}
                      {only !== null && <li>Mostrando só {only}</li>}
                      {month !== null && periodLabel !== null && <li>Mostrando só {periodLabel} (Mês)</li>}
                      {result.unmatchedArtists > 0 && (
                        <li>
                          {plural(result.unmatchedArtists, '', '', 'reprodução', 'reproduções')} do Apple Music sem artista em nenhum lugar do arquivo.{' '}
                          {applied.filter.hidden.has(UNMATCHED_ARTIST)
                            ? `Estão ocultas como “${UNMATCHED_ARTIST}”, e Ocultar artistas… mostra de novo.`
                            : `Aparecem como “${UNMATCHED_ARTIST}”.`}
                        </li>
                      )}
                      {noShuffle > 0 && (
                        <li>
                          {plural(noShuffle, '', '', 'reprodução não diz', 'reproduções não dizem')} se o modo aleatório estava ligado, então os números do modo
                          aleatório deixam {noShuffle === 1 ? 'ela' : 'elas'} de fora
                        </li>
                      )}
                      {result.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  ) : (
                    <ul>
                      {result.sources.includes('apple') && (
                        <li>
                          Apple Music support is in beta. If something looks wrong,{' '}
                          <a href="https://github.com/CarsonGodwin/on-record/issues" target="_blank" rel="noreferrer">
                            report it on GitHub
                          </a>{' '}
                          with these details.
                        </li>
                      )}
                      <li>
                        {result.filesRead.length} file{result.filesRead.length === 1 ? '' : 's'} read: {result.filesRead.join(', ')}
                      </li>
                      <li>
                        {formatNumber(result.skippedRows - result.undatedRows)} rows without track info ignored ({skippedRowsHint(result.sources)})
                      </li>
                      {result.repeatScrobbles.length > 0 &&
                        (applied.filter.allScrobbles ? (
                          <li>
                            {formatNumber(result.repeatScrobbles.length)} repeats of a song in the same minute are counted (Show all scrobbles), at 30 seconds each. Most are
                            probably a device or app sending the same scrobbles again.
                          </li>
                        ) : (
                          <li>
                            {formatNumber(result.repeatScrobbles.length)} Last.fm scrobble{result.repeatScrobbles.length === 1 ? '' : 's'} left out for repeating a song in the same minute. Most are probably a device or
                            app sending the same scrobbles again, so counting them would inflate your top songs and busiest days. Last.fm still counts them, which is why its total
                            is higher. Show all scrobbles in the {LAUNCH_KEY} menu adds them back.
                          </li>
                        ))}
                      {result.undatedRows > 0 && (
                        <li>
                          {formatNumber(result.undatedRows)} Last.fm scrobble{result.undatedRows === 1 ? '' : 's'} left out for being listed as 1 January 1970. The real time is lost, so they can’t go on a
                          timeline, even with Show all scrobbles on.
                        </li>
                      )}
                      {applied.filter.musicOnly && otherPlays > 0 && <li>{formatNumber(otherPlays)} podcast and audiobook plays left out (Music only)</li>}
                      {applied.filter.years && (
                        <li>
                          Plays outside {applied.filter.years[0]}–{applied.filter.years[1]} left out (Years)
                        </li>
                      )}
                      {applied.filter.hidden.size > 0 && (
                        <li>
                          {formatNumber(hiddenPlays)} plays by {applied.filter.hidden.size} hidden artist{applied.filter.hidden.size === 1 ? '' : 's'} left out
                        </li>
                      )}
                      {result.duplicateRows > 0 && <li>{formatNumber(result.duplicateRows)} duplicate rows ignored</li>}
                      {viewSources.includes('lastfm') && (
                        <li>
                          Last.fm’s hours are estimated from the gaps between scrobbles, and its times are taken as UTC. It doesn’t record skips, shuffle or
                          devices, so anything built on those leaves its plays out.
                        </li>
                      )}
                      {viewSources.includes('youtube') && (
                        <li>
                          YouTube Music’s hours are estimated from the time until the next song started. It doesn’t record albums, skips, shuffle or devices,
                          so anything built on those leaves its plays out. Plain YouTube videos and ads aren’t counted.
                        </li>
                      )}
                      {result.overlapRows > 0 && app === null && (
                        <li>
                          {formatNumber(result.overlapRows)} {listOfNames(result.overlapPlays)} plays left out of All apps, on days your Spotify or Apple Music
                          export already covers. Pick the app on its own to see them.
                        </li>
                      )}
                      {app !== null && <li>Showing {sourceName(app)} only (App)</li>}
                      {only !== null && <li>Showing {only} only</li>}
                      {month !== null && periodLabel !== null && <li>Showing {periodLabel} only (Month)</li>}
                      {result.unmatchedArtists > 0 && (
                        <li>
                          {formatNumber(result.unmatchedArtists)} Apple Music plays had no artist anywhere in the export.{' '}
                          {applied.filter.hidden.has(UNMATCHED_ARTIST)
                            ? `They’re hidden as “${UNMATCHED_ARTIST}”, and Hide Artists… shows them again.`
                            : `They show as “${UNMATCHED_ARTIST}”.`}
                        </li>
                      )}
                      {noShuffle > 0 && (
                        <li>{formatNumber(noShuffle)} plays don’t say whether shuffle was on, so shuffle stats leave them out</li>
                      )}
                      {result.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  )}
                </details>
                <p className="colophon">
                  {tr('Proudly developed by Jason Mello. My Listening Record is open source.', 'Orgulhosamente desenvolvido por Jason Mello. O My Listening Record tem código aberto.')}{' '}
                  <a href="https://github.com/CarsonGodwin/on-record" target="_blank" rel="noreferrer">
                    {tr('Star it, report a bug or support it on GitHub', 'Dê uma estrela, avise sobre um erro ou apoie no GitHub')}
                  </a>
                  .
                </p>
                <p className="disclaimer">
                  {isPt() ? (
                    <>
                      O My Listening Record é um projeto independente, sem vínculo, aprovação ou patrocínio de Spotify AB, Apple Inc., Google LLC ou Last.fm Ltd.
                      Spotify é marca registrada da Spotify AB. Apple Music é marca registrada da Apple Inc. YouTube Music é marca registrada da Google LLC. Last.fm é
                      marca registrada da Last.fm Ltd.
                    </>
                  ) : (
                    <>
                      My Listening Record is an independent project, not affiliated with, endorsed by or sponsored by Spotify AB, Apple Inc., Google LLC or Last.fm Ltd.
                      Spotify is a trademark of Spotify AB. Apple Music is a trademark of Apple Inc. YouTube Music is a trademark of Google LLC. Last.fm is a trademark of
                      Last.fm Ltd.
                    </>
                  )}
                </p>
              </footer>
            )}
          </main>
        </OnStage>
      </InCards>

      {cards && (
        <CardNav
          tracks={pageTracks}
          sides={SIDES}
          deck={tourTracks}
          step={cardStep}
          onStep={setCardStep}
          onJump={jumpTo}
          onPoster={() => makePoster(posterDesign)}
          onReset={onReset}
        />
      )}

      <Launcher
        mode={launcher}
        onMode={setLauncher}
        tracks={pageTracks}
        sides={SIDES}
        years={years}
        year={year}
        yearCounts={yearCounts}
        range={yearRange}
        onRange={pickYears}
        musicOnly={chosen.musicOnly}
        artists={musicArtists}
        hidden={hidden}
        onJump={jumpTo}
        onYear={pickYear}
        onHide={hideArtists}
        onUnhide={unhideArtists}
        onMusicOnly={setMusicOnly}
        canToggleMusicOnly={hasAnyMusic && otherPlays > 0}
        allScrobbles={allScrobbles}
        repeatScrobbles={result.repeatScrobbles.length}
        onAllScrobbles={setAllScrobbles}
        onReset={clearData}
      />
      <MissingHistoryPanel open={missingOpen} onClose={() => setMissingOpen(false)} onReset={clearData} failures={result.failures} />
      {leftOut && (
        <LeftOutScrobblesPanel
          open={leftOutOpen}
          onClose={() => setLeftOutSeen(true)}
          onShowAll={() => {
            setAllScrobbles(true)
            setLeftOutSeen(true)
          }}
          leftOut={leftOut}
        />
      )}
      {/* Paints before the charts are worked out again, so the moment that takes doesn't look like a hang */}
      <p className="dash__updating" role="status">
        {updating ? tr('Updating the charts…', 'Atualizando os gráficos…') : ''}
      </p>

      {tourStep !== null && (
        <Tour
          tracks={tourTracks}
          sides={SIDES}
          step={tourStep}
          onStep={setTourStep}
          onClose={() => closeTour()}
          topRef={tourTopRef}
        />
      )}
    </div>
  )
}

function NotEnough() {
  return <p className="empty">{tr('Not enough music in this period to draw this one.', 'Não há música suficiente neste período para desenhar este.')}</p>
}

/** The apps some plays came from, by name: "YouTube Music and Last.fm" */
function listOfNames(plays: { source: DataSource }[]): string {
  const names = [...new Set(plays.map((p) => p.source))].map(sourceName)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} ${tr('and', 'e')} ${names[names.length - 1]}` : (names[0] ?? '')
}

/** What usually leaves a row without track info, for the load details */
function skippedRowsHint(sources: DataSource[]): string {
  if (sources.length === 1 && sources[0] === 'lastfm') return tr('usually the song playing as the export ran', 'em geral, a música que tocava quando o arquivo foi gerado')
  if (sources.length === 1 && sources[0] === 'youtube') return tr('usually videos that have since been removed', 'em geral, vídeos que já foram removidos')
  if (sources.includes('apple'))
    return sources.includes('spotify')
      ? tr('usually local files on Spotify, radio on Apple Music', 'em geral, arquivos locais no Spotify e rádio no Apple Music')
      : tr('usually radio', 'em geral, rádio')
  return tr('usually local files', 'em geral, arquivos locais')
}
