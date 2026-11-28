import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Ranked } from '../data/stats'
import { formatDuration, formatNumber } from '../lib/format'
import { isPt, plural, tr } from '../lib/i18n'
import { LAUNCH_KEY } from '../lib/keys'
import { COARSE, PHONE } from '../lib/pointer'
import { matches } from '../lib/search'
import { arrow, hover, NO_SELECTION, settle, span, stretchTo } from '../lib/selection'
import { Modal, YearsControl, type YearsProps } from './Panels'
import type { Track } from './TrackMenu'

/*
 * The ⌘K launcher: one search box over the commands, the tracklist and the
 * years, with pages stacked under it: the artists, where picking one hides
 * or unhides them, the years to leave out, Help and About. Escape steps back up to the main list before it
 * closes. Focus stays in the box; the arrow keys move a highlight through the
 * results. In the artist lists, Shift with the arrows (or a Shift-click)
 * stretches the highlight over a run of artists, and Enter acts on them all.
 */

export type LauncherMode = 'root' | 'artists' | 'years' | 'help' | 'about'

interface Item {
  key: string
  group: string
  label: string
  /** Shown on the right: a track number, an artist's hours */
  hint?: string
  /** A line under the label saying what the row is about */
  note?: string
  /** A keyboard shortcut shown beside the hint */
  shortcut?: string
  /** Extra words that should find this item */
  terms?: string
  /** Artists have none: picking them goes through the selection */
  run?: () => void
  /** A switch in place of the hint: the row flips it without closing the launcher */
  toggle?: boolean
  /** The "all matches" row: every artist the search finds, past the ones listed too */
  names?: string[]
}

/** Thousands of artists would make a slow list; a search narrows it anyway */
const MAX_ARTISTS = 60

/** ⌘ on Apple keyboards, Ctrl everywhere else, as LAUNCH_KEY writes it */
const MOD = LAUNCH_KEY.startsWith('⌘') ? '⌘' : 'Ctrl '

const SOURCE = 'https://github.com/CarsonGodwin/on-record'
const FORK = 'https://github.com/jasonmello/on-record'

interface Props extends YearsProps {
  mode: LauncherMode | null
  onMode: (mode: LauncherMode | null) => void
  tracks: Track[]
  sides: Record<string, string>
  years: number[]
  year: number | null
  /** Whether podcasts and audiobooks are left out, its switch is in the Commands */
  musicOnly: boolean
  /** Every music artist, hidden ones too, most-listened first */
  artists: Ranked[]
  hidden: ReadonlySet<string>
  onJump: (id: string) => void
  onYear: (year: number | null) => void
  /** Returns false when hiding them would leave nothing to show */
  onHide: (artists: string[]) => boolean
  onUnhide: (artists: string[]) => void
  onMusicOnly: (on: boolean) => void
  /** False when there's nothing to leave out, or no music to keep: the row is left off */
  canToggleMusicOnly: boolean
  /** Whether Last.fm's repeated scrobbles are counted */
  allScrobbles: boolean
  /** How many there are. With none the row is left off, so it only shows for Last.fm. */
  repeatScrobbles: number
  onAllScrobbles: (on: boolean) => void
  onReset: () => void
}

/**
 * What picking these artists does: when they're all hidden it unhides them, otherwise it hides the
 * ones still showing, so a selection that's partly hidden ends up all hidden.
 */
function toggle(names: string[], hidden: ReadonlySet<string>): { verb: 'Hide' | 'Unhide'; going: string[] } {
  const showing = names.filter((n) => !hidden.has(n))
  return showing.length === 0 ? { verb: 'Unhide', going: names } : { verb: 'Hide', going: showing }
}

