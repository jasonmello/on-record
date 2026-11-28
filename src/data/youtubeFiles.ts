/*
 * Which files in a Google Takeout hold YouTube Music history. Kept apart from data/youtube.ts, which
 * does the parsing, so the loader can recognise them without downloading the parser, as
 * data/appleFiles.ts does for Apple Music.
 *
 * A Takeout can hold much more than history (search history, comments, subscriptions), so inside a
 * zip or a dropped folder only these names are ever opened. Takeout names the file in the account's
 * language, hence the list.
 */

/** Takeout's name for the history file, by language. Compared after nameKey. */
const FILE_NAMES = new Set(
  [
    'watch-history.json',
    'histórico-de-visualização.json',
    'historial-de-reproducciones.json',
    'historique-des-vidéos-regardées.json',
    'wiedergabeverlauf.json',
    'cronologia-visualizzazioni.json',
    'kijkgeschiedenis.json',
  ].map(nameKey),
)

/** A history file as the account's language names it, inside a YouTube folder of a Takeout zip or dropped folder */
export function isYoutubeHistoryPath(path: string): boolean {
  if (path.includes('__MACOSX/')) return false
  const parts = path.split('/')
  const name = parts[parts.length - 1]
  if (name.startsWith('.') || !FILE_NAMES.has(nameKey(name))) return false
  // A file dropped by itself has no folder; inside a zip or folder it has to be YouTube's
  return parts.length === 1 || parts.slice(0, -1).some((p) => /youtube/i.test(p))
}

/** The history saved as HTML, Takeout's default, which this app doesn't read */
export function isYoutubeHtmlHistory(path: string): boolean {
  const name = path.split('/').pop() ?? ''
  return /\.html?$/i.test(name) && FILE_NAMES.has(nameKey(name.replace(/\.html?$/i, '.json')))
}

/** Case, Unicode forms (a zip made on a Mac decomposes accents) and spaces don't count in a file name */
function nameKey(name: string): string {
  return name.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
}
