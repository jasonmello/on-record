import type { ReactNode } from 'react'

/*
 * The guides and the 404 page. They're rendered to HTML at build time (see vite.config.ts) and
 * ship with no script: they're for search engines and for people waiting on their export, and
 * every link out of them leads back to the app.
 */

const SPOTIFY = 'guides/spotify-extended-streaming-history/'
const APPLE = 'guides/apple-music-listening-history/'
const LASTFM = 'guides/lastfm-scrobbles-csv/'
const YOUTUBE = 'guides/youtube-music-history/'
const GET_DATA = 'guides/get-your-data/'

const SPOTIFY_PT = 'pt/guias/historico-estendido-spotify/'
const APPLE_PT = 'pt/guias/historico-apple-music/'
const LASTFM_PT = 'pt/guias/scrobbles-lastfm-csv/'
const YOUTUBE_PT = 'pt/guias/historico-youtube-music/'
const GET_DATA_PT = 'pt/como-baixar-seus-dados/'

/** A guide's links are relative to its own folder, so the built site still works below a sub-path */
const FROM_GUIDE = '../../'
/** The Portuguese guides sit one folder deeper (pt/guias/<slug>/) */
const FROM_PT_GUIDE = '../../../'

type Lang = 'en' | 'pt'

function GuidePage({ home, lang, children }: { home: string; lang: Lang; children: ReactNode }) {
  const pt = lang === 'pt'
  return (
    <div className="guide">
      <header className="guide__top">
        <a className="brand" href={home}>
          My Listening Record<span className="brand__dot" aria-hidden="true" />
        </a>
        <span className="landing__tag">
          {pt
            ? 'Visualizador do histórico do Spotify, Apple Music, YouTube Music e Last.fm'
            : 'A Spotify, Apple Music, YouTube Music & Last.fm history visualizer'}
        </span>
      </header>

      <main>{children}</main>

      {pt ? (
        <>
          <p className="colophon">
            Orgulhosamente desenvolvido por Jason Mello. O My Listening Record tem código aberto.{' '}
            <a href="https://github.com/CarsonGodwin/on-record" target="_blank" rel="noreferrer">
              Veja o código no GitHub
            </a>
            .
          </p>
          <p className="disclaimer">
            O My Listening Record é um projeto independente, sem vínculo, apoio ou patrocínio de Spotify AB, Apple Inc., Google LLC ou Last.fm Ltd.
            Spotify é uma marca da Spotify AB. Apple Music é uma marca da Apple Inc. YouTube Music é uma marca da Google LLC. Last.fm é uma marca da Last.fm Ltd.
          </p>
        </>
      ) : (
        <>
          <p className="colophon">
            Proudly developed by Jason Mello. My Listening Record is open source.{' '}
            <a href="https://github.com/CarsonGodwin/on-record" target="_blank" rel="noreferrer">
              See the code on GitHub
            </a>
            .
          </p>
          <p className="disclaimer">
            My Listening Record is an independent project, not affiliated with, endorsed by or sponsored by Spotify AB, Apple Inc., Google LLC or Last.fm Ltd.
            Spotify is a trademark of Spotify AB. Apple Music is a trademark of Apple Inc. YouTube Music is a trademark of Google LLC. Last.fm is a trademark of Last.fm Ltd.
          </p>
        </>
      )}
    </div>
  )
}

/** Where every guide ends: the app, and the promise that the file stays put */
function Start({ children, lang, shows }: { children: ReactNode; lang: Lang; shows?: string }) {
  if (lang === 'pt') {
    const list = shows ?? 'suas eras, seu artista das 3 da manhã, as músicas que você sempre pula e um pôster para compartilhar'

    return (
      <section className="guide__start" aria-label="Veja seu histórico">
        <p>
          <strong>{children}</strong> O My Listening Record prensa cada dia dele em um disco de vinil, com {list}. Ele roda no seu navegador: o
          arquivo nunca é enviado.
        </p>
        <a className="button" href={FROM_PT_GUIDE}>
          Abrir o My Listening Record
        </a>
      </section>
    )
  }
  const list = shows ?? 'your eras, your 3 AM artist, the songs you always skip and a poster to share'
  return (
    <section className="guide__start" aria-label="See your history">
      <p>
        <strong>{children}</strong> My Listening Record presses every day of it into a vinyl record, with {list}. It runs in your browser: the file is never
        uploaded.
      </p>
      <a className="button" href={FROM_GUIDE}>
        Open My Listening Record
      </a>
    </section>
  )
}

/** The other-language version of a guide, at the top of the article */
function OtherLanguage({ lang, href }: { lang: Lang; href: string }) {
  return lang === 'en' ? (
    <p>
      <a href={href} hrefLang="pt-BR" lang="pt-BR">
        Ler em português
      </a>
    </p>
  ) : (
    <p>
      <a href={href} hrefLang="en" lang="en">
        Read in English
      </a>
    </p>
  )
}

