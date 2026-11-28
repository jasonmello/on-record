import { useCallback, useContext, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { useSize } from '../lib/hooks'
import { isPt, tr } from '../lib/i18n'
import { COARSE } from '../lib/pointer'
import { SCROBBLE_RED, SERIES, SPOTIFY_GREEN } from '../lib/palette'
import { InCards, OnStage } from '../lib/stage'
import { usePanZoom } from '../lib/zoom'
import { POSTER_DESIGN_SIZES, POSTER_SIZES, renderPoster, type PosterData, type PosterDesign, type PosterPaper, type PosterSize } from '../viz/poster'
import { isLost, renderBlob, type RenderedImage } from '../viz/posterShared'
import { Segmented } from './ui'
import { useCloseOnBack } from '../lib/back'

/*
 * "Take it home": pick a design, size and background, see it live, then download
 * it or (on phones) send it straight to the share sheet. Rendered on-device.
 */

// Functions rather than constants, so the names follow the page's language
const designs = (): { value: PosterDesign; label: string }[] => [
  { value: 'deep', label: tr('Deep dive', 'Mergulho') },
  { value: 'record', label: tr('The Record', 'O Disco') },
  { value: 'sleeve', label: tr('Sleeve', 'Capa') },
  { value: 'annotated', label: tr('Annotated', 'Anotado') },
  // Archived for now (renderers kept in viz/poster.ts): macro, constellation, pulse
]

/** On a phone's card the names are short enough for one row */
const cardDesigns = (): { value: PosterDesign; label: string }[] => [
  { value: 'deep', label: tr('Deep dive', 'Mergulho') },
  { value: 'record', label: tr('Record', 'Disco') },
  { value: 'sleeve', label: tr('Sleeve', 'Capa') },
  { value: 'annotated', label: tr('Annotated', 'Anotado') },
]

/** iPhone and iPad (which calls itself a Mac): there the share sheet's "Save Image" is the way into Photos */
const IOS = COARSE && typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)

/** On phones and tablets saving goes through the share sheet, the only way a web page can reach the camera roll */
const saveLabel = () => (IOS ? tr('Save to Photos', 'Salvar em Fotos') : tr('Save or share…', 'Salvar ou compartilhar…'))

/** Every poster carries the same title */
const TITLE = 'My Listening Record'

/** Deep dive can also come out this many times bigger, so a single day's groove gets real pixels */
const ULTRA_SCALES = [4, 3, 2]

/** The full-size poster, then smaller fallbacks for phones whose canvas gives out on a big record */
const FULL_SCALES = [1, 0.75, 0.5]

const papersAll = (): { value: PosterPaper; label: string; swatch: string; deepOnly?: boolean; notDeep?: boolean }[] => [
  { value: 'midnight', label: tr('Black', 'Preto'), swatch: '#0e0d12' },
  { value: 'cream', label: tr('Cream', 'Creme'), swatch: '#efe8da', notDeep: true },
  // Only the Deep dive is drawn in glass; the other designs would just be pale gray
  {
    value: 'glass',
    label: tr('Glass', 'Vidro'),
    swatch: 'linear-gradient(135deg, #ececf0 42%, #4fe3ff 50%, #2a6dff 56%, #ff2d55 64%, #ececf0 72%)',
    deepOnly: true,
  },
  // The same: its red label and Helvetica are only drawn on the Deep dive
  { value: 'scrobble', label: 'Scrobble', swatch: `linear-gradient(135deg, #ffffff 58%, ${SCROBBLE_RED} 58%)`, deepOnly: true },
]

/** Names for the color picker's swatches, which are the chart colors in their usual order */
const ACCENT_NAMES = ['Pink', 'Teal', 'Orange', 'Green', 'Purple', 'Ochre', 'Blue', 'Lime', 'Magenta', 'Brick']
const ACCENT_NAMES_PT = ['Rosa', 'Verde-água', 'Laranja', 'Verde', 'Roxo', 'Ocre', 'Azul', 'Lima', 'Magenta', 'Tijolo']

