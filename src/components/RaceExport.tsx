import { useContext, useEffect, useRef, useState } from 'react'
import type { Bins, RaceData } from '../data/insights'
import { tr } from '../lib/i18n'
import { InCards } from '../lib/stage'
import { coverFor, drawCover, whenCoverFonts } from '../viz/cover'
import { makeRaceVideo, raceVideoMode } from '../viz/raceVideo'

/*
 * "Story video": renders the race as a 9:16 video on-device, then offers it to the share sheet (so it
 * can go straight to Instagram) or as a download. Rendering takes longer than a tap stays "fresh" for
 * on iPhone, so sharing is a second tap once the video is ready.
 *
 * It keeps rendering while its card is offstage (cards stay mounted), so swiping away doesn't lose it;
 * only Cancel, or new data for the race (a new year or filter remounts it), stops it.
 */

type Phase = { kind: 'idle' } | { kind: 'rendering'; progress: number } | { kind: 'done'; file: File; url: string } | { kind: 'error' }

interface Props {
  bins: Bins
  race: RaceData
  colors: Map<string, string>
  /** Told when a render starts, and when it and the video it made are put away */
  onBusy?: (busy: boolean) => void
}

export function RaceExport({ bins, race, colors, onBusy }: Props) {
  const cards = useContext(InCards)
  const [mode] = useState(raceVideoMode)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const abort = useRef<AbortController | null>(null)
  const url = phase.kind === 'done' ? phase.url : null
  // Rendering, or showing what it made: either way the race on the page waits
  const busy = phase.kind === 'rendering' || phase.kind === 'done'
  const onBusyRef = useRef(onBusy)
  useEffect(() => {
    onBusyRef.current = onBusy
  })

  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])
  useEffect(() => {
    onBusyRef.current?.(busy)
  }, [busy])

  async function render() {
    const controller = new AbortController()
    abort.current = controller
    setPhase({ kind: 'rendering', progress: 0 })
    await whenCoverFonts()
    const covers = paintCovers(race.names)
    try {
      const file = await makeRaceVideo(
        { bins, race, colors, covers },
        // A late progress report mustn't bring back a render that was cancelled
        (progress) => !controller.signal.aborted && setPhase({ kind: 'rendering', progress }),
        controller.signal,
      )
      if (!controller.signal.aborted) setPhase({ kind: 'done', file, url: URL.createObjectURL(file) })
    } catch (err) {
      if ((err as Error).name === 'AbortError' || controller.signal.aborted) return
      console.error(err)
      setPhase({ kind: 'error' })
    }
  }

  function cancel() {
    abort.current?.abort()
    setPhase({ kind: 'idle' })
  }

  function save(file: File, href: string) {
    const a = document.createElement('a')
    a.href = href
    a.download = file.name
    a.click()
  }

  async function share(file: File, href: string) {
    try {
      await navigator.share({ files: [file] })
    } catch (err) {
      const name = (err as Error).name
      if (name === 'NotAllowedError') save(file, href)
      else if (name !== 'AbortError') console.error(err)
    }
  }

  if (phase.kind === 'done') {
    const { file } = phase
    const shareable = canShareFile(file)
    if (cards) {
      // On a card the finished video takes the race's place until you close it
      return (
        <section className="race-share" aria-label={tr('Your race video', 'Seu vídeo da corrida')}>
          <video className="race-share__video" src={phase.url} autoPlay muted loop playsInline aria-label={tr('Your race as a story video', 'Sua corrida como vídeo para o story')} />
          <p className="race-share__title">{tr('Your race, ready for your story', 'Sua corrida, pronta para o seu story')}</p>
          <p className="race-share__note">{tr('Made on your phone. Nothing was uploaded.', 'Feito no seu celular. Nada foi enviado.')}</p>
          {shareable ? (
            <button type="button" className="button race-share__go" onClick={() => share(file, phase.url)} autoFocus>
              <ShareIcon />
              {tr('Share to your story', 'Compartilhar no story')}
            </button>
          ) : (
            <button type="button" className="button race-share__go" onClick={() => save(file, phase.url)} autoFocus>
              {tr('Save video', 'Salvar vídeo')}
            </button>
          )}
          <div className="race-share__more">
            {shareable && (
              <button type="button" className="race-share__link" onClick={() => save(file, phase.url)}>
                {tr('Save video', 'Salvar vídeo')}
              </button>
            )}
            <button type="button" className="race-share__link" onClick={() => setPhase({ kind: 'idle' })}>
              {tr('Close', 'Fechar')}
            </button>
          </div>
        </section>
      )
    }
    return (
      <div className="race-export race-export--done">
        <video className="race-export__video" src={phase.url} autoPlay muted loop playsInline aria-label={tr('Your race as a story video', 'Sua corrida como vídeo para o story')} />
        <div className="race-export__side">
          <p className="race-export__title">{tr('Your race, ready for your story', 'Sua corrida, pronta para o seu story')}</p>
          <p className="field__note">{tr('1080 × 1920, made on your device. Nothing is uploaded.', '1080 × 1920, feito no seu aparelho. Nada é enviado.')}</p>
          <div className="race-export__actions">
            {shareable && (
              <button type="button" className="button" onClick={() => share(file, phase.url)}>
                {tr('Share…', 'Compartilhar…')}
              </button>
            )}
            <button type="button" className="button button--ghost" onClick={() => save(file, phase.url)}>
              {tr('Save video', 'Salvar vídeo')}
            </button>
          </div>
          <button type="button" className="race-export__close" onClick={() => setPhase({ kind: 'idle' })}>
            {tr('Close', 'Fechar')}
          </button>
        </div>
      </div>
    )
  }

  if (phase.kind === 'rendering') {
    const pct = Math.round(phase.progress * 100)
    return (
      <div className="race-export race-export--busy">
        <div className="race-export__meter">
          <span className="race-export__status" aria-live="polite">
            {/* Recording plays the race through once in real time, so it needs the tab in front */}
            {mode === 'record'
              ? tr(`Recording, keep this tab open… ${pct}%`, `Gravando, deixe esta aba aberta… ${pct}%`)
              : tr(`Making your video… ${pct}%`, `Fazendo seu vídeo… ${pct}%`)}
          </span>
          <div className="race-export__progress" role="progressbar" aria-label={tr('Making your video', 'Fazendo seu vídeo')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        <button type="button" className="race-export__cancel" onClick={cancel}>
          {tr('Cancel', 'Cancelar')}
        </button>
      </div>
    )
  }

  return (
    <div className="race-export">
      {cards ? (
        <button type="button" className="button race-export__go" onClick={render} disabled={!mode}>
          <ShareIcon />
          {tr('Share to your story', 'Compartilhar no story')}
        </button>
      ) : (
        <button type="button" className="button button--ghost button--small" onClick={render} disabled={!mode}>
          {tr('Make a story video', 'Fazer vídeo para o story')}
        </button>
      )}
      {!mode && <span className="field__note">{tr('This browser can’t make videos.', 'Este navegador não consegue fazer vídeos.')}</span>}
      {phase.kind === 'error' && <span className="field__note">{tr('Couldn’t make the video in this browser.', 'Não deu para fazer o vídeo neste navegador.')}</span>}
    </div>
  )
}

/** The usual share mark: a box with an arrow leaving it */
function ShareIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 11.5V2M5.5 5.2 9 1.8l3.5 3.4" />
      <path d="M6 7.5H4.5a1.5 1.5 0 0 0-1.5 1.5v6a1.5 1.5 0 0 0 1.5 1.5h9a1.5 1.5 0 0 0 1.5-1.5V9a1.5 1.5 0 0 0-1.5-1.5H12" />
    </svg>
  )
}

/** The same covers as the page's, painted for the video. A serialized SVG can't reach the page's fonts */
function paintCovers(names: string[]) {
  const covers = new Map<string, CanvasImageSource>()
  for (const name of names) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    drawCover(ctx, coverFor(name), 0, 0, 256)
    covers.set(name, canvas)
  }
  return covers
}

function canShareFile(file: File): boolean {
  try {
    return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}