/** The combined tutorial, for people with more than one app */
function AllYourData({ lang }: { lang: Lang }) {
  return lang === 'en' ? (
    <p>
      Use more than one app? See <a href={`${FROM_GUIDE}${GET_DATA}`}>How to get all your listening data</a>.
    </p>
  ) : (
    <p>
      Usa mais de um app? Veja <a href={`${FROM_PT_GUIDE}${GET_DATA_PT}`}>Como baixar todos os seus dados</a>.
    </p>
  )
}

export function SpotifyGuide() {
  return (
    <GuidePage home={FROM_GUIDE} lang="en">
      <article>
        <OtherLanguage lang="en" href={`${FROM_GUIDE}${SPOTIFY_PT}`} />
        <h1>
          How to get your Spotify <em>Extended Streaming History</em>
        </h1>
        <p className="guide__intro">
          Spotify keeps a record of every song, podcast and audiobook you’ve played since you opened your account. Wrapped
          shows you one year of it. The Extended Streaming History export gives you all of it, and anyone can request it
          for free.
        </p>
        <AllYourData lang="en" />

        <h2>Request it</h2>
        <ol>
          <li>
            Go to{' '}
            <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
              spotify.com/account/privacy
            </a>{' '}
            and log in.
          </li>
          <li>
            Scroll down to the download section and tick <strong>Extended streaming history</strong>. You can tick Account
            data as well, but it isn’t the one you want.
          </li>
          <li>Request the data, then confirm the request from the email Spotify sends you.</li>
          <li>Wait for a second email with the download link, and download the zip before the link expires.</li>
        </ol>

        <h2>How long it takes</h2>
        <p>
          Spotify says up to 30 days, and it’s often sooner. Request it now and come back when the email arrives. In the
          meantime you can{' '}
          <a href={FROM_GUIDE}>try My Listening Record with made-up listening</a>.
        </p>

        <h2>Extended streaming history or Account data?</h2>
        <p>
          Spotify offers two exports with listening in them, and they’re easy to mix up. <strong>Account data</strong>{' '}
          arrives within a few days, but its streaming history only covers the past year and only says what played, when
          and for how long. Its files are called <code>StreamingHistory_music_0.json</code>.
        </p>
        <p>
          <strong>Extended streaming history</strong> covers the whole life of your account, and for every stream it also
          says why it started and ended (so you can tell a skip from a song played to the end), whether shuffle was on,
          the album, and the device. That’s the detail eras, skip rates and listening clocks need, so My Listening Record
          only reads this one.
        </p>

        <h2>What’s in the export</h2>
        <p>
          The zip holds a folder called <code>Spotify Extended Streaming History</code> with a readme and a run of JSON
          files named by year, like <code>Streaming_History_Audio_2019-2021_0.json</code>. Some exports also hold{' '}
          <code>Streaming_History_Video</code> files for videos. Each row of the audio files is one stream:
        </p>
        <ul>
          <li>
            when it stopped playing (<code>ts</code>, in UTC) and how long it played (<code>ms_played</code>)
          </li>
          <li>the track, artist and album, or the podcast episode and show, or the audiobook and chapter</li>
          <li>
            why it started and ended (<code>reason_start</code>, <code>reason_end</code>) and whether it was{' '}
            <code>skipped</code>
          </li>
          <li>
            whether <code>shuffle</code>, <code>offline</code> or <code>incognito_mode</code> were on
          </li>
          <li>the platform it played on and the country you were in</li>
        </ul>
        <p>
          It also holds your IP address and device details for every stream. My Listening Record never copies those, and
          nothing in the file leaves your device.
        </p>

        <h2>See it</h2>
        <p>
          Drop the zip onto the record sleeve on the{' '}
          <a href={FROM_GUIDE}>home page</a>. There’s no need to unzip it first. If you switched from Apple Music, drop{' '}
          <a href={`${FROM_GUIDE}${APPLE}`}>your Apple Music export</a> in with it and you’ll get one timeline.
        </p>
      </article>

      <Start lang="en">Got your zip?</Start>
    </GuidePage>
  )
}

