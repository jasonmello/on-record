import type { ReactNode } from 'react'
import { siApplemusic, siLastdotfm, siSpotify, siYoutubemusic, type SimpleIcon } from 'simple-icons'
import { isPt, setLocale, tr, type Locale } from '../lib/i18n'
import { TUTORIAL } from '../lib/pages'

/*
 * How to get each app's listening data: the steps on the landing page (inside "How to get your
 * listening history") and the full tutorial page, which adds what to do once the files arrive.
 * The tutorial is prerendered with no script, once per language (vite.config.ts).
 */

/** Where each service's own guide lives, by language, from the site's root */
const GUIDES: Record<'spotify' | 'apple' | 'youtube' | 'lastfm', Record<Locale, string>> = {
  spotify: { en: 'guides/spotify-extended-streaming-history/', pt: 'pt/guias/historico-estendido-spotify/' },
  apple: { en: 'guides/apple-music-listening-history/', pt: 'pt/guias/historico-apple-music/' },
  youtube: { en: 'guides/youtube-music-history/', pt: 'pt/guias/historico-youtube-music/' },
  lastfm: { en: 'guides/lastfm-scrobbles-csv/', pt: 'pt/guias/scrobbles-lastfm-csv/' },
}


const guide = (service: keyof typeof GUIDES) => GUIDES[service][isPt() ? 'pt' : 'en']

/**
 * A service's own mark, from simple-icons (CC0), in its brand color. Bundled, since the page fetches
 * nothing; it only names the service next to its steps and never goes on a poster.
 */
function Logo({ icon, size }: { icon: SimpleIcon; size: number }) {
  return (
    <svg className="service-logo" viewBox="0 0 24 24" width={size} height={size} fill={`#${icon.hex}`} aria-hidden="true">
      <path d={icon.path} />
    </svg>
  )
}

interface Service {
  id: string
  name: string
  icon: SimpleIcon
  beta: boolean
  /** How long the export takes, in a few words for the tile */
  wait: string
  /** The same, said in full under the service's heading */
  waitFull: string
  /** What arrives */
  file: string
}

/** The four services, worked out in the page's language when DataSteps runs */
function services(): Service[] {
  return [
    {
      id: 'spotify',
      name: 'Spotify',
      icon: siSpotify,
      beta: false,
      wait: tr('Up to 30 days', 'Até 30 dias'),
      waitFull: tr('Up to 30 days, often sooner.', 'Até 30 dias, muitas vezes antes.'),
      file: '.zip',
    },
    {
      id: 'apple-music',
      name: 'Apple Music',
      icon: siApplemusic,
      beta: true,
      wait: tr('Up to a week', 'Até uma semana'),
      waitFull: tr('Up to a week.', 'Até uma semana.'),
      file: tr('.zip (1 or more)', '.zip (1 ou mais)'),
    },
    {
      id: 'youtube-music',
      name: 'YouTube Music',
      icon: siYoutubemusic,
      beta: true,
      wait: tr('Minutes to hours', 'Minutos a horas'),
      waitFull: tr('A few minutes to a few hours.', 'De alguns minutos a algumas horas.'),
      file: '.zip',
    },
    {
      id: 'lastfm',
      name: 'Last.fm',
      icon: siLastdotfm,
      beta: true,
      wait: tr('A few minutes', 'Alguns minutos'),
      waitFull: tr('A few minutes or longer, depending on how much you’ve scrobbled.', 'Alguns minutos ou mais, conforme quanto você já fez de scrobble.'),
      file: '.csv',
    },
  ]
}

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
)

interface StepsProps {
  /** The path from this page to the site's root: '' on the landing page, '../../' on the tutorial */
  base: string
  /** Where the files go: the sleeve just above on the landing page, the home page from the tutorial */
  home: ReactNode
  /** Shown between the overview and the steps, such as the landing page's link to the full tutorial */
  between?: ReactNode
}

/**
 * The four services at a glance (each one jumps to its steps), then each one's steps under its own
 * heading. Called as a function where a page sets its language just for its render (the tutorial),
 * so every word is chosen while that language holds; the pieces below only lay out what it passes them.
 */
