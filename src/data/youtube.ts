import type { Play } from '../types'
import { shareSpotifyIds, stringPool } from './apple'
import { coveredDays, estimateDurations, splitCovered, type Scrobble } from './lastfm'

/*
 * YouTube Music history from Google Takeout ("YouTube and YouTube Music", history, in JSON).
 * The file is a list of entries like
 *
 *   { header: "YouTube Music", title: "Watched Song", titleUrl: "https://music.youtube.com/watch?v=…",
 *     subtitles: [{ name: "Artist - Topic", url: "…" }], time: "2024-03-14T12:34:56.789Z", … }
 *
 * It holds plain YouTube videos too (header "YouTube"), which are left out, and ads (an entry with
 * `details`). Like a Last.fm scrobble, an entry says what started and when and nothing else, so the
 * time played is estimated the same way (estimateDurations in data/lastfm.ts) and skips, shuffle
 * and the device stay unknown.
 *
 * Takeout writes the file in the account's language: its name, the "Watched" before every title
 * and the "- Topic" after an artist's channel. Only the fields below are copied: the entries also
 * hold links to the viewer's channel and activity settings, which are left behind.
 */

/** What Takeout puts around a title, by language. `{}` is the title. */
const WATCHED = [
  'Watched {}',
  'Assistiu a {}',
  'Assistiu {}',
  'Você assistiu a {}',
  'Viu {}',
  'Has visto {}',
  'Viste {}',
  'Vous avez regardé {}',
  'Hai guardato {}',
  '{} angesehen',
  '{} bekeken',
].map((pattern) => {
  const [before, after] = pattern.split('{}')
  return { before, after }
})

/** What an artist's auto-generated channel ends with, by language */
const TOPIC = / [-–—] (Topic|Tópico|Tema|Thème|Thema|Argomento|Onderwerp)$/

interface Entry {
  header?: unknown
  title?: unknown
  titleUrl?: unknown
  subtitles?: unknown
  time?: unknown
  details?: unknown
}

const isEntry = (row: unknown): row is Entry => typeof row === 'object' && row !== null

/** True for a Takeout activity list: every entry has a time and a title, and at least one is YouTube Music */
export function looksLikeYoutubeHistory(rows: unknown): boolean {
  if (!Array.isArray(rows) || rows.length === 0) return false
  let music = false
  for (const row of rows.slice(0, 200)) {
    if (!isEntry(row) || typeof row.time !== 'string' || typeof row.title !== 'string' || typeof row.header !== 'string') return false
    if (isMusic(row)) music = true
  }
  return music || rows.some((row) => isEntry(row) && isMusic(row))
}

function isMusic(e: Entry): boolean {
  return e.header === 'YouTube Music' || (typeof e.titleUrl === 'string' && e.titleUrl.startsWith('https://music.youtube.com/'))
}

/** The title without the "Watched" Takeout puts around it, in whichever language */
export function songTitle(text: string): string {
  for (const { before, after } of WATCHED) {
    if (text.length > before.length + after.length && text.startsWith(before) && text.endsWith(after)) {
      return text.slice(before.length, text.length - after.length)
    }
  }
  return text
}

/** The artist's name from their channel's: "Artist - Topic" is the channel YouTube makes for an artist's songs */
export function artistName(channel: string): string {
  return channel.replace(TOPIC, '')
}

/** The video id, which is the same song every time it's played */
function videoId(url: unknown): string {
  if (typeof url !== 'string') return ''
  const m = /[?&]v=([\w-]{6,})/.exec(url)
  return m ? `youtube:${m[1]}` : ''
}

export interface YoutubeFile {
  name: string
  scrobbles: Scrobble[]
  /** YouTube Music entries with no song or artist left, usually a video that's since been removed */
  skippedRows: number
}

/** Reads one history file's YouTube Music entries; plain YouTube videos and ads aren't counted at all */
export function readYoutubeHistory(name: string, rows: unknown[]): YoutubeFile {
  const own = stringPool()
  const scrobbles: Scrobble[] = []
  let skippedRows = 0
  for (const row of rows) {
    if (!isEntry(row) || !isMusic(row) || row.details !== undefined) continue
    const start = typeof row.time === 'string' ? Date.parse(row.time) : NaN
    const channel = Array.isArray(row.subtitles) && isEntry(row.subtitles[0]) ? (row.subtitles[0] as { name?: unknown }).name : undefined
    const title = typeof row.title === 'string' ? songTitle(row.title) : ''
    // A removed video keeps only its link as a title, and has no channel
    if (Number.isNaN(start) || typeof channel !== 'string' || !channel || !title || title === row.titleUrl) {
      skippedRows++
      continue
    }
    scrobbles.push({ start, artist: own(artistName(channel)), album: '', title: own(title), uri: videoId(row.titleUrl) })
  }
  return { name, scrobbles, skippedRows }
}

/**
 * Turns history files into plays, as loadLastfm does: the same song at the same moment counts once
 * (the same file dropped twice, or two Takeouts that overlap), and on a day a Spotify or Apple Music
 * export covers, its plays are kept instead, since they say how long each song really played.
 */
export function loadYoutube(files: YoutubeFile[], richer: Play[]) {
  const sorted = files.flatMap((f) => f.scrobbles).sort((a, b) => a.start - b.start)
  const seen = new Set<string>()
  const scrobbles = sorted.filter((s) => {
    const key = `${s.start}\u0000${s.uri || `${s.artist}\u0000${s.title}`}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const { plays, overlap } = splitCovered(scrobbles, estimateDurations(scrobbles), coveredDays(richer), 'youtube')
  shareSpotifyIds(plays, richer)
  shareSpotifyIds(overlap, richer)
  return {
    plays,
    overlap,
    filesRead: files.map((f) => f.name),
    skippedRows: files.reduce((sum, f) => sum + f.skippedRows, 0),
    duplicateRows: sorted.length - scrobbles.length,
    unmatchedArtists: 0,
    overlapRows: overlap.length,
  }
}