export function AppleGuide() {
  return (
    <GuidePage home={FROM_GUIDE} lang="en">
      <article>
        <OtherLanguage lang="en" href={`${FROM_GUIDE}${APPLE_PT}`} />
        <h1>
          How to see your <em>Apple Music listening history</em>
        </h1>
        <p className="guide__intro">
          Apple Music Replay shows your top songs and artists a year at a time. For every play since you started, ask
          Apple for a copy of your data. It’s free, and it takes a few clicks.
        </p>
        <AllYourData lang="en" />

        <h2>Request it</h2>
        <ol>
          <li>
            Go to{' '}
            <a href="https://privacy.apple.com/" target="_blank" rel="noreferrer">
              privacy.apple.com
            </a>{' '}
            and sign in with your Apple Account.
          </li>
          <li>
            Choose <strong>Request a copy of your data</strong>.
          </li>
          <li>
            Tick <strong>Apple Media Services information</strong> and nothing else, then continue. The rest of the export
            isn’t about music, and leaving it out keeps the download small.
          </li>
          <li>When Apple asks for a file size, pick the largest, so the export comes in fewer parts.</li>
          <li>Complete the request and wait for the email saying it’s ready.</li>
        </ol>

        <h2>How long it takes</h2>
        <p>
          Apple says up to a week. While you wait, you can{' '}
          <a href={FROM_GUIDE}>try My Listening Record with made-up listening</a>.
        </p>

        <h2>Download every part</h2>
        <p>
          Big exports come as several zips. Download all of them: your plays can be spread across the parts. Inside is
          another zip, <code>Apple_Media_Services.zip</code>, and inside that are the Apple Music files.
        </p>

        <h2>What’s in the export</h2>
        <p>Five files hold your Apple Music history:</p>
        <ul>
          <li>
            <code>Apple Music Play Activity.csv</code>: one row for each time something played, with when it started and
            ended, how long it played, the song and album, why it stopped (finished, skipped, paused), the device, and on
            newer rows whether shuffle was on
          </li>
          <li>
            <code>Apple Music - Play History Daily Tracks.csv</code>, <code>Apple Music - Recently Played Tracks.csv</code>{' '}
            and <code>Apple Music - Track Play History.csv</code>: shorter histories that name each song as “Artist -
            Title”
          </li>
          <li>
            <code>Apple Music Library Tracks.json</code>: the songs in your library, with their artist and album
          </li>
        </ul>
        <p>
          The rest of the export holds things like purchases and Apple Pay activity. My Listening Record opens only the
          files above, and nothing in them leaves your device.
        </p>

        <h2>What to expect</h2>
        <p>Apple’s export records less than Spotify’s, so a few things work differently:</p>
        <ul>
          <li>
            The play activity doesn’t name the artist. My Listening Record finds it by matching the song in the other files,
            and counts any songs it can’t match.
          </li>
          <li>
            Apple writes a new row whenever you pause or seek. Parts of the same song close together are joined back into
            one play.
          </li>
          <li>Podcasts aren’t in Apple Music’s export, and older plays don’t say whether shuffle was on.</li>
        </ul>

        <h2>See it</h2>
        <p>
          Drop every zip onto the record sleeve on the <a href={FROM_GUIDE}>home page</a>. The folder they unzip to, or the
          Apple Music files on their own, work too. If you switched from Spotify, drop{' '}
          <a href={`${FROM_GUIDE}${SPOTIFY}`}>your Spotify export</a> in with it and you’ll get one timeline.
        </p>
      </article>

      <Start lang="en">Got your export?</Start>
    </GuidePage>
  )
}

export function LastfmGuide() {
  return (
    <GuidePage home={FROM_GUIDE} lang="en">
      <article>
        <OtherLanguage lang="en" href={`${FROM_GUIDE}${LASTFM_PT}`} />
        <h1>
          How to export your <em>Last.fm scrobbles</em> to a CSV
        </h1>
        <p className="guide__intro">
          Last.fm has a record of every song you’ve scrobbled. A free tool called lastfm-to-csv saves all of it as one file.
          It only needs your username, and it takes a few minutes or longer, depending on how much you’ve scrobbled.
        </p>
        <AllYourData lang="en" />

        <h2>Save it</h2>
        <ol>
          <li>
            In your Last.fm privacy settings, make sure <strong>Hide recent listening information</strong> is off. The tool
            can’t read your scrobbles while it’s on.
          </li>
          <li>
            Go to{' '}
            <a href="https://benjaminbenben.com/lastfm-to-csv/" target="_blank" rel="noreferrer">
              lastfm-to-csv
            </a>
            , type your Last.fm username and choose <strong>Fetch tracks</strong>.
          </li>
          <li>
            Keep the tab open until it says <strong>finished</strong>.
          </li>
          <li>
            Choose <strong>Save</strong>. The file is named after your username, like <code>yourname.csv</code>.
          </li>
        </ol>
        <p>
          lastfm-to-csv is made by someone else, not by My Listening Record. It never asks for your password, because it
          reads the listening your Last.fm profile already shows.
        </p>

        <h2>Check you got all of it</h2>
        <p>
          Save works while the tool is still fetching, and that gives you only part of your history. If a red{' '}
          <strong>errors</strong> label appears, 200 scrobbles are missing for each error. Fetch again, and if the errors come
          back, open <strong>Settings</strong> on that page and set a request delay.
        </p>
        <p>
          To check the file, compare the scrobble count on your Last.fm profile with Total listening in the Liner Notes of
          your record, with All time picked. They should be close, though repeats of a song in the same minute stay out
          until you turn on Show all scrobbles. A row count that’s an exact multiple of 200 is a sign the last page never
          arrived.
        </p>

        <h2>What’s in the file</h2>
        <p>Each row is one scrobble, with four columns and no header:</p>
        <ul>
          <li>the artist</li>
          <li>the album, which can be empty</li>
          <li>the track</li>
          <li>
            when it started, to the minute and in UTC, like <code>06 Nov 2026, 20:57</code>
          </li>
        </ul>
        <p>
          Another tool’s CSV works too, as long as it has the same columns in the same order. So does an export with a header
          row naming <code>uts</code> or <code>utc_time</code>, <code>artist</code>, <code>album</code> and <code>track</code>,
          like the one from{' '}
          <a href="https://mainstream.ghan.nl/export.html" target="_blank" rel="noreferrer">
            mainstream.ghan.nl
          </a>
          . Its other columns, such as MusicBrainz ids, are left out.
        </p>

        <h2>What to expect</h2>
        <p>Last.fm records what started and when, and nothing else, so a few things work differently:</p>
        <ul>
          <li>
            Hours are estimates. My Listening Record works out each song’s length from the time between scrobbles, and says
            so on the page.
          </li>
          <li>Skips aren’t recorded, so Love / Hate and skip rates stay off rather than showing a made-up number.</li>
          <li>Shuffle and devices aren’t recorded either, and neither are podcasts.</li>
        </ul>

        <h2>See it</h2>
        <p>
          Drop the <code>.csv</code> onto the record sleeve on the <a href={FROM_GUIDE}>home page</a>. Don’t put it in a zip or
          a folder: those are only searched for Spotify, Apple Music and YouTube Music files. If you also have{' '}
          <a href={`${FROM_GUIDE}${SPOTIFY}`}>your Spotify export</a> or{' '}
          <a href={`${FROM_GUIDE}${APPLE}`}>your Apple Music export</a>, drop them in with it. On any day they cover, their
          plays replace Last.fm’s, because they record more.
        </p>
      </article>

      <Start lang="en" shows="your eras, your 3 AM artist and a poster to share">Got your CSV?</Start>
    </GuidePage>
  )
}

