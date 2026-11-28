import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { DropZone } from './components/DropZone'
import { DataSteps } from './components/GetYourData'
import { LanguageSwitch } from './components/LanguageSwitch'
import { isAppleArchiveName, appleFileKind } from './data/appleFiles'
import { loadFiles, loadSample } from './data/load'
import { detectLocale, isPt, LocaleContext, setLocale, tr, type Locale } from './lib/i18n'
import { TUTORIAL } from './lib/pages'
import type { LoadResult } from './types'

// The dashboard (and its charting code) only downloads once there's data to show
const Dashboard = lazy(() => import('./components/Dashboard').then((m) => ({ default: m.Dashboard })))

type State =
  | { status: 'idle' }
  | { status: 'loading'; slow: boolean }
  | { status: 'error'; message: string; warnings: string[] }
  | { status: 'ready'; result: LoadResult; isSample: boolean }

// The back of the sleeve: the same sides the dashboard is pressed in, so the page you land on reads as its tracklist.
// The Long Play opens Side A, since it starts the record from the top. A function, so it follows the language.
const sides = () => [
  {
    side: 'A',
    title: tr('Time', 'Tempo'),
    tracks: [
      [tr('The Long Play', 'O Long Play'), tr('the whole record, hands on', 'o disco inteiro, na sua mão')],
      [tr('The Record', 'O Disco'), tr('every day pressed into vinyl', 'cada dia prensado em vinil')],
      ['Eras', tr('who ruled which months', 'quem dominou cada mês')],
      [tr('The Race', 'A Corrida'), tr('your artists, racing', 'seus artistas, na disputa')],
    ],
  },
  {
    side: 'B',
    title: tr('Rhythm', 'Ritmo'),
    tracks: [
      [tr('Around the Clock', '24 Horas'), tr('your 3 AM artist', 'seu artista das 3 da manhã')],
      [tr('Love / Hate', 'Amor / Ódio'), tr('songs you can’t finish', 'músicas que você não termina')],
    ],
  },
  {
    side: 'C',
    title: tr('Taste', 'Gosto'),
    tracks: [
      [tr('Constellation', 'Constelação'), tr('your scenes, mapped', 'suas turmas, no mapa')],
      [tr('Pulse', 'Pulso'), tr('that album cover, but you', 'aquela capa de disco, só que você')],
    ],
  },
  { side: 'D', title: tr('Take it home', 'Leve para casa'), tracks: [[tr('The Poster', 'O Pôster'), tr('print it, post it', 'imprima, poste')]] },
]

/**
 * Holds the page's language. Changing it remounts the dashboard (in Page), so everything worked out from
 * the data is worked out again in the new language; what was loaded stays.
 */
export default function App() {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const detected = detectLocale()
    setLocale(detected)
    return detected
  })

  useEffect(() => {
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
    document.title = tr(
      'Spotify, Apple Music, YouTube Music & Last.fm history visualizer · My Listening Record',
      'Seu histórico do Spotify, Apple Music, YouTube Music e Last.fm em gráficos · My Listening Record',
    )
  }, [locale])

  const onLocale = (next: Locale) => {
    setLocale(next)
    setLocaleState(next)
  }

  return (
    <LocaleContext.Provider value={{ locale, onLocale }}>
      <Page locale={locale} />
    </LocaleContext.Provider>
  )
}