/** A swatch's name in the page's language */
const accentName = (color: string) => {
  const i = SERIES.indexOf(color)
  return (isPt() ? ACCENT_NAMES_PT[i] : ACCENT_NAMES[i]) ?? tr('Gray', 'Cinza')
}

/** Reads as a muddy version of the Scrobble background's red, so that background doesn't offer it */
const BRICK = SERIES[ACCENT_NAMES.indexOf('Brick')]

/** Close enough to read a Deep dive's smallest text on a phone, which the full-size image over the preview stays sharp for */
const MAX_ZOOM = 6

interface PosterZoomProps {
  width: number
  height: number
  design: PosterDesign
  children: ReactNode
}

/**
 * Pinch, double tap and pan for the poster on a touch screen. At full view a finger still belongs to
 * the page or the deck, so a swipe across the poster deals the next card until you've zoomed in.
 * Its own component so a pan redraws this and not the whole studio.
 */
function PosterZoom({ width, height, design, children }: PosterZoomProps) {
  const ref = useRef<HTMLDivElement>(null)
  const { view, reset } = usePanZoom(ref, { width, height, max: MAX_ZOOM, doubleTap: true })
  const zoomed = view.s > 1.01

  // Another design has its details somewhere else, so the spot you were looking at means nothing there
  useEffect(() => {
    reset()
  }, [design, reset])

  return (
    <>
      <div ref={ref} className={zoomed ? 'studio__zoom is-zoomed' : 'studio__zoom'} data-drag={zoomed ? '' : undefined}>
        <div className="studio__zoomed" style={{ transform: zoomed ? `translate(${view.x}px, ${view.y}px) scale(${view.s})` : undefined }}>
          {children}
        </div>
      </div>
      {zoomed && (
        <button type="button" className="chip-button studio__unzoom" onClick={reset}>
          {tr('Zoom out', 'Afastar')}
        </button>
      )}
    </>
  )
}

interface Props {
  data: PosterData
  design: PosterDesign
  onDesign: (design: PosterDesign) => void
}