/** A page's title, in the page's language */
function title(mode: LauncherMode): string {
  switch (mode) {
    case 'root':
      return tr('Launcher', 'Menu')
    case 'artists':
      return tr('Hide artists', 'Ocultar artistas')
    case 'years':
      return tr('Adjust years', 'Ajustar anos')
    case 'help':
      return tr('Help', 'Ajuda')
    case 'about':
      return tr('About My Listening Record', 'Sobre o My Listening Record')
  }
}

/** "Hide" or "Unhide" as a word for the page */
function verbWord(verb: 'Hide' | 'Unhide', lower = false): string {
  const word = verb === 'Hide' ? tr('Hide', 'Ocultar') : tr('Unhide', 'Mostrar')
  return lower ? word.toLowerCase() : word
}

export function Launcher(props: Props) {
  const { mode, onMode } = props
  return (
    <Modal
      open={mode !== null}
      // Escape (and the backdrop) step back up to the main list first
      onClose={() => onMode(mode === 'root' ? null : 'root')}
      onGone={() => onMode(null)}
      label={mode ? title(mode) : tr('Launcher', 'Menu')}
      className="modal--launcher"
    >
      {/* Keyed by mode, so each opening and each switch starts a fresh search */}
      {mode === 'help' || mode === 'about' ? (
        <LauncherPage key={mode} mode={mode} onBack={() => onMode('root')} />
      ) : mode === 'years' ? (
        <YearsPage key={mode} yearCounts={props.yearCounts} range={props.range} onRange={props.onRange} onBack={() => onMode('root')} />
      ) : (
        mode && <LauncherBody key={mode} {...props} mode={mode} />
      )}
    </Modal>
  )
}