function Page({ locale }: { locale: Locale }) {
  const [state, setState] = useState<State>({ status: 'idle' })
  const howTo = useRef<HTMLDetailsElement>(null)

  async function load(getResult: () => Promise<LoadResult> | LoadResult, isSample: boolean) {
    setState({ status: 'loading', slow: false })
    // Let the loading state render before parsing, which can block the page briefly
    await new Promise((resolve) => setTimeout(resolve, 30))
    try {
      const result = await getResult()
      if (result.plays.length === 0) {
        setState({ status: 'error', message: tr('No listening history found in those files.', 'Nenhum histórico encontrado nesses arquivos.'), warnings: result.warnings })
      } else {
        setState({ status: 'ready', result, isSample })
        window.scrollTo(0, 0)
      }
    } catch (err) {
      setState({ status: 'error', message: `${tr('Something went wrong reading your files', 'Algo deu errado ao ler seus arquivos')}: ${String(err)}`, warnings: [] })
    }
  }

  if (state.status === 'ready') {
    return (
      <Suspense fallback={<Pressing slow={false} />}>
        {/* A new language starts the dashboard over, so its charts and words are worked out again */}
        <Dashboard key={locale} result={state.result} isSample={state.isSample} onReset={() => setState({ status: 'idle' })} />
      </Suspense>
    )
  }

  if (state.status === 'loading') return <Pressing slow={state.slow} />

  const pt = isPt()
  return (
    <div className="landing">
      <header className="landing__top">
        <span className="brand">
          My Listening Record<span className="brand__dot" aria-hidden="true" />
        </span>
        <span className="landing__tag">
          {tr('A Spotify, Apple Music, YouTube Music & Last.fm history visualizer', 'Seu histórico do Spotify, Apple Music, YouTube Music e Last.fm em gráficos')}
        </span>
        <LanguageSwitch />
      </header>

      <main className="landing__main">
        <div className="landing__copy">
          <h1 className="landing__title">{tr('One groove for every day you listened.', 'Cada dia que você ouviu, gravado num disco de vinil.')}</h1>
          <p className="landing__lede">
            {tr(
              'Drop in your Spotify, Apple Music, YouTube Music or Last.fm export and your whole history is pressed into a record.',
              'Solte o arquivo do Spotify, Apple Music, YouTube Music ou Last.fm e todo o seu histórico vira um disco.',
            )}
            {/* A phone's first screen keeps to the one sentence, so the sleeve and the demo fit on it too */}
            <span className="landing__more">
              {' '}
              {tr(
                'Your eras, your 3 AM artist, the songs you always skip, the scenes you drift between, and a poster worth sharing.',
                'Suas eras, seu artista das 3 da manhã, as músicas que você sempre pula, as turmas entre as quais você circula e um pôster que vale compartilhar.',
              )}
            </span>
          </p>

          {state.status === 'error' && (
            <div className="error" role="alert">
              <p>{state.message}</p>
              {state.warnings.length > 0 && (
                <ul>
                  {state.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Your own export is the main way in; the demo is the fallback underneath it */}
        <div className="landing__import">
          <DropZone
            onFiles={(picked) =>
              load(async () => {
                const { files, unreadable } = await picked
                // Apple's play activity is far bigger than Spotify's files, so it takes noticeably longer.
                // A zip we can't name might be either, so only files that look like Apple's say so.
                if (files.some((f) => appleFileKind(f.name) !== null || isAppleArchiveName(f.name) || /apple/i.test(f.name))) {
                  setState((s) => (s.status === 'loading' ? { ...s, slow: true } : s))
                }
                return loadFiles(files, unreadable)
              }, false)
            }
          />

          <div className="landing__demo">
            {/* The export takes days to arrive, so requesting it comes first; the demo is for the wait */}
            <span className="landing__note">
              {tr('No export yet?', 'Ainda não tem o arquivo?')}{' '}
              <a
                href="#get-your-data"
                onClick={() => {
                  if (howTo.current) howTo.current.open = true
                }}
              >
                {tr('Request it now', 'Peça agora')}
              </a>
              <span className="landing__more">
                {tr(
                  ', since it can take a few days to arrive. Or look around with made-up listening.',
                  ', porque pode levar alguns dias para chegar. Ou explore com um histórico inventado.',
                )}
              </span>
            </span>
            <button type="button" className="button button--ghost button--small" onClick={() => load(loadSample, true)}>
              <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                <path d="M7 4.5v15l12-7.5z" fill="currentColor" />
              </svg>{' '}
              {tr('Try the demo', 'Ver a demonstração')}
            </button>
          </div>

          <p className="privacy">
            <strong>{tr('Your data never leaves your device.', 'Seus dados nunca saem do seu aparelho.')}</strong>
            <span className="landing__more">
              {' '}
              {tr(
                'There’s no server. Your files are read right here in the browser, and nothing is uploaded or stored.',
                'Não há servidor. Seus arquivos são lidos aqui mesmo, no navegador, e nada é enviado nem guardado.',
              )}
            </span>
            <span className="landing__less"> {tr('No server: nothing is uploaded or stored.', 'Sem servidor: nada é enviado nem guardado.')}</span>
          </p>
        </div>
      </main>

      <section className="sleeve-back" aria-label={tr('What’s on the record', 'O que tem no disco')}>
        {sides().map(({ side, title, tracks }) => (
          <div key={side} className="sleeve-back__side">
            <h2>
              {tr('Side', 'Lado')} {side} <span>{title}</span>
            </h2>
            <ul>
              {tracks.map(([name, what]) => (
                <li key={name}>
                  <b>{name}</b>
                  <span>{what}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <details className="how-to" id="get-your-data" ref={howTo}>
        <summary>
          {tr('How to get your listening history', 'Como baixar seu histórico')}
          {/* Shown while it's still closed, so nobody expects the file today */}
          <span className="how-to__wait">
            {tr(
              'Request it now and come back when the email arrives. Apple takes up to a week, Spotify up to 30 days.',
              'Peça agora e volte quando o e-mail chegar. A Apple leva até uma semana, o Spotify até 30 dias.',
            )}
          </span>
        </summary>
        <DataSteps
          base=""
          home={pt ? 'na capa acima' : 'on the sleeve above'}
          between={
            <a className="how-to__tutorial" href={TUTORIAL[locale]}>
              <span>
                <strong>{tr('Step-by-step tutorial', 'Tutorial passo a passo')}</strong>
                {tr(
                  'Every app, plus what to do when the files arrive and how to add them from a phone.',
                  'Todos os apps, o que fazer quando os arquivos chegarem e como adicionar pelo celular.',
                )}
              </span>
              <span aria-hidden="true">→</span>
            </a>
          }
        />
        <p className="how-to__note">
          {pt ? (
            <>
              O suporte ao Apple Music é novo, e o arquivo da Apple muda entre versões. Se algo parecer errado,{' '}
              <a href="https://github.com/CarsonGodwin/on-record/issues" target="_blank" rel="noreferrer">
                avise no GitHub
              </a>{' '}
              com o que aparece em Detalhes do carregamento (lá só aparecem nomes de arquivos e contagens, nunca o que você
              ouviu).
            </>
          ) : (
            <>
              Apple Music support is new, and Apple’s export changes between versions. If something looks wrong,{' '}
              <a href="https://github.com/CarsonGodwin/on-record/issues" target="_blank" rel="noreferrer">
                report it on GitHub
              </a>{' '}
              with what Load details says (it lists file names and counts, never your listening).
            </>
          )}
        </p>
      </details>

      <p className="colophon">
        {tr('Proudly developed by Jason Mello. My Listening Record is open source.', 'Orgulhosamente desenvolvido por Jason Mello. O My Listening Record é código aberto.')}{' '}
        <a href="https://github.com/CarsonGodwin/on-record" target="_blank" rel="noreferrer">
          {tr('Star it, report a bug or support it on GitHub', 'Dê uma estrela, avise de um erro ou apoie no GitHub')}
        </a>
        .
      </p>

      <p className="disclaimer">
        {tr(
          'My Listening Record is an independent project, not affiliated with, endorsed by or sponsored by Spotify AB, Apple Inc., Google LLC or Last.fm Ltd. Spotify is a trademark of Spotify AB. Apple Music is a trademark of Apple Inc. YouTube Music is a trademark of Google LLC. Last.fm is a trademark of Last.fm Ltd.',
          'O My Listening Record é um projeto independente, sem vínculo, aprovação ou patrocínio de Spotify AB, Apple Inc., Google LLC ou Last.fm Ltd. Spotify é marca da Spotify AB. Apple Music é marca da Apple Inc. YouTube Music é marca da Google LLC. Last.fm é marca da Last.fm Ltd.',
        )}
      </p>
    </div>
  )
}

function Pressing({ slow }: { slow: boolean }) {
  return (
    <div className="pressing" role="status">
      <div className="pressing__record" aria-hidden="true" />
      <p>
        {isPt() ? (
          <>
            Prensando o seu <em>disco</em>…
          </>
        ) : (
          <>
            Pressing your <em>record</em>…
          </>
        )}
      </p>
      {slow && <p className="pressing__sub">{tr('Apple Music uploads can take a bit longer.', 'Arquivos do Apple Music podem demorar um pouco mais.')}</p>}
    </div>
  )
}
