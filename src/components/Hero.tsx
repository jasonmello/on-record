import { useRef } from 'react'
import type { FunStats, Ranked, Summary } from '../data/stats'
import { formatDate, formatDays, formatDuration, formatNumber } from '../lib/format'
import { useCountUp, useSeen } from '../lib/hooks'

interface Props {
  summary: Summary
  /** The year or month picked, as it reads ("2024", "March 2024"), or null for all time */
  periodLabel: string | null
  span: string
  isSample: boolean
  topArtist: Ranked | undefined
  biggestDay: FunStats['biggestDay']
  /** The apps on the page whose hours are worked out rather than recorded (YouTube Music, Last.fm), by name */
  estimated: string[]
  onPlay: () => void
  onPoster: () => void
}

// A non-breaking space keeps "410 hrs" together when the line wraps
const glue = (text: string) => text.replace(' ', '\u00a0')

export function Hero({ summary, periodLabel, span, isSample, topArtist, biggestDay, estimated, onPlay, onPoster }: Props) {
  const ref = useRef<HTMLElement>(null)
  const seen = useSeen(ref, 0.1)
  const total = summary.totalMs / 3_600_000
  const count = useCountUp(total, seen, 1800)
  // The period opens the sentence, so the number doesn't need a label above it
  const period = periodLabel !== null ? `In ${periodLabel}` : span.includes('–') ? `From ${span.replace('–', ' to ')}` : `In ${span}`
  const artistFact = topArtist && (
    <>
      <b>{topArtist.label}</b> alone had {glue(formatDuration(topArtist.ms))} of it
    </>
  )
  const dayFact = biggestDay && (
    <>
      {formatDate(biggestDay.date)} you listened for <b>{glue(formatDuration(biggestDay.ms))}</b>
    </>
  )

  return (
    <section className="hero" ref={ref} id="top">
      <div className="hero__rings" aria-hidden="true" />
      <h1 className="hero__number" aria-label={`${formatNumber(total)} hours`}>
        {formatNumber(count)}
      </h1>
      <p className="hero__unit">
        hours in <em>{isSample ? 'a sample record' : 'my listening record'}</em>
      </p>
      <p className="hero__eq">
        {/* Facts from this record rather than yardsticks anyone's stats could fill in */}
        {period}, that’s <b>{glue(formatDays(summary.totalMs))}</b> of sound.
        {/* Either fact can be missing (a podcast-only period has no top artist), so each stands on its own */}
        {(artistFact || dayFact) && (
          <>
            {' '}
            {artistFact}
            {dayFact && (
              <>
                {artistFact ? ', and on ' : 'On '}
                {dayFact}
              </>
            )}
            .
          </>
        )}
      </p>
      {estimated.length > 0 && (
        <p className="hero__note">
          {estimated.join(' and ')} {estimated.length === 1 ? 'doesn’t' : 'don’t'} record how long a song played, so {estimated.length === 1 ? 'its' : 'their'} hours are
          estimated from the time until the next song started.
        </p>
      )}
      <div className="hero__actions">
        <button type="button" className="button button--big" onClick={onPlay}>
          <span className="button__icon">▶</span> Take me through it
        </button>
        <button type="button" className="button button--big button--ghost" onClick={onPoster}>
          Make your poster
        </button>
      </div>
    </section>
  )
}
