import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { loadFiles } from '../../src/data/load'
import { artistName, looksLikeYoutubeHistory, readYoutubeHistory, songTitle } from '../../src/data/youtube'
import { isYoutubeHistoryPath, isYoutubeHtmlHistory } from '../../src/data/youtubeFiles'
import type { RawStreamRecord } from '../../src/types'

const MINUTE = 60_000
const T0 = Date.UTC(2024, 2, 14, 12, 0)

/** One Takeout entry, shaped as the export writes it */
function entry(start: number, title: string, channel: string | null, { header = 'YouTube Music', id = title } = {}) {
  return {
    header,
    title: `Watched ${title}`,
    titleUrl: `https://${header === 'YouTube Music' ? 'music' : 'www'}.youtube.com/watch?v=${encodeURIComponent(id).replace(/%/g, '')}xxxxxx`,
    ...(channel === null ? {} : { subtitles: [{ name: channel, url: 'https://www.youtube.com/channel/abc' }] }),
    time: new Date(start).toISOString(),
    products: ['YouTube'],
    activityControls: ['YouTube watch history'],
  }
}

const file = (name: string, body: BlobPart) => new File([body], name)
const json = (value: unknown) => JSON.stringify(value)

async function zip(name: string, entries: Record<string, string>): Promise<File> {
  const z = new JSZip()
  for (const [path, body] of Object.entries(entries)) z.file(path, body)
  return file(name, await z.generateAsync({ type: 'arraybuffer' }))
}

/** Newest first, as Takeout writes it */
const HISTORY = [
  entry(T0 + 8 * MINUTE, 'Third', 'Lumen Kid - Topic'),
  entry(T0 + 6 * MINUTE, 'A cat video', 'Some Channel', { header: 'YouTube' }),
  entry(T0 + 4 * MINUTE, 'Second', 'Marlowe Fox - Topic'),
  entry(T0, 'First', 'Lumen Kid - Topic'),
]

describe('songTitle and artistName', () => {
  it('takes off what Takeout adds, in English and Portuguese', () => {
    expect(songTitle('Watched Blue Sky')).toBe('Blue Sky')
    expect(songTitle('Assistiu a Céu Azul')).toBe('Céu Azul')
    expect(songTitle('Blue Sky angesehen')).toBe('Blue Sky')
    expect(songTitle('Watched')).toBe('Watched')
    expect(artistName('Lumen Kid - Topic')).toBe('Lumen Kid')
    expect(artistName('Lumen Kid - Tópico')).toBe('Lumen Kid')
    expect(artistName('Lumen Kid')).toBe('Lumen Kid')
  })
})

describe('looksLikeYoutubeHistory', () => {
  it('needs a Takeout activity list with YouTube Music in it', () => {
    expect(looksLikeYoutubeHistory(HISTORY)).toBe(true)
    expect(looksLikeYoutubeHistory([HISTORY[1]])).toBe(false)
    expect(looksLikeYoutubeHistory([])).toBe(false)
    expect(looksLikeYoutubeHistory([{ ts: '2024-01-01', ms_played: 1 }])).toBe(false)
  })
})

describe('readYoutubeHistory', () => {
  it('keeps YouTube Music songs, and leaves out videos and ads without counting them', () => {
    const ad = { ...entry(T0 + MINUTE, 'An ad', 'Brand'), details: [{ name: 'From Google Ads' }] }
    const { scrobbles, skippedRows } = readYoutubeHistory('watch-history.json', [...HISTORY, ad])
    expect(scrobbles.map((s) => [s.title, s.artist])).toEqual([
      ['Third', 'Lumen Kid'],
      ['Second', 'Marlowe Fox'],
      ['First', 'Lumen Kid'],
    ])
    expect(skippedRows).toBe(0)
  })

  it('counts a removed video, which has no channel, as skipped', () => {
    const removed = { ...entry(T0, 'x', null), title: 'Watched https://music.youtube.com/watch?v=gone123' }
    expect(readYoutubeHistory('watch-history.json', [removed]).skippedRows).toBe(1)
  })

  it('copies only the song, the artist and the time', () => {
    const { scrobbles } = readYoutubeHistory('watch-history.json', HISTORY)
    expect(Object.keys(scrobbles[0]).sort()).toEqual(['album', 'artist', 'start', 'title', 'uri'])
  })
})