export function YoutubeMusicGuide() {
  return (
    <GuidePage home={FROM_GUIDE} lang="en">
      <article>
        <OtherLanguage lang="en" href={`${FROM_GUIDE}${YOUTUBE_PT}`} />
        <h1>
          How to get your <em>YouTube Music history</em>
        </h1>
        <p className="guide__intro">
          Google keeps a list of every song you’ve played on YouTube Music, and Google Takeout lets you download it. It
          takes a few minutes to a few hours, and one setting matters: the file has to be JSON.
        </p>
        <AllYourData lang="en" />

        <h2>Request it</h2>
        <ol>
          <li>
            Go to{' '}
            <a href="https://takeout.google.com/" target="_blank" rel="noreferrer">
              takeout.google.com
            </a>{' '}
            and sign in with the Google account you use for YouTube Music.
          </li>
          <li>
            Choose <strong>Deselect all</strong>, then tick <strong>YouTube and YouTube Music</strong> near the bottom.
          </li>
          <li>
            Choose <strong>Multiple formats</strong> and set <strong>history</strong> to <strong>JSON</strong>. Google
            picks HTML unless you change it, and the HTML page can’t be read.
          </li>
          <li>
            Choose <strong>All YouTube data included</strong> and keep only <strong>history</strong>. Your videos and
            other data would make the download far bigger and aren’t used.
          </li>
          <li>
            Choose <strong>Next step</strong>, keep <strong>Export once</strong> and <strong>.zip</strong>, and create
            the export.
          </li>
          <li>Wait for the email from Google, then download the zip.</li>
        </ol>

        <h2>What’s in the file</h2>
        <p>
          The zip holds a folder named after YouTube with your watch history inside, named in your account’s language
          (<code>watch-history.json</code> in English, <code>histórico-de-visualização.json</code> in Portuguese). It
          lists everything you played on YouTube and YouTube Music:
        </p>
        <ul>
          <li>the song, from the video’s title</li>
          <li>the artist, from the channel (an artist’s “- Topic” channel gives just the artist)</li>
          <li>when it started, to the second</li>
        </ul>
        <p>Only YouTube Music plays are used. Plain YouTube videos and ads are left out, and nothing else in the zip is opened.</p>

        <h2>What to expect</h2>
        <p>YouTube Music records what started and when, and nothing else, so a few things work differently:</p>
        <ul>
          <li>
            Hours are estimates. My Listening Record works out each song’s length from the time until the next one
            started, and says so on the page.
          </li>
          <li>Skips aren’t recorded, so Love / Hate and skip rates stay off rather than showing a made-up number.</li>
          <li>Albums, shuffle and devices aren’t recorded either.</li>
          <li>A video that’s since been removed has no title left, so it’s counted in Load details and left out.</li>
        </ul>

        <h2>See it</h2>
        <p>
          Drop the zip, or the JSON file on its own, onto the record sleeve on the <a href={FROM_GUIDE}>home page</a>. If you
          also have <a href={`${FROM_GUIDE}${SPOTIFY}`}>your Spotify export</a>,{' '}
          <a href={`${FROM_GUIDE}${APPLE}`}>your Apple Music export</a> or{' '}
          <a href={`${FROM_GUIDE}${LASTFM}`}>your Last.fm scrobbles</a>, drop them in with it: the record shows them together,
          and the app picker shows each one on its own. On a day Spotify or Apple Music covers, the combined view keeps their
          plays, because they record how long each song really played.
        </p>
      </article>

      <Start lang="en" shows="your eras, your 3 AM artist and a poster to share">Got your Takeout?</Start>
    </GuidePage>
  )
}

