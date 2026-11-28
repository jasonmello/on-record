import { useMemo } from 'react'
import { appsByPeriod } from '../data/stats'
import { formatDuration, formatMonthYear, formatNumber, isEstimated, sourceName } from '../lib/format'
import { tr } from '../lib/i18n'
import type { DataSource, Play } from '../types'

interface Props {
  /** The plays on the page, already narrowed by app, artist, year and month */
  plays: Play[]
  /** Every app in the upload, in the loader's order */
  sources: DataSource[]
  /** Rows by month for a single year, by year for longer */
  by: 'year' | 'month'
}

/**
 * Listening per year or per month, with a column for each app and the total: the combined record taken
 * apart again. It follows every filter, so with one artist picked it's that artist's listening, app by app.
 */
export function AppTable({ plays, sources, by }: Props) {
  const rows = useMemo(() => appsByPeriod(plays, by), [plays, by])
  const columns = sources.filter((s) => rows.some((r) => r.ms[s] !== undefined))
  const split = columns.length > 1
  const label = (key: number) => (by === 'year' ? String(key) : formatMonthYear(new Date(Math.floor(key / 12), key % 12, 1)))
  const cell = (ms: number | undefined, count: number | undefined) =>
    ms === undefined ? '–' : `${formatDuration(ms)}, ${formatNumber(count ?? 0)} ${tr('plays', 'reproduções')}`

  return (
    <table>
      <caption className="sr-only">
        {tr(`Listening per ${by}`, by === 'year' ? 'Audições por ano' : 'Audições por mês')}
        {split ? tr(', by app', ', por app') : ''}
      </caption>
      <thead>
        <tr>
          <th>{by === 'year' ? tr('Year', 'Ano') : tr('Month', 'Mês')}</th>
          {split &&
            columns.map((s) => (
              <th key={s} className="num">
                {sourceName(s)}
                {isEstimated(s) ? tr(' (est.)', ' (estim.)') : ''}
              </th>
            ))}
          <th className="num">{tr('Total', 'Total')}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key}>
            <td>{label(r.key)}</td>
            {split &&
              columns.map((s) => (
                <td key={s} className="num">
                  {cell(r.ms[s], r.plays[s])}
                </td>
              ))}
            <td className="num">{cell(r.totalMs, r.totalPlays)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