describe('file names', () => {
  it('knows the history by its name in several languages, and only in a YouTube folder', () => {
    expect(isYoutubeHistoryPath('watch-history.json')).toBe(true)
    expect(isYoutubeHistoryPath('Takeout/YouTube and YouTube Music/history/watch-history.json')).toBe(true)
    expect(isYoutubeHistoryPath('Takeout/YouTube e YouTube Music/histórico/histórico-de-visualização.json')).toBe(true)
    // A zip made on a Mac decomposes accents
    expect(isYoutubeHistoryPath('Takeout/YouTube e YouTube Music/histórico/histórico-de-visualização.json'.normalize('NFD'))).toBe(true)
    expect(isYoutubeHistoryPath('Takeout/YouTube and YouTube Music/history/search-history.json')).toBe(false)
    expect(isYoutubeHistoryPath('Takeout/Chrome/watch-history.json')).toBe(false)
    expect(isYoutubeHistoryPath('__MACOSX/Takeout/YouTube and YouTube Music/history/watch-history.json')).toBe(false)
    expect(isYoutubeHtmlHistory('watch-history.html')).toBe(true)
    expect(isYoutubeHtmlHistory('index.html')).toBe(false)
  })
})

describe('loading YouTube Music', () => {
  it('reads a history file dropped by itself, with estimated hours and unknown skips', async () => {
    const result = await loadFiles([file('watch-history.json', json(HISTORY))])
    expect(result.sources).toEqual(['youtube'])
    expect(result.plays.map((p) => [p.title, p.artist, p.source])).toEqual([
      ['First', 'Lumen Kid', 'youtube'],
      ['Second', 'Marlowe Fox', 'youtube'],
      ['Third', 'Lumen Kid', 'youtube'],
    ])
    // Four minutes until the next song started
    expect(result.plays[0].msPlayed).toBe(4 * MINUTE)
    expect(result.plays.every((p) => p.skipped === null && p.shuffle === null)).toBe(true)
    expect(result.warnings).toEqual([])
  })

  it('opens only the history in a Takeout zip', async () => {
    const takeout = await zip('takeout-20241128T000000Z-001.zip', {
      'Takeout/YouTube e YouTube Music/histórico/histórico-de-visualização.json': json(HISTORY),
      'Takeout/YouTube e YouTube Music/histórico/histórico-de-pesquisa.json': json([entry(T0, 'secret search', 'x')]),
      'Takeout/arquivo_navegador.html': '<html></html>',
    })
    const result = await loadFiles([takeout])
    expect(result.plays).toHaveLength(3)
    expect(result.filesRead).toEqual(['histórico-de-visualização.json'])
    expect(result.plays.some((p) => p.title === 'secret search')).toBe(false)
  })

  it('counts the same file dropped twice once', async () => {
    const result = await loadFiles([file('watch-history.json', json(HISTORY)), file('watch-history (1).json', json(HISTORY))])
    expect(result.plays).toHaveLength(3)
  })

  it('says how to get JSON when the history is HTML', async () => {
    const result = await loadFiles([file('watch-history.html', '<html></html>')])
    expect(result.plays).toEqual([])
    expect(result.warnings[0]).toMatch(/set the history format to JSON/)
  })

  it('gives way to Spotify on a day Spotify covers, and keeps those plays for its own view', async () => {
    const spotifyRow: RawStreamRecord = {
      ts: new Date(T0 + 3 * MINUTE).toISOString(),
      platform: 'iOS',
      ms_played: 180_000,
      conn_country: 'BR',
      master_metadata_track_name: 'First',
      master_metadata_album_artist_name: 'Lumen Kid',
      master_metadata_album_album_name: 'Album',
      spotify_track_uri: 'spotify:track:first',
      episode_name: null,
      episode_show_name: null,
      spotify_episode_uri: null,
      reason_start: 'trackdone',
      reason_end: 'trackdone',
      shuffle: false,
      skipped: false,
      offline: false,
      incognito_mode: false,
    }
    const nextDay = entry(T0 + 24 * 60 * MINUTE, 'Fourth', 'Marlowe Fox - Topic')
    const result = await loadFiles([file('Streaming_History_Audio_2024.json', json([spotifyRow])), file('watch-history.json', json([nextDay, ...HISTORY]))])
    expect(result.sources).toEqual(['spotify', 'youtube'])
    expect(result.plays.map((p) => [p.title, p.source])).toEqual([
      ['First', 'spotify'],
      ['Fourth', 'youtube'],
    ])
    expect(result.overlapPlays.map((p) => p.title)).toEqual(['First', 'Second', 'Third'])
    expect(result.overlapRows).toBe(3)
    // The same song on both services is one song
    expect(result.overlapPlays[0].uri).toBe('spotify:track:first')
  })
})