function LauncherBody({
  mode,
  onMode,
  tracks,
  sides,
  years,
  year,
  range,
  musicOnly,
  artists,
  hidden,
  onJump,
  onYear,
  onHide,
  onUnhide,
  onMusicOnly,
  canToggleMusicOnly,
  allScrobbles,
  repeatScrobbles,
  onAllScrobbles,
  onReset,
}: Props & { mode: 'root' | 'artists' }) {
  const [query, setQuery] = useState('')
  const [sel, setSel] = useState(NO_SELECTION)
  // What the last hide or unhide did. It goes once you type or move on, so the selection count can show.
  const [note, setNote] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  // On a touch screen the search waits for a tap: focus in it brings the keyboard up over the list every
  // time the launcher opens. The title (only read out, never seen) takes focus instead. On the first opening
  // the dialog isn't open yet and its own focusing does this; switching pages, this effect does.
  useEffect(() => {
    if (COARSE) titleRef.current?.focus()
  }, [])
  const listing = mode !== 'root'

  const items = useMemo<Item[]>(() => {
    if (mode !== 'root') {
      const found = artists.filter((a) => matches(query, a.label))
      // Past the cap only the hidden ones stay listed, so everything you've hidden is there to unhide
      const listed: Item[] = found
        .filter((a, i) => i < MAX_ARTISTS || hidden.has(a.label))
        .map((a) => ({ key: `artist:${a.label}`, group: tr('Artists', 'Artistas'), label: a.label, hint: formatDuration(a.ms) }))
      const q = query.trim()
      // Only for a search: there it's on top from the first keystroke, so it never pushes the artists down mid-click
      if (found.length < 2 || q === '') return listed
      const all: Item = {
        key: 'all',
        group: tr('Every match', 'Todos os resultados'),
        label: tr(
          `${toggle(found.map((a) => a.label), hidden).verb} all ${found.length} matching “${q}”`,
          `${verbWord(toggle(found.map((a) => a.label), hidden).verb)} os ${found.length} que batem com “${q}”`,
        ),
        hint: formatDuration(found.reduce((sum, a) => sum + a.ms, 0)),
        names: found.map((a) => a.label),
      }
      return [all, ...listed]
    }
    const all: Item[] = [
      ...(canToggleMusicOnly
        ? [
            {
              key: 'podcasts',
              group: tr('Commands', 'Comandos'),
              label: tr('Include podcasts and audiobooks?', 'Incluir podcasts e audiolivros?'),
              toggle: !musicOnly,
              terms: tr('music only spoken', 'só música falado'),
              run: () => onMusicOnly(!musicOnly),
            },
          ]
        : []),
      ...(repeatScrobbles > 0
        ? [
            {
              key: 'scrobbles',
              group: tr('Commands', 'Comandos'),
              label: tr('Show all scrobbles?', 'Mostrar todos os scrobbles?'),
              // Load details isn't on the phone deck, so the reason has to be here as well
              note: tr(
                `${formatNumber(repeatScrobbles)} repeats of a song in the same minute are ${allScrobbles ? 'counted' : 'left out'}. Most are probably the same scrobbles sent again.`,
                `${plural(repeatScrobbles, '', '', 'repetição', 'repetições')} da mesma música no mesmo minuto ${allScrobbles ? (repeatScrobbles === 1 ? 'está contada' : 'estão contadas') : repeatScrobbles === 1 ? 'ficou de fora' : 'ficaram de fora'}. A maioria deve ser os mesmos scrobbles enviados de novo.`,
              ),
              toggle: allScrobbles,
              terms: tr('last.fm lastfm repeats duplicates same minute', 'last.fm lastfm repetições duplicados mesmo minuto'),
              run: () => onAllScrobbles(!allScrobbles),
            },
          ]
        : []),
      {
        key: 'artists',
        group: tr('Commands', 'Comandos'),
        label: tr('Hide Artists…', 'Ocultar artistas…'),
        hint: hidden.size > 0 ? tr(`${hidden.size} hidden`, `${hidden.size} ${hidden.size === 1 ? 'oculto' : 'ocultos'}`) : undefined,
        terms: tr('exclude remove filter unhide show restore manage', 'excluir remover filtrar mostrar restaurar gerenciar'),
        run: () => onMode('artists'),
      },
      {
        key: 'years',
        group: tr('Commands', 'Comandos'),
        label: tr('Adjust Years…', 'Ajustar anos…'),
        hint: range ? (range[0] === range[1] ? String(range[0]) : `${range[0]}–${range[1]}`) : undefined,
        terms: tr('range gap leave out exclude trim remove slider timeframe period', 'intervalo lacuna deixar de fora excluir cortar remover período'),
        run: () => onMode('years'),
      },
      {
        key: 'help',
        group: tr('Commands', 'Comandos'),
        label: tr('Help', 'Ajuda'),
        hint: tr('Getting your data, keys', 'Como pegar seus dados, atalhos'),
        terms: tr('spotify apple music export download', 'spotify apple music exportação baixar arquivo'),
        run: () => onMode('help'),
      },
      { key: 'about', group: tr('Commands', 'Comandos'), label: tr('About', 'Sobre'), hint: tr('Source, license, credits', 'Código, licença, créditos'), run: () => onMode('about') },
      {
        key: 'reset',
        group: tr('Commands', 'Comandos'),
        label: tr('Clear Data', 'Limpar dados'),
        hint: tr('Back to the start', 'Voltar ao início'),
        terms: tr('new load reset export file zip drop open', 'novos dados carregar arquivo zip abrir'),
        run: onReset,
      },
      ...tracks.map((t, i) => ({
        key: `track:${t.id}`,
        group: tr('Go to…', 'Ir para…'),
        label: t.title,
        hint: t.num,
        shortcut: i < 9 && !COARSE ? `${MOD}${i + 1}` : undefined,
        terms: `${t.num} ${tr('side', 'lado')} ${t.num[0]} ${sides[t.num[0]] ?? ''}`,
        run: () => onJump(t.id),
      })),
      ...[null, ...years].map((y) => ({
        key: `year:${y ?? 'all'}`,
        group: tr('Years', 'Anos'),
        label: y === null ? tr('All time', 'Todo o período') : String(y),
        hint: y === year ? tr('Showing', 'Mostrando') : undefined,
        terms: tr('year period', 'ano período'),
        run: () => onYear(y),
      })),
    ]
    // The hint beside a command finds it too: "podcast" finds the switch, "license" finds About
    return all.filter((item) => matches(query, `${item.label} ${item.hint ?? ''} ${item.terms ?? ''}`))
  }, [mode, query, artists, hidden, tracks, sides, years, year, range, musicOnly, canToggleMusicOnly, onMusicOnly, allScrobbles, repeatScrobbles, onAllScrobbles, onReset, onMode, onJump, onYear])

  const firstPick = items[0]?.names ? 1 : 0
  const { current, from, to } = span(sel, items.length, firstPick)
  // A Shift selection is a run of artists; the "all matches" row isn't one of them
  const picked = listing ? items.slice(from, to + 1).filter((item) => !item.names) : []

  /** The search stays, so the next match for the same word is right there */
  function act(names: string[]) {
    const { verb, going } = toggle(names, hidden)
    const what = going.length === 1 ? going[0] : tr(`${going.length} artists`, `${going.length} artistas`)
    // The page works its charts out again once, when the launcher closes, rather than after every pick
    if (verb === 'Unhide') {
      onUnhide(going)
      setNote(tr(`Unhid ${what}. The charts update when you close this.`, `Você voltou a mostrar ${what}. Os gráficos se atualizam quando você fechar isto.`))
    } else
      setNote(
        onHide(going)
          ? tr(`Hid ${what}. The charts update when you close this.`, `Você ocultou ${what}. Os gráficos se atualizam quando você fechar isto.`)
          : tr(`Can’t hide ${what}: at least one artist has to stay`, `Não dá para ocultar ${what}: pelo menos um artista precisa ficar`),
      )
    setSel(settle(sel, items.length, firstPick))
    // Not on a touch screen, where that would bring the keyboard back over the list
    if (!COARSE) inputRef.current?.focus()
  }

  /** Runs a row; in the artist lists, a row inside the selection acts on the whole selection */
  function pick(i: number) {
    const item = items[i]
    if (!item) return
    if (item.names) act(item.names)
    else if (listing) act(picked.length > 1 && i >= from && i <= to ? picked.map((p) => p.label) : [item.label])
    else item.run?.()
  }

  // Keep the highlighted row in view as the arrow keys move it
  useEffect(() => {
    listRef.current?.querySelector('.is-active')?.scrollIntoView({ block: 'nearest' })
  }, [current, items])

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // Enter and the arrows belong to the input method while it's composing (Japanese, Chinese, …)
    if (e.nativeEvent.isComposing) return
    // ⌘1–⌘9 go straight to the first nine tracks
    if (mode === 'root' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && /^[1-9]$/.test(e.key)) {
      const track = tracks[Number(e.key) - 1]
      if (!track) return
      e.preventDefault()
      onJump(track.id)
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      // With Shift (in the artist lists) the selection stretches along instead of the highlight moving
      setSel(arrow(sel, items.length, firstPick, e.key === 'ArrowDown' ? 1 : -1, e.shiftKey && listing))
      setNote(null)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      pick(current)
    } else if (e.key === 'Backspace' && query === '' && listing) {
      e.preventDefault()
      onMode('root')
    }
  }

  return (
    <>
      {/* First in the dialog, so its opening never lands in the search on the way */}
      <h2 className="sr-only" ref={titleRef} tabIndex={-1} data-autofocus={COARSE || undefined}>
        {title(mode)}
      </h2>
      <div className="launcher__search">
        {listing && (
          <button type="button" className="chip-button" onClick={() => onMode('root')}>
            ← {tr('Back', 'Voltar')}
          </button>
        )}
        <input
          ref={inputRef}
          className="launcher__input"
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls="launcher-list"
          aria-activedescendant={items[current] ? `launcher-${items[current].key}` : undefined}
          aria-label={listing ? tr('Search your artists', 'Buscar seus artistas') : tr('Search sections, years and commands', 'Buscar seções, anos e comandos')}
          placeholder={
            listing
              ? tr('Search your artists…', 'Buscar seus artistas…')
              : PHONE
                ? tr('Jump to…', 'Ir para…')
                : tr('Jump to a section or year, or run a command…', 'Vá para uma seção ou ano, ou rode um comando…')
          }
          autoComplete="off"
          spellCheck={false}
          autoFocus={!COARSE}
          data-autofocus={!COARSE || undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setSel(NO_SELECTION)
            setNote(null)
          }}
          onKeyDown={onKeyDown}
        />
      </div>

      <ul className="launcher__list" id="launcher-list" role="listbox" aria-multiselectable={listing || undefined} ref={listRef}>
        {items.length === 0 && (
          <li className="launcher__empty">{listing && query === '' ? tr('There are no music artists to hide.', 'Não há artistas de música para ocultar.') : tr(`Nothing matches “${query}”`, `Nada bate com “${query}”`)}</li>
        )}
        {items.map((item, i) => {
          const header = item.group !== items[i - 1]?.group ? item.group : null
          const inPick = listing && picked.length > 1 && i >= from && i <= to && !item.names
          const isHidden = listing && !item.names && hidden.has(item.label)
          return (
            <li key={item.key} role="presentation">
              {header && <p className="launcher__group">{header}</p>}
              <div
                id={`launcher-${item.key}`}
                role="option"
                aria-selected={i === current || inPick}
                aria-checked={item.toggle}
                className={`launcher__item${i === current ? ' is-active' : ''}${isHidden ? ' is-hidden' : ''}`}
                // Focus (and so the arrows and Enter) stays in the search box, and a Shift-click doesn't select text
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => setSel((s) => hover(s, i))}
                onClick={(e) => {
                  if (!e.shiftKey || !listing || item.names) return pick(i)
                  setSel(stretchTo(sel, items.length, firstPick, i))
                  setNote(null)
                }}
              >
                <span className="launcher__label">{item.label}</span>
                {isHidden && <span className="launcher__tag">{tr('Hidden', 'Oculto')}</span>}
                {item.toggle !== undefined && (
                  <span className="switch launcher__switch" aria-hidden="true">
                    <input type="checkbox" checked={item.toggle} tabIndex={-1} readOnly />
                    <span className="switch__track" />
                  </span>
                )}
                {item.hint && <span className="launcher__hint">{item.hint}</span>}
                {item.shortcut && <kbd className="launcher__shortcut">{item.shortcut}</kbd>}
                {item.note && <span className="launcher__note">{item.note}</span>}
              </div>
            </li>
          )
        })}
      </ul>

      <footer className="launcher__foot">
        {note ? (
          <span className="launcher__note" role="status">
            {note}
          </span>
        ) : picked.length > 1 ? (
          <span className="launcher__note">
            {tr(
              `${picked.length} selected. Press Enter to ${toggle(picked.map((p) => p.label), hidden).verb.toLowerCase()} them all.`,
              `${picked.length} selecionados. Aperte Enter para ${verbWord(toggle(picked.map((p) => p.label), hidden).verb, true)} todos.`,
            )}
          </span>
        ) : listing ? (
          <span>
            {artists.length > MAX_ARTISTS && query === ''
              ? tr(`Top ${MAX_ARTISTS} of ${artists.length}. Type to find the rest. `, `Os ${MAX_ARTISTS} primeiros de ${artists.length}. Digite para achar o resto. `)
              : ''}
            {hidden.size > 0 ? tr(`${hidden.size} hidden. `, `${hidden.size} ${hidden.size === 1 ? 'oculto' : 'ocultos'}. `) : ''}
            {COARSE
              ? tr('Tap an artist to hide or unhide them.', 'Toque em um artista para ocultar ou mostrar.')
              : tr('Press Enter to hide or unhide. Hold Shift + ↑ ↓ to select several.', 'Aperte Enter para ocultar ou mostrar. Segure Shift + ↑ ↓ para escolher vários.')}
          </span>
        ) : COARSE ? (
          <span>{tr('Tap a row to pick it, or tap outside to close.', 'Toque em uma linha para escolher, ou fora para fechar.')}</span>
        ) : (
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {tr('to move,', 'para mover,')} <kbd>↵</kbd> {tr('to pick,', 'para escolher,')} <kbd>Esc</kbd> {tr('to close', 'para fechar')}
          </span>
        )}
      </footer>
    </>
  )
}

