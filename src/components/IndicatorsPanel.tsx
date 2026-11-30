import type { ReactNode } from 'react'
import {
  DEFAULT_INDICATORS,
  clampPeriod,
  type IndicatorSettings,
} from '../lib/indicators'

interface IndicatorsPanelProps {
  value: IndicatorSettings
  onChange: (next: IndicatorSettings) => void
  /** Dense side-panel layout */
  dense?: boolean
}

export function IndicatorsPanel({ value, onChange, dense = false }: IndicatorsPanelProps) {
  const patch = <K extends keyof IndicatorSettings>(
    key: K,
    partial: Partial<IndicatorSettings[K]>,
  ) => {
    onChange({ ...value, [key]: { ...value[key], ...partial } })
  }

  return (
    <div className={`flex flex-col ${dense ? 'gap-0' : 'gap-3'}`}>
      <div
        className={`flex items-center justify-between ${
          dense
            ? 'h-8 border-b border-[var(--tp-border-soft)] px-2'
            : 'px-0.5'
        }`}
      >
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--tp-muted)]">
          Indicators
        </span>
        <button
          type="button"
          onClick={() => onChange(structuredClone(DEFAULT_INDICATORS))}
          className="text-[10px] font-medium text-[var(--tp-muted)] hover:text-[var(--tp-text)]"
        >
          Reset
        </button>
      </div>

      <div
        className={
          dense
            ? 'tp-scroll flex flex-col divide-y divide-[var(--tp-border-soft)] overflow-y-auto'
            : 'grid gap-2 sm:grid-cols-2 lg:grid-cols-3'
        }
      >
        <IndicatorCard
          dense={dense}
          title="SMA"
          subtitle="Overlay"
          enabled={value.sma.enabled}
          onToggle={(enabled) => patch('sma', { enabled })}
          color={value.sma.color}
          onColor={(color) => patch('sma', { color })}
        >
          <NumberField
            label="Period"
            value={value.sma.period}
            onChange={(period) => patch('sma', { period: clampPeriod(period) })}
          />
        </IndicatorCard>

        <IndicatorCard
          dense={dense}
          title="EMA"
          subtitle="Overlay"
          enabled={value.ema.enabled}
          onToggle={(enabled) => patch('ema', { enabled })}
          color={value.ema.color}
          onColor={(color) => patch('ema', { color })}
        >
          <NumberField
            label="Period"
            value={value.ema.period}
            onChange={(period) => patch('ema', { period: clampPeriod(period) })}
          />
        </IndicatorCard>

        <IndicatorCard
          dense={dense}
          title="Bollinger"
          subtitle="Overlay"
          enabled={value.bb.enabled}
          onToggle={(enabled) => patch('bb', { enabled })}
          color={value.bb.color}
          onColor={(color) => patch('bb', { color })}
        >
          <NumberField
            label="Period"
            value={value.bb.period}
            onChange={(period) => patch('bb', { period: clampPeriod(period) })}
          />
          <NumberField
            label="StdDev"
            value={value.bb.stdDev}
            step={0.1}
            min={0.1}
            max={10}
            onChange={(stdDev) =>
              patch('bb', {
                stdDev: Math.min(10, Math.max(0.1, Math.round(stdDev * 10) / 10)),
              })
            }
          />
        </IndicatorCard>

        <IndicatorCard
          dense={dense}
          title="RSI"
          subtitle="Pane"
          enabled={value.rsi.enabled}
          onToggle={(enabled) => patch('rsi', { enabled })}
          color={value.rsi.color}
          onColor={(color) => patch('rsi', { color })}
        >
          <NumberField
            label="Period"
            value={value.rsi.period}
            onChange={(period) => patch('rsi', { period: clampPeriod(period) })}
          />
        </IndicatorCard>

        <IndicatorCard
          dense={dense}
          title="MACD"
          subtitle="Pane"
          enabled={value.macd.enabled}
          onToggle={(enabled) => patch('macd', { enabled })}
          color={value.macd.macdColor}
          onColor={(macdColor) => patch('macd', { macdColor })}
        >
          <NumberField
            label="Fast"
            value={value.macd.fast}
            onChange={(fast) => {
              const nextFast = clampPeriod(fast)
              const slow = Math.max(value.macd.slow, nextFast + 1)
              patch('macd', { fast: nextFast, slow })
            }}
          />
          <NumberField
            label="Slow"
            value={value.macd.slow}
            onChange={(slow) => {
              const nextSlow = clampPeriod(slow)
              patch('macd', {
                slow: nextSlow,
                fast: Math.min(value.macd.fast, nextSlow - 1) || 1,
              })
            }}
          />
          <NumberField
            label="Signal"
            value={value.macd.signal}
            onChange={(signal) => patch('macd', { signal: clampPeriod(signal) })}
          />
        </IndicatorCard>
      </div>
    </div>
  )
}

function IndicatorCard({
  title,
  subtitle,
  enabled,
  onToggle,
  color,
  onColor,
  children,
  dense,
}: {
  title: string
  subtitle: string
  enabled: boolean
  onToggle: (v: boolean) => void
  color: string
  onColor: (v: string) => void
  children: ReactNode
  dense?: boolean
}) {
  return (
    <div className={dense ? 'px-2 py-2' : 'rounded-md border border-slate-800 p-2.5'}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-3 w-3 rounded-sm border-[var(--tp-border)] bg-[var(--tp-panel)] text-[var(--tp-accent)]"
          />
          <span className="text-[12px] font-semibold text-white">{title}</span>
          <span className="text-[9px] uppercase text-[var(--tp-muted)]">{subtitle}</span>
        </label>
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : '#ffffff'}
          onChange={(e) => onColor(e.target.value)}
          title={`${title} color`}
          className="h-5 w-6 cursor-pointer border-0 bg-transparent p-0"
        />
      </div>
      <div className={`flex flex-wrap gap-2 ${enabled ? '' : 'opacity-40'}`}>{children}</div>
    </div>
  )
}

function NumberField({
  label,
  value,
  onChange,
  step = 1,
  min = 1,
  max = 500,
}: {
  label: string
  value: number
  onChange: (n: number) => void
  step?: number
  min?: number
  max?: number
}) {
  return (
    <label className="flex items-center gap-1 text-[10px] text-[var(--tp-muted)]">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="tp-mono h-6 w-12 border border-[var(--tp-border)] bg-[var(--tp-bg)] px-1 text-[11px] text-[var(--tp-text)] outline-none focus:border-[var(--tp-accent)]/50"
      />
    </label>
  )
}