export function DataSteps({ base, home, between }: StepsProps) {
  const pt = isPt()
  const list = services()
  const byId = new Map(list.map((s) => [s.id, s]))
  const head = (id: string) => {
    const s = byId.get(id)!
    return (
      <header className="service__head">
        <Logo icon={s.icon} size={28} />
        <div>
          <h3 id={s.id}>
            {s.name}
            {s.beta && <span className="beta">Beta</span>}
          </h3>
          <p className="service__meta">
            {s.waitFull} <span className="service__file">{s.file}</span>
          </p>
        </div>
      </header>
    )
  }
  return (
    <>
      <div className="services-box">
      <nav className="services" aria-label={tr('Apps', 'Apps')}>
        {list.map((s) => (
          <a key={s.id} className="service-tile" href={`#${s.id}`}>
            <Logo icon={s.icon} size={26} />
            <span className="service-tile__name">{s.name}</span>
            <span className="service-tile__wait">{s.wait}</span>
            <span className="service-tile__file">{s.file}</span>
          </a>
        ))}
      </nav>
      </div>
      {between}

      <section className="service" aria-labelledby="spotify">
      {head('spotify')}
      <p className="how-to__tip">
        {pt ? (
          <>
            <strong>Marque Histórico de streaming estendido</strong> (Extended streaming history), mais abaixo na página.
            Os dados da conta chegam antes, mas só cobrem o último ano e sem o detalhe que o app precisa. Pode marcar os dois.
          </>
        ) : (
          <>
            <strong>Tick Extended streaming history</strong>, further down the page. Account data arrives sooner but only
            covers the last year, without the detail this needs. You can tick both.
          </>
        )}
      </p>
      <ol>
        <li>
          {tr('Go to', 'Entre em')} <External href="https://www.spotify.com/account/privacy/">spotify.com/account/privacy</External>{' '}
          {tr('and log in.', 'e faça login.')}
        </li>
        <li>
          {pt ? (
            <>
              Marque <strong>Histórico de streaming estendido</strong> e peça.
            </>
          ) : (
            <>
              Tick <strong>Extended streaming history</strong> and request it.
            </>
          )}
        </li>
        <li>{tr('Confirm the request from the email Spotify sends you.', 'Confirme o pedido no e-mail que o Spotify manda.')}</li>
        <li>{tr('Wait for the email with the download link.', 'Espere o e-mail com o link para baixar.')}</li>
        <li>
          {tr('Add the zip file', 'Adicione o arquivo .zip')} {home}.
        </li>
      </ol>
      <p className="how-to__note">
        <a href={`${base}${guide('spotify')}`}>
          {tr('The full guide to Spotify’s Extended Streaming History', 'O guia completo do histórico estendido do Spotify')}
        </a>
      </p>

      </section>

      <section className="service" aria-labelledby="apple-music">
      {head('apple-music')}
      <p className="how-to__tip">
        {pt ? (
          <>
            <strong>Marque só Apple Media Services information</strong> (informações dos serviços de mídia da Apple). O resto
            do arquivo não é usado, e deixar de fora deixa o download pequeno. Quando a Apple pedir um tamanho de arquivo,
            escolha o maior, para vir em menos partes.
          </>
        ) : (
          <>
            <strong>Only tick Apple Media Services information.</strong> Nothing else in the export is used, and leaving it
            out keeps the download small. When Apple asks for a file size, pick the largest so it comes in fewer parts.
          </>
        )}
      </p>
      <ol>
        <li>
          {tr('Go to', 'Entre em')} <External href="https://privacy.apple.com/">privacy.apple.com</External>{' '}
          {tr('and sign in with your Apple Account.', 'e entre com a sua Conta Apple.')}
        </li>
        <li>
          {pt ? (
            <>
              Escolha <strong>Solicitar uma cópia dos seus dados</strong>, marque <strong>Apple Media Services information</strong>{' '}
              e continue.
            </>
          ) : (
            <>
              Choose <strong>Request a copy of your data</strong>, tick <strong>Apple Media Services information</strong>{' '}
              and continue.
            </>
          )}
        </li>
        <li>{tr('Pick the largest file size and complete the request.', 'Escolha o maior tamanho de arquivo e conclua o pedido.')}</li>
        <li>{tr('Wait for the email saying it’s ready.', 'Espere o e-mail avisando que está pronto.')}</li>
        <li>
          {tr(
            'Download every part (big exports come in several zips) and add them all',
            'Baixe todas as partes (arquivos grandes vêm em vários .zip) e adicione todas',
          )}{' '}
          {home}.
        </li>
      </ol>
      <p className="how-to__note">
        <a href={`${base}${guide('apple')}`}>
          {tr('The full guide to your Apple Music listening history', 'O guia completo do seu histórico do Apple Music')}
        </a>
      </p>

      </section>

      <section className="service" aria-labelledby="youtube-music">
      {head('youtube-music')}
      <p className="how-to__tip">
        {pt ? (
          <>
            <strong>Escolha JSON, não HTML.</strong> O Google salva o histórico como página da web se você não mudar, e o app
            só lê o arquivo JSON. E marque só o <strong>histórico</strong>: com os seus vídeos junto, o arquivo passa fácil de
            10 GB.
          </>
        ) : (
          <>
            <strong>Choose JSON, not HTML.</strong> Google saves your history as a web page unless you change it, and this app
            reads only the JSON file. And keep only <strong>history</strong>: with your videos in it, the download easily goes
            past 10 GB.
          </>
        )}
      </p>
      <ol>
        <li>
          {tr('Go to', 'Entre em')} <External href="https://takeout.google.com/">takeout.google.com</External>
          {pt ? (
            <>
              , escolha <strong>Desmarcar tudo</strong> e marque <strong>YouTube e YouTube Music</strong>.
            </>
          ) : (
            <>
              , choose <strong>Deselect all</strong> and tick <strong>YouTube and YouTube Music</strong>.
            </>
          )}
        </li>
        <li>
          {pt ? (
            <>
              Em <strong>Vários formatos</strong>, troque <strong>histórico</strong> para <strong>JSON</strong>.
            </>
          ) : (
            <>
              Under <strong>Multiple formats</strong>, set <strong>history</strong> to <strong>JSON</strong>.
            </>
          )}
        </li>
        <li>
          {pt ? (
            <>
              Em <strong>Todos os dados do YouTube incluídos</strong>, deixe só <strong>histórico</strong>.
            </>
          ) : (
            <>
              Under <strong>All YouTube data included</strong>, keep only <strong>history</strong>, so the download stays
              small.
            </>
          )}
        </li>
        <li>{tr('Create the export and wait for the email.', 'Crie a exportação e espere o e-mail.')}</li>
        <li>
          {tr('Add the zip', 'Adicione o .zip')} {home}.
        </li>
      </ol>
      <p className="how-to__note">
        <a href={`${base}${guide('youtube')}`}>
          {tr('The full guide to your YouTube Music history', 'O guia completo do seu histórico do YouTube Music')}
        </a>
      </p>

      </section>

      <section className="service" aria-labelledby="lastfm">
      {head('lastfm')}
      <ol>
        <li>
          {tr('Go to', 'Entre em')} <External href="https://benjaminbenben.com/lastfm-to-csv/">lastfm-to-csv</External>
          {tr(
            ', a free tool made by someone else, and type your Last.fm username.',
            ', uma ferramenta grátis feita por outra pessoa, e digite o seu usuário do Last.fm.',
          )}{' '}
          {pt ? (
            <>
              O arquivo do <External href="https://mainstream.ghan.nl/export.html">mainstream.ghan.nl</External> também funciona.
            </>
          ) : (
            <>
              The export from <External href="https://mainstream.ghan.nl/export.html">mainstream.ghan.nl</External> works too.
            </>
          )}
        </li>
        <li>
          {pt ? (
            <>
              Escolha <strong>Fetch tracks</strong> e espere aparecer <strong>finished</strong>. Salvar antes disso traz só parte
              do histórico.
            </>
          ) : (
            <>
              Choose <strong>Fetch tracks</strong> and wait until it says <strong>finished</strong>. Saving sooner gives you only
              part of your history.
            </>
          )}
        </li>
        <li>
          {pt ? (
            <>
              Escolha <strong>Save</strong> e adicione o <code>.csv</code> {home}.
            </>
          ) : (
            <>
              Choose <strong>Save</strong> and add the <code>.csv</code> {home}.
            </>
          )}
        </li>
      </ol>
      <p className="how-to__note">
        <a href={`${base}${guide('lastfm')}`}>{tr('The full guide to exporting your Last.fm scrobbles', 'O guia completo para exportar seus scrobbles do Last.fm')}</a>
      </p>
      </section>

      <p className="how-to__note">
        {tr(
          'Last.fm and YouTube Music don’t record how long a song played, so their hours are estimated. On days a Spotify or Apple Music export also covers, that export’s plays are kept in the combined view.',
          'O Last.fm e o YouTube Music não registram quanto tempo cada música tocou, então as horas deles são estimadas. Nos dias que um arquivo do Spotify ou do Apple Music também cobre, a visão de todos os apps usa os dados desse arquivo.',
        )}
      </p>
    </>
  )
}

