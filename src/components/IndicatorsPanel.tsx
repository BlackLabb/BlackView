import type { ReactNode } from 'react'
import {
  DEFAULT_INDICATORS,
  clampPeriod,
  type IndicatorSettings,
} from '../lib/indicators'

interface IndicatorsPanelProps {
  value: IndicatorSettings
  onChange: (next: IndicatorSettings) => void
}

export function IndicatorsPanel({ value, onChange }: IndicatorsPanelProps) {
  const patch = <K extends keyof IndicatorSettings>(
    key: K,
    partial: Partial<IndicatorSettings[K]>,
  ) => {
    onChange({ ...value, [key]: { ...value[key], ...partial } })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Indicators
        </span>
        <button
          type="button"
          onClick={() => onChange(structuredClone(DEFAULT_INDICATORS))}
          className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          Reset indicators
        </button>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <IndicatorCard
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
}: {
  title: string
  subtitle: string
  enabled: boolean
  onToggle: (v: boolean) => void
  color: string
  onColor: (v: string) => void
  children: ReactNode
}) {
  return (
    <div
      className={`rounded-md border p-2.5 transition-colors ${
        enabled ? 'border-slate-600 bg-slate-900/80' : 'border-slate-800 bg-slate-950/40'
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-sky-500"
          />
          <span className="text-sm font-semibold text-slate-100">{title}</span>
          <span className="text-[10px] uppercase tracking-wide text-slate-500">{subtitle}</span>
        </label>
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : '#ffffff'}
          onChange={(e) => onColor(e.target.value)}
          title={`${title} color`}
          className="h-7 w-8 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
      </div>
      <div className={`flex flex-wrap gap-2 ${enabled ? '' : 'opacity-50'}`}>{children}</div>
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
    <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
      <span>{label}</span>
      <input
        type="number"
        value={value}
        step={step}
        min={min}
        max={max}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-14 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-xs text-slate-200 outline-none focus:border-sky-500/50"
      />
    </label>
  )
}