export function PosterStudio({ data, design, onDesign }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const box = useSize(wrapRef, { width: 420, height: 0 })
  const inCards = useContext(InCards)
  // While another card is on screen (or the Long Play is on another stop) the poster isn't drawn,
  // so a year change doesn't make every other card stutter for a picture nobody can see yet
  const stage = useContext(OnStage)
  const showing = stage === null || stage === 'poster'
  const [sheet, setSheet] = useState(false)
  useCloseOnBack(sheet, () => setSheet(false))
  const customizeRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)
  const [size, setSize] = useState<PosterSize>('post')
  const [paper, setPaper] = useState<PosterPaper>('midnight')
  // Deep dive's color: null follows the year's #1 artist, a pick stays put as the year changes
  const [accentPick, setAccentPick] = useState<string | null>(null)
  const [fontsReady, setFontsReady] = useState(false)
  // Bumped when the browser hands back a preview canvas it had dropped, so the poster is drawn again
  const [restored, setRestored] = useState(0)
  const [busy, setBusy] = useState<'download' | 'ultra' | 'share' | null>(null)
  const [canShare] = useState(supportsFileShare)
  // Safari only opens the share sheet straight after a tap, so on phones the full-size image is made ahead of time
  const readyBlob = useRef<{ key: string; data: PosterData; blob: Blob } | null>(null)
  // On touch screens that full-size image also sits over the preview, so touch and hold saves it like any photo
  const [pressImage, setPressImage] = useState<{ key: string; data: PosterData; url: string } | null>(null)
  // Ultra HD takes too long to render inside one tap, so on phones it's made first and shared with a second tap
  const [ultra, setUltra] = useState<{ key: string; data: PosterData; blob: Blob } | null>(null)
  // When the last image made for these options came out smaller than its size promises (`made`), or not at all (null)
  const [shortfall, setShortfall] = useState<{ key: string; data: PosterData; made: { width: number; height: number } | null } | null>(null)
  const mobile = COARSE && canShare

  // Some designs are drawn for one size only, so the size picker narrows to what they support
  const sizes = POSTER_DESIGN_SIZES[design] ?? (Object.keys(POSTER_SIZES) as PosterSize[])
  const activeSize = sizes.includes(size) ? size : sizes[0]
  const spec = POSTER_SIZES[activeSize]
  // A card fits the whole poster into the space it has; the page gives it a column
  const cssW = inCards
    ? Math.max(1, Math.floor(Math.min(box.width, (box.height * spec.width) / spec.height)))
    : Math.min(box.width, activeSize === 'story' ? 330 : 440)
  const cssH = (cssW * spec.height) / spec.width
  const hasUltra = design === 'deep'
  const hasAccent = design === 'deep'
  const papers = papersAll().filter((p) => (design === 'deep' ? !p.notDeep : !p.deepOnly))
  // A background one design doesn't have is kept while you look at it, which draws black meanwhile
  const activePaper = papers.some((p) => p.value === paper) ? paper : 'midnight'
  const yearAccent = data.tracklist[0]?.color ?? SERIES[0]
  // The color used until you pick one: the Scrobble background's red, the Black background's green, else your #1 artist's
  const paperRed = activePaper === 'scrobble'
  const paperGreen = activePaper === 'midnight'
  const baseAccent = paperRed ? SCROBBLE_RED : paperGreen ? SPOTIFY_GREEN : yearAccent
  const offered = paperRed || paperGreen ? SERIES.filter((color) => color !== BRICK) : SERIES
  const accents = offered.includes(baseAccent) ? offered : [baseAccent, ...offered]
  // Brick picked on Glass goes back to this background's color here, and returns when you switch back
  const pick = (paperRed || paperGreen) && accentPick === BRICK ? null : accentPick
  const activeAccent = pick ?? baseAccent
  const accent = hasAccent ? activeAccent : undefined
  // Picking the color it would use anyway goes back to following it
  const pickAccent = (color: string) => setAccentPick(color === baseAccent ? null : color)
  const fileName = `my-listening-record-${data.period.replace(/[^\d–-]+/g, '').replace('–', '-') || 'all-time'}-${design}.png`
  const optionsKey = `${design}|${activeSize}|${activePaper}|${accent ?? ''}`

  useEffect(() => {
    let live = true
    // Canvas text only uses fonts that are already loaded, so ask for every face the poster uses
    Promise.all([
      document.fonts.load('800 40px "Bricolage Grotesque Variable"'),
      document.fonts.load('600 40px "JetBrains Mono Variable"'),
      document.fonts.load('40px "Instrument Serif"'),
    ]).finally(() => live && setFontsReady(true))
    return () => {
      live = false
    }
  }, [])

  // Phones can drop a canvas's pixels when the GPU runs short; draw the poster again once it's handed back.
  // (Cancelling 'contextlost' would tell a 2D canvas not to come back, so that event is left alone.)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const back = () => setRestored((n) => n + 1)
    canvas.addEventListener('contextrestored', back)
    return () => canvas.removeEventListener('contextrestored', back)
  }, [])

  // What the preview was last drawn from, so coming back to an unchanged poster doesn't draw it again
  const drawn = useRef<unknown[]>([])
  useEffect(() => {
    if (!showing) return
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const inputs = [data, design, activePaper, accent, cssW, cssH, fontsReady, restored]
    if (inputs.every((v, i) => drawn.current[i] === v)) return
    drawn.current = inputs
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(cssW * dpr)
    canvas.height = Math.round(cssH * dpr)
    renderPoster(ctx, canvas.width, canvas.height, data, { design, paper: activePaper, accent, title: TITLE })
  }, [showing, data, design, activePaper, accent, cssW, cssH, fontsReady, restored])

  const fullSize = useCallback(
    async (scales: number[] = FULL_SCALES): Promise<Blob | null> => {
      await document.fonts.ready
      let image: RenderedImage | null = null
      try {
        image = await renderBlob(spec.width, spec.height, scales, (ctx, w, h) => renderPoster(ctx, w, h, data, { design, paper: activePaper, accent, title: TITLE }))
      } catch (err) {
        console.error(err)
      }
      // A big render can cost the preview its pixels too, in browsers that never say so
      const preview = canvasRef.current?.getContext('2d')
      if (preview && isLost(preview)) setRestored((n) => n + 1)
      // Ultra HD only promises "up to" its size, so it only owns up to not working at all
      const regular = scales === FULL_SCALES
      if (!image) setShortfall({ key: optionsKey, data, made: null })
      else if (regular) setShortfall(image.width < spec.width ? { key: optionsKey, data, made: { width: image.width, height: image.height } } : null)
      return image?.blob ?? null
    },
    [spec, data, design, activePaper, accent, optionsKey],
  )

  useEffect(() => {
    if (!(canShare || COARSE) || !fontsReady || !showing) return
    // Already made for these options (the card was left and came back)
    const ready = readyBlob.current
    if (ready && ready.key === optionsKey && ready.data === data) return
    let live = true
    const timer = setTimeout(async () => {
      const blob = await fullSize()
      if (!blob || !live) return
      readyBlob.current = { key: optionsKey, data, blob }
      if (COARSE) setPressImage({ key: optionsKey, data, url: URL.createObjectURL(blob) })
    }, 700)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [canShare, fontsReady, fullSize, optionsKey, data, showing])

  const pressUrl = pressImage?.url
  useEffect(() => {
    if (!pressUrl) return
    return () => URL.revokeObjectURL(pressUrl)
  }, [pressUrl])

  const pressReady = pressImage && pressImage.key === optionsKey && pressImage.data === data ? pressImage.url : null
  const ultraReady = ultra && ultra.key === optionsKey && ultra.data === data ? ultra.blob : null
  const ultraName = fileName.replace(/\.png$/, '-ultra.png')
  const short = shortfall && shortfall.key === optionsKey && shortfall.data === data ? shortfall : null

  function save(blob: Blob, name = fileName) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
  }

  async function download() {
    setBusy('download')
    try {
      const blob = await fullSize()
      if (blob) save(blob)
    } finally {
      setBusy(null)
    }
  }

  async function downloadUltra() {
    setBusy('ultra')
    try {
      // Let the button repaint as "Rendering…" before the long draw blocks the page
      await new Promise((resolve) => setTimeout(resolve, 50))
      const blob = await fullSize(ULTRA_SCALES)
      if (!blob) return
      if (mobile) setUltra({ key: optionsKey, data, blob })
      else save(blob, ultraName)
    } finally {
      setBusy(null)
    }
  }

  async function share() {
    const cached = readyBlob.current
    let blob = cached && cached.key === optionsKey && cached.data === data ? cached.blob : null
    if (!blob) {
      setBusy('share')
      blob = await fullSize()
      setBusy(null)
    }
    if (!blob) return
    try {
      await navigator.share({ files: [new File([blob], fileName, { type: 'image/png' })], title: TITLE })
    } catch (err) {
      const name = (err as Error).name
      // The tap "expired" while rendering: save the file instead
      if (name === 'NotAllowedError') save(blob)
      // AbortError just means the share sheet was closed
      else if (name !== 'AbortError') console.error(err)
    }
  }

  async function shareUltra(blob: Blob) {
    try {
      await navigator.share({ files: [new File([blob], ultraName, { type: 'image/png' })], title: TITLE })
    } catch (err) {
      // Closing the sheet is fine; anything else (often a file too big to hand over) falls back to a plain download
      if ((err as Error).name !== 'AbortError') save(blob, ultraName)
    }
  }

  function openSheet() {
    setSheet(true)
    // After it renders, so there's a button to land on
    requestAnimationFrame(() => doneRef.current?.focus())
  }

  function closeSheet() {
    setSheet(false)
    requestAnimationFrame(() => customizeRef.current?.focus())
  }

  const onSheetKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.stopPropagation()
    closeSheet()
  }

  // Says where the color comes from, or offers the way back to it (shorter on a phone's card)
  const accentNote = (short: boolean) =>
    pick === null ? (
      paperRed || paperGreen ? (
        short ? (
          tr('This background’s', 'A deste fundo')
        ) : paperRed ? (
          tr('Red, to go with this background', 'Vermelho, para combinar com este fundo')
        ) : (
          tr('Green, to go with this background', 'Verde, para combinar com este fundo')
        )
      ) : short ? (
        tr('Your #1 artist’s', 'A do seu artista nº 1')
      ) : (
        tr('From your #1 artist, so it changes with the year', 'Vem do seu artista nº 1, então muda com o ano')
      )
    ) : (
      <button type="button" className="studio__reset" onClick={() => setAccentPick(null)}>
        {paperRed
          ? tr('Use red', 'Usar vermelho')
          : paperGreen
            ? tr('Use green', 'Usar verde')
            : short
              ? tr('Use #1 artist’s', 'Usar a do nº 1')
              : tr('Use my #1 artist’s color', 'Usar a cor do meu artista nº 1')}
      </button>
    )
  const accentRow = (
    <div className="studio__accents" role="group" aria-label={tr('Color', 'Cor')}>
      {accents.map((color) => (
        <button
          key={color}
          type="button"
          className="studio__accent"
          aria-label={`${color === SCROBBLE_RED ? tr('Red', 'Vermelho') : color === SPOTIFY_GREEN ? tr('Spotify green', 'Verde do Spotify') : accentName(color)}${color === yearAccent ? tr(', your #1 artist’s color', ', a cor do seu artista nº 1') : ''}`}
          aria-pressed={activeAccent === color}
          onClick={() => pickAccent(color)}
        >
          <i style={{ background: color }} />
        </button>
      ))}
    </div>
  )

  const picture = (
    <>
      <canvas
        ref={canvasRef}
        className="studio__canvas"
        style={{ width: cssW, height: cssH }}
        role="img"
        aria-label={tr(`Preview of your ${design} poster`, `Prévia do seu pôster ${designs().find((d) => d.value === design)?.label ?? design}`)}
      />
      {pressReady && <img className="studio__press" src={pressReady} alt="" draggable={false} />}
    </>
  )
  const preview = (
    <div className="studio__preview" ref={wrapRef}>
      <div className="studio__poster" style={{ width: cssW, height: cssH }}>
        {COARSE ? (
          <PosterZoom width={cssW} height={cssH} design={design}>
            {picture}
          </PosterZoom>
        ) : (
          picture
        )}
      </div>
    </div>
  )

  /*
   * A phone's card: the poster as big as the card allows, a row of designs and
   * one button that hands the picture to the share sheet (or downloads it where
   * there isn't one). Size, background and Ultra HD wait in a sheet that takes
   * the controls' place, so the poster stays in view and changes as you pick.
   */
  if (inCards) {
    return (
      <div className={sheet ? 'studio studio--card is-sheet' : 'studio studio--card'}>
        {preview}
        {short && (
          <p className="studio__notice" role="status">
            {short.made
              ? tr(`This phone could only make it ${short.made.width} × ${short.made.height} px.`, `Este celular só conseguiu fazer em ${short.made.width} × ${short.made.height} px.`)
              : tr('This phone couldn’t make the image. Try again.', 'Este celular não conseguiu fazer a imagem. Tente de novo.')}
          </p>
        )}
        {sheet ? (
          <div className="studio__sheet" role="group" aria-label={tr('Customize poster', 'Personalizar pôster')} onKeyDown={onSheetKey}>
            <div className="studio__row">
              <span className="studio__label">{tr('Size', 'Tamanho')}</span>
              {sizes.length > 1 && (
                <Segmented
                  className="studio__sizes"
                  label={tr('Poster size', 'Tamanho do pôster')}
                  value={activeSize}
                  onChange={setSize}
                  options={sizes.map((key) => ({ value: key, label: `${POSTER_SIZES[key].label} ${POSTER_SIZES[key].ratio}` }))}
                />
              )}
              <span className="studio__note">
                {sizes.length > 1 ? `${spec.note}, ` : tr(`${spec.label} ${spec.ratio} only, for ${spec.note}: `, `Só ${spec.label} ${spec.ratio}, para ${spec.note}: `)}
                {spec.width} × {spec.height} px.
                {hasUltra &&
                  tr(
                    ` Ultra HD goes up to ${spec.width * ULTRA_SCALES[0]} × ${spec.height * ULTRA_SCALES[0]}.`,
                    ` O Ultra HD vai até ${spec.width * ULTRA_SCALES[0]} × ${spec.height * ULTRA_SCALES[0]}.`,
                  )}
              </span>
            </div>
            <div className="studio__row">
              <span className="studio__label">{tr('Background', 'Fundo')}</span>
              <div className="studio__papers" role="group" aria-label={tr('Background', 'Fundo')}>
                {papers.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    className="studio__paper"
                    aria-label={p.label}
                    aria-pressed={activePaper === p.value}
                    onClick={() => setPaper(p.value)}
                  >
                    <i style={{ background: p.swatch }} />
                  </button>
                ))}
                <span className="studio__paper-name" aria-hidden="true">
                  {papers.find((p) => p.value === activePaper)?.label}
                </span>
              </div>
            </div>
            {hasAccent && (
              <div className="studio__row">
                {/* The note shares the label's line, so the poster above keeps its room */}
                <div className="studio__head">
                  <span className="studio__label">{tr('Color', 'Cor')}</span>
                  <span className="studio__note">{accentNote(true)}</span>
                </div>
                {accentRow}
              </div>
            )}
            <div className="studio__bar">
              {canShare && (
                <button type="button" className="button button--ghost studio__more" onClick={download} disabled={busy !== null}>
                  {busy === 'download' ? tr('Rendering…', 'Gerando…') : tr('Download', 'Baixar')}
                </button>
              )}
              {hasUltra &&
                (ultraReady ? (
                  <button type="button" className="button button--ghost studio__more" onClick={() => shareUltra(ultraReady)}>
                    {mobile ? tr('Share Ultra HD', 'Compartilhar Ultra HD') : tr('Save Ultra HD', 'Salvar Ultra HD')}
                  </button>
                ) : (
                  <button type="button" className="button button--ghost studio__more" onClick={downloadUltra} disabled={busy !== null}>
                    {busy === 'ultra' ? tr('Rendering…', 'Gerando…') : mobile ? tr('Make Ultra HD', 'Fazer Ultra HD') : 'Ultra HD'}
                  </button>
                ))}
              <button type="button" className="button studio__done" ref={doneRef} onClick={closeSheet}>
                {tr('Done', 'Pronto')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <Segmented className="studio__designs" label={tr('Poster design', 'Modelo do pôster')} value={design} onChange={onDesign} options={cardDesigns()} />
            <div className="studio__bar">
              <button
                type="button"
                className="button button--ghost studio__customize"
                ref={customizeRef}
                onClick={openSheet}
              >
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                  <path d="M3 6h8M15 6h2M3 14h2M9 14h8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="13" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  <circle cx="7" cy="14" r="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
                </svg>
                {tr('Customize', 'Personalizar')}
              </button>
              <button type="button" className="button studio__share" onClick={canShare ? share : download} disabled={busy !== null}>
                {canShare && (
                  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">
                    <path d="M10 2.5v10M6.2 6.2 10 2.5l3.8 3.7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M6.5 9.5H5a1.5 1.5 0 0 0-1.5 1.5v5A1.5 1.5 0 0 0 5 17.5h10a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 15 9.5h-1.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  </svg>
                )}
                {busy === 'share' || busy === 'download' ? tr('Rendering…', 'Gerando…') : canShare ? tr('Share', 'Compartilhar') : tr('Download PNG', 'Baixar PNG')}
              </button>
            </div>
          </>
        )}
      </div>
    )
  }

  return (
    <div className="studio">
      {preview}

      <div className="studio__controls">
        <div className="field">
          <span className="field__label">{tr('Design', 'Modelo')}</span>
          <Segmented label={tr('Poster design', 'Modelo do pôster')} scrollable value={design} onChange={onDesign} options={designs()} />
        </div>

        <div className="field">
          <span className="field__label">{tr('Size', 'Tamanho')}</span>
          <Segmented
            label={tr('Poster size', 'Tamanho do pôster')}
            value={activeSize}
            onChange={setSize}
            options={sizes.map((key) => ({
              value: key,
              label: `${POSTER_SIZES[key].label} ${POSTER_SIZES[key].ratio}`,
            }))}
          />
          <span className="field__note">
            {spec.width} × {spec.height} px, {spec.note}
          </span>
        </div>

        <div className="field">
          <span className="field__label">{tr('Background', 'Fundo')}</span>
          <div className="swatches" role="group" aria-label={tr('Background', 'Fundo')}>
            {papers.map((p) => (
              <button key={p.value} type="button" className="swatch" aria-pressed={activePaper === p.value} onClick={() => setPaper(p.value)}>
                <i style={{ background: p.swatch }} />
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {hasAccent && (
          <div className="field">
            <span className="field__label">{tr('Color', 'Cor')}</span>
            {accentRow}
            <span className="field__note">{accentNote(false)}</span>
          </div>
        )}

        {mobile ? (
          <div className="studio__actions">
            <button type="button" className="button button--big" onClick={share} disabled={busy !== null}>
              {busy === 'share' ? tr('Rendering…', 'Gerando…') : saveLabel()}
            </button>
            <button type="button" className="button button--big button--ghost" onClick={download} disabled={busy !== null}>
              {busy === 'download' ? tr('Rendering…', 'Gerando…') : tr('↓ Download PNG', '↓ Baixar PNG')}
            </button>
          </div>
        ) : (
          <div className="studio__actions">
            <button type="button" className="button button--big" onClick={download} disabled={busy !== null}>
              {busy === 'download' ? tr('Rendering…', 'Gerando…') : tr('↓ Download PNG', '↓ Baixar PNG')}
            </button>
            {canShare && (
              <button type="button" className="button button--big button--ghost" onClick={share} disabled={busy !== null}>
                {busy === 'share' ? tr('Rendering…', 'Gerando…') : tr('Share…', 'Compartilhar…')}
              </button>
            )}
          </div>
        )}
        {short && (
          <p className="studio__notice" role="status">
            {short.made
              ? tr(
                  `This device could only make it ${short.made.width} × ${short.made.height} px, not the full ${spec.width} × ${spec.height}. A computer can make it full size.`,
                  `Este aparelho só conseguiu fazer em ${short.made.width} × ${short.made.height} px, não nos ${spec.width} × ${spec.height} completos. Um computador consegue fazer no tamanho todo.`,
                )
              : tr('This device couldn’t make the image. Try again, or make it on a computer.', 'Este aparelho não conseguiu fazer a imagem. Tente de novo, ou faça num computador.')}
          </p>
        )}
        {hasUltra && (
          <div className="studio__ultra">
            {ultraReady ? (
              <button type="button" className="button" onClick={() => shareUltra(ultraReady)}>
                {IOS ? tr('Save Ultra HD to Photos', 'Salvar Ultra HD em Fotos') : tr('Save or share Ultra HD…', 'Salvar ou compartilhar Ultra HD…')}
              </button>
            ) : (
              <button type="button" className="button button--ghost" onClick={downloadUltra} disabled={busy !== null}>
                {busy === 'ultra'
                  ? tr('Rendering… this takes a moment', 'Gerando… isso leva um tempinho')
                  : mobile
                    ? tr('Make Ultra HD', 'Fazer Ultra HD')
                    : tr('↓ Ultra HD PNG', '↓ PNG Ultra HD')}
              </button>
            )}
            <span className="field__note">
              {tr(
                `Up to ${spec.width * ULTRA_SCALES[0]} × ${spec.height * ULTRA_SCALES[0]} px. Zoom in until every groove is a single day.`,
                `Até ${spec.width * ULTRA_SCALES[0]} × ${spec.height * ULTRA_SCALES[0]} px. Dê zoom até cada sulco ser um único dia.`,
              )}
            </span>
          </div>
        )}
        <p className="hint">
          {COARSE && tr('Pinch the poster to zoom in, or touch and hold it to save it. ', 'Faça pinça no pôster para dar zoom, ou toque e segure para salvar. ')}
          {tr('Made right here on your device. Nothing is uploaded.', 'Feito aqui mesmo no seu aparelho. Nada é enviado.')}
        </p>
      </div>
    </div>
  )
}

/** True where the browser can hand an image file to the system share sheet (iPhone, Android, Safari) */
function supportsFileShare(): boolean {
  try {
    return (
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [new File([new Blob()], 'poster.png', { type: 'image/png' })] })
    )
  } catch {
    return false
  }
}
