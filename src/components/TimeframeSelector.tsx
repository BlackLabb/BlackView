import { TIMEFRAMES } from '../data/timeframes'
import type { Timeframe } from '../data/types'

interface TimeframeSelectorProps {
  value: Timeframe
  onChange: (tf: Timeframe) => void
}

export function TimeframeSelector({ value, onChange }: TimeframeSelectorProps) {
  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Timeframe">
      {TIMEFRAMES.map((tf) => (
        <button
          key={tf.id}
          type="button"
          onClick={() => onChange(tf.id)}
          className={`h-7 min-w-[28px] px-1.5 text-[11px] font-semibold transition-colors ${
            tf.id === value
              ? 'bg-white/10 text-white'
              : 'text-[var(--tp-muted)] hover:bg-white/5 hover:text-[var(--tp-text)]'
          }`}
        >
          {tf.label}
        </button>
      ))}
    </div>
  )
}