export function SpotifyGuidePt() {
  return (
    <GuidePage home={FROM_PT_GUIDE} lang="pt">
      <article>
        <OtherLanguage lang="pt" href={`${FROM_PT_GUIDE}${SPOTIFY}`} />
        <h1>
          Como baixar seu <em>histórico de streaming estendido</em> do Spotify
        </h1>
        <p className="guide__intro">
          O Spotify guarda um registro de cada música, podcast e audiolivro que você ouviu desde que criou a conta. O Wrapped
          mostra um ano disso. O arquivo do histórico de streaming estendido traz tudo, e qualquer pessoa pode pedir de graça.
        </p>
        <AllYourData lang="pt" />

        <h2>Peça o arquivo</h2>
        <ol>
          <li>
            Acesse{' '}
            <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noreferrer">
              spotify.com/account/privacy
            </a>{' '}
            e entre na sua conta.
          </li>
          <li>
            Role até a parte de download e marque <strong>Histórico de streaming estendido</strong> (Extended streaming
            history). Você também pode marcar Dados da conta (Account data), mas não é esse que você quer.
          </li>
          <li>Peça os dados e confirme o pedido no e-mail que o Spotify enviar.</li>
          <li>Espere um segundo e-mail com o link e baixe o zip antes que o link expire.</li>
        </ol>

        <h2>Quanto tempo leva</h2>
        <p>
          O Spotify diz que leva até 30 dias, e muitas vezes chega antes. Peça agora e volte quando o e-mail chegar. Enquanto
          isso, você pode <a href={FROM_PT_GUIDE}>testar o My Listening Record com audições inventadas</a>.
        </p>

        <h2>Histórico de streaming estendido ou Dados da conta?</h2>
        <p>
          O Spotify oferece dois arquivos com o que você ouviu, e é fácil confundir os dois. <strong>Dados da conta</strong>{' '}
          chega em poucos dias, mas o histórico de streaming dele cobre só o último ano e diz apenas o que tocou, quando e por
          quanto tempo. Os arquivos dele se chamam <code>StreamingHistory_music_0.json</code>.
        </p>
        <p>
          <strong>Histórico de streaming estendido</strong> cobre toda a vida da sua conta e, para cada reprodução, também diz
          por que ela começou e terminou (assim dá para separar uma música pulada de uma ouvida até o fim), se o modo aleatório
          estava ligado, o álbum e o aparelho. As eras, as taxas de músicas puladas e os relógios de audição precisam desse
          detalhe, por isso o My Listening Record só lê esse arquivo.
        </p>

        <h2>O que vem no arquivo</h2>
        <p>
          O zip traz uma pasta chamada <code>Spotify Extended Streaming History</code> com um leia-me e uma série de arquivos
          JSON nomeados por ano, como <code>Streaming_History_Audio_2019-2021_0.json</code>. Alguns também trazem arquivos{' '}
          <code>Streaming_History_Video</code>, com vídeos. Cada linha dos arquivos de áudio é uma reprodução:
        </p>
        <ul>
          <li>
            quando parou de tocar (<code>ts</code>, em UTC) e por quanto tempo tocou (<code>ms_played</code>)
          </li>
          <li>a faixa, o artista e o álbum, ou o episódio e o programa do podcast, ou o audiolivro e o capítulo</li>
          <li>
            por que começou e terminou (<code>reason_start</code>, <code>reason_end</code>) e se foi pulada (
            <code>skipped</code>)
          </li>
          <li>
            se <code>shuffle</code>, <code>offline</code> ou <code>incognito_mode</code> estavam ligados
          </li>
          <li>a plataforma em que tocou e o país onde você estava</li>
        </ul>
        <p>
          Ele também traz seu endereço IP e os dados do aparelho em cada reprodução. O My Listening Record nunca copia esses
          dados, e nada do arquivo sai do seu aparelho.
        </p>

        <h2>Veja tudo</h2>
        <p>
          Solte o zip na capa do disco na <a href={FROM_PT_GUIDE}>página inicial</a>. Não precisa descompactar antes. Se você
          veio do Apple Music, solte <a href="../historico-apple-music/">seu arquivo do Apple Music</a> junto e terá
          uma linha do tempo só.
        </p>
      </article>

      <Start lang="pt">Já tem seu zip?</Start>
    </GuidePage>
  )
}

