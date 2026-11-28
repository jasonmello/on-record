import { isPt } from '../lib/i18n'
import { REPO } from '../lib/pages'

/**
 * The credit line at the foot of every page: who made this version, in large type, then the app it grew from
 * and where the code lives. Takes the language as a prop because the guides render it without setting the locale.
 */
export function Colophon({ pt = isPt() }: { pt?: boolean }) {
  return (
    <footer className="colophon">
      <p className="colophon__by">
        {pt ? 'Orgulhosamente desenvolvido por ' : 'Proudly developed by '}
        <a className="colophon__name" href="https://github.com/jasonmello" target="_blank" rel="noreferrer">
          Jason Mello
        </a>
      </p>
      <p className="colophon__base">
        {pt
          ? 'A partir do My Listening Record de Carson Godwin, de código aberto. '
          : 'Based on the open-source My Listening Record by Carson Godwin. '}
        <a href={REPO} target="_blank" rel="noreferrer">
          {pt ? 'Avise de um erro ou veja o código no GitHub' : 'Report a bug or see the code on GitHub'}
        </a>
        .
      </p>
    </footer>
  )
}
