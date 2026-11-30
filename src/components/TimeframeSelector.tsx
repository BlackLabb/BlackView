import { TIMEFRAMES } from '../data/timeframes'
import type { Timeframe } from '../data/types'

interface TimeframeSelectorProps {
  value: Timeframe
  onChange: (tf: Timeframe) => void
}

export function TimeframeSelector({ value, onChange }: TimeframeSelectorProps) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf.id}
          type="button"
          onClick={() => onChange(tf.id)}
          className={`rounded-md px-2 py-1 text-xs font-semibold transition-colors ${
            tf.id === value
              ? 'bg-slate-700 text-white'
              : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
          }`}
        >
          {tf.label}
        </button>
      ))}
    </div>
  )
}
