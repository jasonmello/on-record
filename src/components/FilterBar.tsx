import { formatMonthShort, sourceName } from '../lib/format'
import type { DataSource } from '../types'

interface Props {
  /** Every app in the upload. The app picker shows only when there's more than one. */
  sources: DataSource[]
  app: DataSource | null
  onApp: (app: DataSource | null) => void
  /** False for an app that would leave nothing to show, which can't be picked */
  canPickApp: (app: DataSource | null) => boolean
  /** The year picked, or null for all time. The month picker shows only for a year. */
  year: number | null
  /** The months (0–11) of the picked year that have plays */
  months: number[]
  month: number | null
  onMonth: (month: number | null) => void
  /** The artist the page is showing on their own, or null */
  only: string | null
  onClearOnly: () => void
}

/**
 * The bar under the top bar that narrows the page: one app or all of them, one month of the picked
 * year, and one artist. Each filter works on every chart at once, like the year picker, and the bar
 * only shows when one of them has something to offer.
 */
export function FilterBar({ sources, app, onApp, canPickApp, year, months, month, onMonth, only, onClearOnly }: Props) {
  const showApps = sources.length > 1
  const showMonths = year !== null && months.length > 1
  if (!showApps && !showMonths && only === null) return null

  return (
    <div className="filterbar" role="group" aria-label="Filters">
      {showApps && (
        <select
          className="topbar__select filterbar__select"
          aria-label="App"
          value={app ?? 'all'}
          onChange={(e) => onApp(e.target.value === 'all' ? null : (e.target.value as DataSource))}
        >
          <option value="all">All apps</option>
          {sources.map((s) => (
            <option key={s} value={s} disabled={s !== app && !canPickApp(s)}>
              {sourceName(s)}
            </option>
          ))}
        </select>
      )}
      {showMonths && (
        <select
          className="topbar__select filterbar__select"
          aria-label="Month"
          value={month === null ? 'year' : String(month)}
          onChange={(e) => onMonth(e.target.value === 'year' ? null : Number(e.target.value))}
        >
          <option value="year">All of {year}</option>
          {months.map((m) => (
            <option key={m} value={m}>
              {formatMonthShort(m)} {year}
            </option>
          ))}
        </select>
      )}
      {only !== null && (
        <button type="button" className="chip-button filterbar__only" onClick={onClearOnly} aria-label={`Showing only ${only}. Show every artist`}>
          Only {only} <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  )
}
