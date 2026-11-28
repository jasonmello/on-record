import { useLocale } from '../lib/i18n'

/**
 * Switches the page between English and Portuguese. It names the other language in that language,
 * so someone who can't read the current one still finds their way back. Not stored, like every setting.
 */
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { locale, onLocale } = useLocale()
  const next = locale === 'pt' ? 'en' : 'pt'
  return (
    <button
      type="button"
      className={`button button--ghost button--small lang-switch ${className}`.trim()}
      lang={next === 'pt' ? 'pt-BR' : 'en'}
      onClick={() => onLocale(next)}
    >
      {next === 'pt' ? 'Português' : 'English'}
    </button>
  )
}
