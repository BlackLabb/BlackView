import type { Candle } from '../data/types'
import { formatChangePct, formatPrice, formatVolume } from '../lib/format'

interface OhlcDisplayProps {
  candle: Candle | null
  /** Prior close for change % — uses previous bar close when available */
  prevClose?: number | null
  live?: boolean
  /** Compact overlay style for chart top-left (TV-like) */
  compact?: boolean
}

export function OhlcDisplay({ candle, prevClose, live, compact = false }: OhlcDisplayProps) {
  const text = compact ? 'text-[11px] leading-none' : 'text-sm'
  if (!candle) {
    return (
      <div className={`tp-mono flex flex-wrap items-center gap-x-3 gap-y-1 ${text} text-[var(--tp-muted)]`}>
        <span>O —</span>
        <span>H —</span>
        <span>L —</span>
        <span>C —</span>
        <span>Vol —</span>
      </div>
    )
  }

  const base = prevClose ?? candle.open
  const change = formatChangePct(base, candle.close)
  const changeClass = change.zero
    ? 'text-[var(--tp-muted)]'
    : change.positive
      ? 'text-[var(--tp-up)]'
      : 'text-[var(--tp-down)]'

  return (
    <div className={`tp-mono flex flex-wrap items-center gap-x-3 gap-y-1 ${text}`}>
      <Stat label="O" value={formatPrice(candle.open)} />
      <Stat label="H" value={formatPrice(candle.high)} />
      <Stat label="L" value={formatPrice(candle.low)} />
      <Stat label="C" value={formatPrice(candle.close)} accent={changeClass} />
      <span className={`font-semibold ${changeClass}`}>{change.text}</span>
      <Stat label="Vol" value={formatVolume(candle.volume)} />
      {live && (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide text-[var(--tp-up)]">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--tp-up)] opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--tp-up)]" />
          </span>
          LIVE
        </span>
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string
  value: string
  accent?: string
}) {
  return (
    <span className="text-[var(--tp-text)]">
      <span className="mr-1 text-[var(--tp-muted)]">{label}</span>
      <span className={accent ?? 'text-[var(--tp-text)]'}>{value}</span>
    </span>
  )
}