export function AppleGuidePt() {
  return (
    <GuidePage home={FROM_PT_GUIDE} lang="pt">
      <article>
        <OtherLanguage lang="pt" href={`${FROM_PT_GUIDE}${APPLE}`} />
        <h1>
          Como ver seu <em>histórico do Apple Music</em>
        </h1>
        <p className="guide__intro">
          O Apple Music Replay mostra suas músicas e artistas mais ouvidos ano a ano. Para ver cada reprodução desde o começo,
          peça à Apple uma cópia dos seus dados. É de graça e leva poucos cliques.
        </p>
        <AllYourData lang="pt" />

        <h2>Peça o arquivo</h2>
        <ol>
          <li>
            Acesse{' '}
            <a href="https://privacy.apple.com/" target="_blank" rel="noreferrer">
              privacy.apple.com
            </a>{' '}
            e entre com sua Conta Apple.
          </li>
          <li>
            Escolha <strong>Solicitar uma cópia dos seus dados</strong> (Request a copy of your data).
          </li>
          <li>
            Marque <strong>Apple Media Services information</strong> e mais nada, depois continue. O resto do arquivo não é
            sobre música, e deixar isso de fora mantém o download pequeno.
          </li>
          <li>Quando a Apple pedir um tamanho de arquivo, escolha o maior, para o arquivo vir em menos partes.</li>
          <li>Conclua o pedido e espere o e-mail avisando que está pronto.</li>
        </ol>

        <h2>Quanto tempo leva</h2>
        <p>
          A Apple diz que leva até uma semana. Enquanto espera, você pode{' '}
          <a href={FROM_PT_GUIDE}>testar o My Listening Record com audições inventadas</a>.
        </p>

        <h2>Baixe todas as partes</h2>
        <p>
          Arquivos grandes vêm em vários zips. Baixe todos: suas reproduções podem estar espalhadas pelas partes. Dentro deles
          há outro zip, <code>Apple_Media_Services.zip</code>, e dentro dele estão os arquivos do Apple Music.
        </p>

        <h2>O que vem no arquivo</h2>
        <p>Cinco arquivos guardam seu histórico do Apple Music:</p>
        <ul>
          <li>
            <code>Apple Music Play Activity.csv</code>: uma linha para cada vez que algo tocou, com quando começou e terminou,
            por quanto tempo tocou, a música e o álbum, por que parou (terminou, foi pulada, foi pausada), o aparelho e, nas
            linhas mais novas, se o modo aleatório estava ligado
          </li>
          <li>
            <code>Apple Music - Play History Daily Tracks.csv</code>, <code>Apple Music - Recently Played Tracks.csv</code>{' '}
            e <code>Apple Music - Track Play History.csv</code>: históricos mais curtos que dão o nome de cada música como
            “Artista - Título”
          </li>
          <li>
            <code>Apple Music Library Tracks.json</code>: as músicas da sua biblioteca, com o artista e o álbum
          </li>
        </ul>
        <p>
          O resto do arquivo guarda coisas como compras e atividade do Apple Pay. O My Listening Record abre só os arquivos
          acima, e nada neles sai do seu aparelho.
        </p>

        <h2>O que esperar</h2>
        <p>O arquivo da Apple registra menos que o do Spotify, então algumas coisas funcionam de outro jeito:</p>
        <ul>
          <li>
            A atividade de reprodução não diz o artista. O My Listening Record descobre comparando a música com os outros
            arquivos e conta as músicas que não consegue encontrar.
          </li>
          <li>
            A Apple grava uma linha nova sempre que você pausa ou avança a música. Partes da mesma música tocadas perto umas
            das outras voltam a ser uma reprodução só.
          </li>
          <li>Podcasts não vêm no arquivo do Apple Music, e as reproduções mais antigas não dizem se o modo aleatório estava ligado.</li>
        </ul>

        <h2>Veja tudo</h2>
        <p>
          Solte todos os zips na capa do disco na <a href={FROM_PT_GUIDE}>página inicial</a>. A pasta que sai deles
          descompactados, ou só os arquivos do Apple Music, também funcionam. Se você veio do Spotify, solte{' '}
          <a href="../historico-estendido-spotify/">seu arquivo do Spotify</a> junto e terá uma linha do tempo só.
        </p>
      </article>

      <Start lang="pt">Já tem seu arquivo?</Start>
    </GuidePage>
  )
}