/**
 * The tutorial page: why to ask now, each app's steps, and what to do when the email arrives (where the
 * files end up, that a zip doesn't need opening, what to do on a phone). Rendered at build time per language.
 */
function Tutorial({ locale }: { locale: Locale }) {
  // Prerendered with no script, so the language is set for this render only
  setLocale(locale)
  const pt = locale === 'pt'
  const base = '../../'
  const other = pt ? 'en' : 'pt'
  const page = (
    <div className="guide" lang={pt ? 'pt-BR' : 'en'}>
      <header className="guide__top">
        <a className="brand" href={base}>
          My Listening Record<span className="brand__dot" aria-hidden="true" />
        </a>
        <a className="landing__tag" href={`${base}${TUTORIAL[other]}`} lang={pt ? 'en' : 'pt-BR'}>
          {pt ? 'Read in English' : 'Ler em português'}
        </a>
      </header>

      <main>
        <article>
          <h1>
            {pt ? (
              <>
                Como baixar <em>todos os seus dados</em> de música
              </>
            ) : (
              <>
                How to get <em>all your listening data</em>
              </>
            )}
          </h1>
          <p className="guide__intro">
            {tr(
              'Spotify, Apple Music, YouTube Music and Last.fm will each send you a copy of everything you’ve played. It’s free, but most take days, so ask for all of them today. My Listening Record reads the files in your browser and puts them together into one record.',
              'Spotify, Apple Music, YouTube Music e Last.fm mandam uma cópia de tudo o que você ouviu. É de graça, mas a maioria leva dias, então peça todos hoje. O My Listening Record lê os arquivos no seu navegador e junta tudo num disco só.',
            )}
          </p>

          <h2>{tr('Ask for each one', 'Peça cada um')}</h2>
          {/* Called, not rendered as a component, so it runs now, while this page's language is set */}
          {DataSteps({ base, home: pt ? 'na página inicial' : 'on the home page' })}

          <h2>{tr('When the email arrives', 'Quando o e-mail chegar')}</h2>
          <ol>
            <li>
              {tr(
                'Open the link on a computer if you can. The files are big, and a computer makes them easy to find and drop.',
                'Abra o link num computador, se puder. Os arquivos são grandes, e no computador é mais fácil achar e soltar.',
              )}
            </li>
            <li>
              {pt ? (
                <>
                  O arquivo vai para a pasta <strong>Downloads</strong>. No Mac, abra o Finder e clique em Downloads; no Windows,
                  abra o Explorador de Arquivos e clique em Downloads. No Chrome, o ícone de download no canto de cima mostra onde ele
                  está.
                </>
              ) : (
                <>
                  The file goes to your <strong>Downloads</strong> folder. On a Mac, open Finder and click Downloads; on Windows,
                  open File Explorer and click Downloads. In Chrome, the download icon at the top right shows where it is.
                </>
              )}
            </li>
            <li>
              {pt ? (
                <>
                  <strong>Não precisa abrir o .zip.</strong> Solte o arquivo como ele veio. Se o seu computador já abriu sozinho
                  (o Safari faz isso), solte a pasta inteira.
                </>
              ) : (
                <>
                  <strong>You don’t need to open the .zip.</strong> Drop it as it came. If your computer already unzipped it
                  (Safari does), drop the whole folder.
                </>
              )}
            </li>
            <li>
              {tr(
                'Open My Listening Record and drop every file in at once: several apps, and every part Apple sent. They come out as one record, and you can still look at each app on its own.',
                'Abra o My Listening Record e solte todos os arquivos de uma vez: vários apps e todas as partes que a Apple mandou. Eles viram um disco só, e você ainda pode ver cada app separado.',
              )}
            </li>
          </ol>

          <h2>{tr('On a phone', 'No celular')}</h2>
          <p>
            {pt ? (
              <>
                Também funciona. No iPhone, toque no link do e-mail, baixe e escolha <strong>Salvar em Arquivos</strong>. Depois,
                no My Listening Record, toque em <strong>Escolher arquivo</strong> e pegue o .zip em Arquivos, em Downloads. No
                Android, o arquivo fica em Downloads, e o botão Escolher arquivo abre essa pasta.
              </>
            ) : (
              <>
                It works there too. On an iPhone, tap the link in the email, download it and choose <strong>Save to Files</strong>.
                Then, in My Listening Record, tap <strong>Choose file</strong> and pick the .zip from Files, under Downloads. On
                Android the file is in Downloads, and Choose file opens that folder.
              </>
            )}
          </p>

          <h2>{tr('If it doesn’t open', 'Se não abrir')}</h2>
          <ul>
            <li>
              {tr(
                'A file in iCloud, Dropbox or OneDrive has to be downloaded to the device first. If the app says it couldn’t read a file, download it there and add it again.',
                'Um arquivo no iCloud, Dropbox ou OneDrive precisa estar baixado no aparelho. Se o app disser que não conseguiu ler um arquivo, baixe-o e adicione de novo.',
              )}
            </li>
            <li>
              {tr(
                'Spotify’s basic Account data isn’t enough: the app asks for Extended streaming history.',
                'Os dados básicos da conta do Spotify não bastam: o app pede o histórico de streaming estendido.',
              )}
            </li>
            <li>
              {tr(
                'YouTube history saved as HTML can’t be read. Export it again with history set to JSON.',
                'O histórico do YouTube salvo como HTML não pode ser lido. Exporte de novo com o histórico em JSON.',
              )}
            </li>
            <li>
              {tr(
                'Files bigger than 512 MB are refused, so the page can’t freeze. A Takeout that big usually has your videos in it: export only history.',
                'Arquivos maiores que 512 MB são recusados, para a página não travar. Um Takeout desse tamanho quase sempre tem os seus vídeos: exporte só o histórico.',
              )}
            </li>
          </ul>
        </article>

        <section className="guide__start" aria-label={tr('See your history', 'Veja seu histórico')}>
          <p>
            <strong>{tr('Got your files?', 'Chegaram os arquivos?')}</strong>{' '}
            {tr(
              'My Listening Record presses every day of your listening into a vinyl record. It runs in your browser: your files are never uploaded.',
              'O My Listening Record prensa cada dia que você ouviu num disco de vinil. Ele roda no seu navegador: seus arquivos nunca são enviados.',
            )}
          </p>
          <a className="button" href={base}>
            {tr('Open My Listening Record', 'Abrir o My Listening Record')}
          </a>
        </section>
      </main>

      <p className="colophon">
        {tr('Proudly developed by Jason Mello. My Listening Record is open source.', 'Orgulhosamente desenvolvido por Jason Mello. O My Listening Record é código aberto.')}{' '}
        <a href="https://github.com/CarsonGodwin/on-record" target="_blank" rel="noreferrer">
          {tr('See the code on GitHub', 'Veja o código no GitHub')}
        </a>
        .
      </p>
    </div>
  )
  // Back to English, so a page rendered after this one in the same build starts where it expects
  setLocale('en')
  return page
}

export const GetYourDataGuide = () => <Tutorial locale="en" />
export const GetYourDataGuidePt = () => <Tutorial locale="pt" />