/** Adjust Years: the slider that leaves out years, with the way back on top */
function YearsPage({ onBack, ...slider }: YearsProps & { onBack: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => titleRef.current?.focus(), [])
  return (
    <>
      <div className="launcher__search">
        <button type="button" className="chip-button" onClick={onBack}>
          ← {tr('Back', 'Voltar')}
        </button>
        <h2 className="launcher__title" ref={titleRef} tabIndex={-1} data-autofocus>
          {title('years')}
        </h2>
      </div>

      <div className="launcher__page">
        <YearsControl {...slider} />
      </div>

      {!COARSE && (
        <footer className="launcher__foot">
          <span>
            <kbd>←</kbd> <kbd>→</kbd> {tr('to move a year,', 'para mudar um ano,')} <kbd>Esc</kbd> {tr('to go back', 'para voltar')}
          </span>
        </footer>
      )}
    </>
  )
}

/** Help and About: something to read, with the way back on top */
function LauncherPage({ mode, onBack }: { mode: 'help' | 'about'; onBack: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  // Reached from the main list, the dialog is already open, so its own focusing doesn't run
  useEffect(() => titleRef.current?.focus(), [])
  return (
    <>
      <div className="launcher__search">
        <button type="button" className="chip-button" onClick={onBack}>
          ← {tr('Back', 'Voltar')}
        </button>
        <h2 className="launcher__title" ref={titleRef} tabIndex={-1} data-autofocus>
          {title(mode)}
        </h2>
      </div>

      <div className="launcher__page">
        {mode === 'help' ? (
          <>
            {isPt() ? (
              <>
                <h3>Como pegar seus dados do Spotify</h3>
                <ol>
                  <li>
                    Acesse{' '}
                    <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
                      spotify.com/account/privacy
                    </a>{' '}
                    e peça o <strong>Histórico de streaming estendido</strong>.
                  </li>
                  <li>Confirme o e-mail e espere o link para baixar (até 30 dias).</li>
                  <li>Solte o .zip na capa do disco.</li>
                </ol>

                <h3>
                  Como pegar seus dados do Apple Music <span className="beta">Beta</span>
                </h3>
                <ol>
                  <li>
                    Acesse{' '}
                    <a href="https://privacy.apple.com/" target="_blank" rel="noreferrer">
                      privacy.apple.com
                    </a>{' '}
                    e peça uma cópia das suas <strong>informações dos Serviços de Mídia da Apple</strong>.
                  </li>
                  <li>Espere o e-mail avisando que está pronto (até uma semana).</li>
                  <li>Solte todas as partes do arquivo na capa do disco.</li>
                </ol>
              </>
            ) : (
              <>
                <h3>Getting your Spotify data</h3>
                <ol>
                  <li>
                    Go to{' '}
                    <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
                      spotify.com/account/privacy
                    </a>{' '}
                    and request <strong>Extended streaming history</strong>.
                  </li>
                  <li>Confirm the email, then wait for the download link (up to 30 days).</li>
                  <li>Drop the .zip onto the record sleeve.</li>
                </ol>

                <h3>
                  Getting your Apple Music data <span className="beta">Beta</span>
                </h3>
                <ol>
                  <li>
                    Go to{' '}
                    <a href="https://privacy.apple.com/" target="_blank" rel="noreferrer">
                      privacy.apple.com
                    </a>{' '}
                    and request a copy of your <strong>Apple Media Services information</strong>.
                  </li>
                  <li>Wait for the email saying it’s ready (up to a week).</li>
                  <li>Drop every part of the download onto the record sleeve.</li>
                </ol>
              </>
            )}

            {!COARSE && (
              <>
            <h3>{tr('Keyboard', 'Teclado')}</h3>
            <dl className="help__keys">
              <dt>
                <kbd>{LAUNCH_KEY}</kbd>
              </dt>
              <dd>{tr('Open or close the launcher', 'Abrir ou fechar o menu')}</dd>
              <dt>
                <kbd>{MOD}1</kbd>–<kbd>{MOD}9</kbd>
              </dt>
              <dd>{tr('In the launcher, go straight to a section', 'No menu, ir direto para uma seção')}</dd>
              <dt>
                <kbd>↑</kbd> <kbd>↓</kbd> <kbd>↵</kbd>
              </dt>
              <dd>{tr('Move through a list and pick', 'Andar por uma lista e escolher')}</dd>
              <dt>
                <kbd>Shift</kbd> + <kbd>↑</kbd> <kbd>↓</kbd>
              </dt>
              <dd>{tr('Select several artists to hide or unhide at once', 'Escolher vários artistas para ocultar ou mostrar de uma vez')}</dd>
              <dt>
                <kbd>Esc</kbd>
              </dt>
              <dd>{tr('Back to the main list, then close', 'Voltar à lista principal, depois fechar')}</dd>
              <dt>
                <kbd>←</kbd> <kbd>→</kbd>
              </dt>
              <dd>{tr('Step through The Long Play', 'Avançar pelo Long Play')}</dd>
            </dl>
              </>
            )}
          </>
        ) : (
          <>
            <p>
              {tr('My Listening Record was created by', 'O My Listening Record foi criado por')}{' '}
              <a href="https://github.com/CarsonGodwin" target="_blank" rel="noreferrer">
                Carson Godwin
              </a>
              {tr('. YouTube Music, the filters and the Portuguese version are by ', '. O YouTube Music, os filtros e a versão em português são de ')}
              <a href="https://github.com/jasonmello" target="_blank" rel="noreferrer">
                Jason Mello
              </a>
              .
            </p>
            <h3>{tr('Source code', 'Código-fonte')}</h3>
            <p>
              <a href={FORK} target="_blank" rel="noreferrer">
                github.com/jasonmello/on-record
              </a>
              {tr(', based on ', ', baseado em ')}
              <a href={SOURCE} target="_blank" rel="noreferrer">
                github.com/CarsonGodwin/on-record
              </a>
            </p>
            <h3>{tr('License', 'Licença')}</h3>
            <p>
              {tr('The original app is under the ', 'O app original está sob a licença ')}
              <a href={`${FORK}/blob/main/LICENSE-MIT`} target="_blank" rel="noreferrer">
                MIT
              </a>
              {tr(", and Jason Mello's additions under the ", '; o que Jason Mello acrescentou, sob a ')}
              <a href={`${FORK}/blob/main/LICENSE-POLYFORM-STRICT.md`} target="_blank" rel="noreferrer">
                PolyForm Strict 1.0.0
              </a>
              {tr(
                '. The bundled fonts (Bricolage Grotesque, Instrument Serif, JetBrains Mono) are under the SIL Open Font License 1.1.',
                '. As fontes incluídas (Bricolage Grotesque, Instrument Serif, JetBrains Mono) estão sob a SIL Open Font License 1.1.',
              )}
            </p>
          </>
        )}
      </div>

      {!COARSE && (
        <footer className="launcher__foot">
          <span>
            <kbd>Esc</kbd> {tr('to go back', 'para voltar')}
          </span>
        </footer>
      )}
    </>
  )
}