export function LastfmGuidePt() {
  return (
    <GuidePage home={FROM_PT_GUIDE} lang="pt">
      <article>
        <OtherLanguage lang="pt" href={`${FROM_PT_GUIDE}${LASTFM}`} />
        <h1>
          Como exportar seus <em>scrobbles do Last.fm</em> para CSV
        </h1>
        <p className="guide__intro">
          O Last.fm tem um registro de cada música que você já scrobblou. Uma ferramenta grátis chamada lastfm-to-csv salva
          tudo em um arquivo só. Ela só precisa do seu nome de usuário e leva alguns minutos, ou mais, dependendo de quanto
          você já scrobblou.
        </p>
        <AllYourData lang="pt" />

        <h2>Salve o arquivo</h2>
        <ol>
          <li>
            Nas configurações de privacidade do Last.fm, confira se <strong>Hide recent listening information</strong> está
            desligado. A ferramenta não consegue ler seus scrobbles enquanto essa opção estiver ligada.
          </li>
          <li>
            Acesse o{' '}
            <a href="https://benjaminbenben.com/lastfm-to-csv/" target="_blank" rel="noreferrer">
              lastfm-to-csv
            </a>
            , digite seu nome de usuário do Last.fm e escolha <strong>Fetch tracks</strong>.
          </li>
          <li>
            Deixe a aba aberta até aparecer <strong>finished</strong>.
          </li>
          <li>
            Escolha <strong>Save</strong>. O arquivo leva o nome do seu usuário, como <code>seunome.csv</code>.
          </li>
        </ol>
        <p>
          O lastfm-to-csv é feito por outra pessoa, não pelo My Listening Record. Ele nunca pede sua senha, porque lê o que seu
          perfil do Last.fm já mostra.
        </p>

        <h2>Confira se veio tudo</h2>
        <p>
          O botão Save funciona enquanto a ferramenta ainda está buscando, e aí você fica só com parte do histórico. Se aparecer
          um aviso vermelho de <strong>errors</strong>, faltam 200 scrobbles para cada erro. Busque de novo e, se os erros
          voltarem, abra <strong>Settings</strong> nessa página e defina um intervalo entre os pedidos (request delay).
        </p>
        <p>
          Para conferir o arquivo, compare o número de scrobbles no seu perfil do Last.fm com o total de reproduções no Encarte
          do seu disco, com Todo o período escolhido. Os dois devem ficar próximos, mas repetições de uma música no mesmo minuto
          ficam de fora até você ligar Mostrar todos os scrobbles. Um número de linhas que seja múltiplo exato de 200 é sinal de
          que a última página nunca chegou.
        </p>

        <h2>O que vem no arquivo</h2>
        <p>Cada linha é um scrobble, com quatro colunas e sem cabeçalho:</p>
        <ul>
          <li>o artista</li>
          <li>o álbum, que pode estar vazio</li>
          <li>a faixa</li>
          <li>
            quando começou, até o minuto e em UTC, como <code>06 Nov 2026, 20:57</code>
          </li>
        </ul>
        <p>
          O CSV de outra ferramenta também funciona, desde que tenha as mesmas colunas na mesma ordem. Também funciona um
          arquivo com uma linha de cabeçalho com <code>uts</code> ou <code>utc_time</code>, <code>artist</code>,{' '}
          <code>album</code> e <code>track</code>, como o do{' '}
          <a href="https://mainstream.ghan.nl/export.html" target="_blank" rel="noreferrer">
            mainstream.ghan.nl
          </a>
          . As outras colunas dele, como os ids do MusicBrainz, ficam de fora.
        </p>

        <h2>O que esperar</h2>
        <p>O Last.fm registra o que começou a tocar e quando, e nada mais, então algumas coisas funcionam de outro jeito:</p>
        <ul>
          <li>
            As horas são estimadas. O My Listening Record calcula a duração de cada música pelo tempo entre os scrobbles, e
            avisa isso na página.
          </li>
          <li>
            Músicas puladas não são registradas, então Amor / Ódio e as taxas de músicas puladas ficam desligados em vez de
            mostrar um número inventado.
          </li>
          <li>Modo aleatório e aparelhos também não são registrados, nem podcasts.</li>
        </ul>

        <h2>Veja tudo</h2>
        <p>
          Solte o <code>.csv</code> na capa do disco na <a href={FROM_PT_GUIDE}>página inicial</a>. Não coloque dentro de um
          zip nem de uma pasta: neles o app só procura arquivos do Spotify, Apple Music e YouTube Music. Se você também tiver{' '}
          <a href="../historico-estendido-spotify/">seu arquivo do Spotify</a> ou{' '}
          <a href="../historico-apple-music/">seu arquivo do Apple Music</a>, solte junto. Nos dias que eles cobrem, as
          reproduções deles substituem as do Last.fm, porque registram mais.
        </p>
      </article>

      <Start lang="pt" shows="suas eras, seu artista das 3 da manhã e um pôster para compartilhar">
        Já tem seu CSV?
      </Start>
    </GuidePage>
  )
}

