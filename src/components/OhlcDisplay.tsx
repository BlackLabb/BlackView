import type { Candle } from '../data/types'
import { formatChangePct, formatPrice, formatVolume } from '../lib/format'

interface OhlcDisplayProps {
  candle: Candle | null
  /** Prior close for change % — uses previous bar close when available */
  prevClose?: number | null
  live?: boolean
}

export function OhlcDisplay({ candle, prevClose, live }: OhlcDisplayProps) {
  if (!candle) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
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
    ? 'text-slate-400'
    : change.positive
      ? 'text-emerald-400'
      : 'text-red-400'

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      <Stat label="O" value={formatPrice(candle.open)} />
      <Stat label="H" value={formatPrice(candle.high)} />
      <Stat label="L" value={formatPrice(candle.low)} />
      <Stat label="C" value={formatPrice(candle.close)} accent={changeClass} />
      <span className={`font-semibold tabular-nums ${changeClass}`}>{change.text}</span>
      <Stat label="Vol" value={formatVolume(candle.volume)} />
      {live && (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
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
    <span className="tabular-nums text-slate-300">
      <span className="mr-1 text-slate-500">{label}</span>
      <span className={accent ?? 'text-slate-200'}>{value}</span>
    </span>
  )
}