export function YoutubeMusicGuidePt() {
  return (
    <GuidePage home={FROM_PT_GUIDE} lang="pt">
      <article>
        <OtherLanguage lang="pt" href={`${FROM_PT_GUIDE}${YOUTUBE}`} />
        <h1>
          Como baixar seu <em>histórico do YouTube Music</em>
        </h1>
        <p className="guide__intro">
          O Google guarda uma lista de cada música que você ouviu no YouTube Music, e o Google Takeout deixa você baixar essa
          lista. Leva de alguns minutos a algumas horas, e uma configuração importa: o arquivo tem que ser JSON.
        </p>
        <AllYourData lang="pt" />

        <h2>Peça o arquivo</h2>
        <ol>
          <li>
            Acesse{' '}
            <a href="https://takeout.google.com/" target="_blank" rel="noreferrer">
              takeout.google.com
            </a>{' '}
            e entre com a conta do Google que você usa no YouTube Music.
          </li>
          <li>
            Escolha <strong>Desmarcar tudo</strong> (Deselect all) e marque <strong>YouTube e YouTube Music</strong> (YouTube
            and YouTube Music), perto do fim da lista.
          </li>
          <li>
            Escolha <strong>Vários formatos</strong> (Multiple formats) e mude <strong>histórico</strong> (history) para{' '}
            <strong>JSON</strong>. O Google escolhe HTML se você não mudar, e a página HTML não pode ser lida.
          </li>
          <li>
            Escolha <strong>Todos os dados do YouTube incluídos</strong> (All YouTube data included) e deixe só{' '}
            <strong>histórico</strong>. Seus vídeos e outros dados deixariam o download muito maior e não são usados.
          </li>
          <li>
            Escolha <strong>Próxima etapa</strong> (Next step), mantenha <strong>Exportar uma vez</strong> (Export once) e{' '}
            <strong>.zip</strong>, e crie a exportação.
          </li>
          <li>Espere o e-mail do Google e baixe o zip.</li>
        </ol>

        <h2>O que vem no arquivo</h2>
        <p>
          O zip traz uma pasta com o nome do YouTube e, dentro dela, seu histórico de visualização, com o nome no idioma da sua
          conta (<code>watch-history.json</code> em inglês, <code>histórico-de-visualização.json</code> em português). Ele
          lista tudo o que você tocou no YouTube e no YouTube Music:
        </p>
        <ul>
          <li>a música, pelo título do vídeo</li>
          <li>o artista, pelo canal (o canal “- Tópico” de um artista dá só o nome do artista)</li>
          <li>quando começou, até o segundo</li>
        </ul>
        <p>
          Só as reproduções do YouTube Music são usadas. Vídeos comuns do YouTube e anúncios ficam de fora, e nada mais no zip é
          aberto.
        </p>

        <h2>O que esperar</h2>
        <p>O YouTube Music registra o que começou a tocar e quando, e nada mais, então algumas coisas funcionam de outro jeito:</p>
        <ul>
          <li>
            As horas são estimadas. O My Listening Record calcula a duração de cada música pelo tempo até a próxima começar, e
            avisa isso na página.
          </li>
          <li>
            Músicas puladas não são registradas, então Amor / Ódio e as taxas de músicas puladas ficam desligados em vez de
            mostrar um número inventado.
          </li>
          <li>Álbuns, modo aleatório e aparelhos também não são registrados.</li>
          <li>Um vídeo que foi removido não tem mais título, então ele é contado em Detalhes do carregamento e fica de fora.</li>
        </ul>

        <h2>Veja tudo</h2>
        <p>
          Solte o zip, ou só o arquivo JSON, na capa do disco na <a href={FROM_PT_GUIDE}>página inicial</a>. Se você também
          tiver <a href="../historico-estendido-spotify/">seu arquivo do Spotify</a>,{' '}
          <a href="../historico-apple-music/">seu arquivo do Apple Music</a> ou{' '}
          <a href="../scrobbles-lastfm-csv/">seus scrobbles do Last.fm</a>, solte junto: o disco mostra todos juntos, e o
          seletor de apps mostra cada um separado. Num dia que o Spotify ou o Apple Music cobrem, a visão combinada fica com as
          reproduções deles, porque eles registram quanto tempo cada música tocou de verdade.
        </p>
      </article>

      <Start lang="pt" shows="suas eras, seu artista das 3 da manhã e um pôster para compartilhar">
        Já tem seu Takeout?
      </Start>
    </GuidePage>
  )
}

/**
 * Served for any address that doesn't exist, at any depth, so its links are absolute
 * (vite.config.ts makes its asset paths absolute too).
 */
export function NotFound() {
  return (
    <GuidePage home="/" lang="en">
      <h1>
        Nothing’s pressed <em>here.</em>
      </h1>
      <p className="guide__intro">That page doesn’t exist. The record starts on the home page.</p>
      <p>
        <a className="button" href="/">
          Go to My Listening Record
        </a>
      </p>
      <h2>Waiting on your data?</h2>
      <ul>
        <li>
          <a href={`/${SPOTIFY}`}>How to get your Spotify Extended Streaming History</a>
        </li>
        <li>
          <a href={`/${APPLE}`}>How to see your Apple Music listening history</a>
        </li>
        <li>
          <a href={`/${YOUTUBE}`}>How to get your YouTube Music history</a>
        </li>
        <li>
          <a href={`/${LASTFM}`}>How to export your Last.fm scrobbles to a CSV</a>
        </li>
      </ul>
      <div lang="pt-BR">
        <h2>Esperando seus dados?</h2>
        <p>Esta página não existe. Os guias em português explicam como baixar seu histórico:</p>
        <ul>
          <li>
            <a href={`/${SPOTIFY_PT}`}>Como baixar seu histórico de streaming estendido do Spotify</a>
          </li>
          <li>
            <a href={`/${APPLE_PT}`}>Como ver seu histórico do Apple Music</a>
          </li>
          <li>
            <a href={`/${YOUTUBE_PT}`}>Como baixar seu histórico do YouTube Music</a>
          </li>
          <li>
            <a href={`/${LASTFM_PT}`}>Como exportar seus scrobbles do Last.fm para CSV</a>
          </li>
        </ul>
      </div>
    </GuidePage>
  )
}
