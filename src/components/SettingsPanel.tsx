import { useState, type ReactNode } from 'react'
import {
  DEFAULT_SETTINGS,
  THEME_PRESETS,
  matchPresetId,
  type ChartSettings,
  type ThemePresetId,
} from '../lib/settings'

interface SettingsPanelProps {
  settings: ChartSettings
  onChange: (next: ChartSettings) => void
  open: boolean
  onClose: () => void
}

type SectionId = 'presets' | 'candles' | 'volume' | 'chrome'

export function SettingsPanel({ settings, onChange, open, onClose }: SettingsPanelProps) {
  const [expanded, setExpanded] = useState<Record<SectionId, boolean>>({
    presets: true,
    candles: true,
    volume: false,
    chrome: false,
  })

  if (!open) return null

  const activePreset = matchPresetId(settings)

  const update = (patch: Partial<ChartSettings>) => {
    onChange({ ...settings, ...patch })
  }

  const toggle = (id: SectionId) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const applyPreset = (id: ThemePresetId) => {
    const preset = THEME_PRESETS.find((p) => p.id === id)
    if (preset) onChange({ ...preset.settings })
  }

  return (
    <div className="absolute right-2 top-[calc(var(--tp-topbar-h)+4px)] z-50 max-h-[min(80vh,640px)] w-80 overflow-y-auto border border-[var(--tp-border)] bg-[var(--tp-panel-2)] p-3 shadow-2xl">
      <div className="mb-2 flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold text-white">Theme settings</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-0.5 text-xs text-[var(--tp-muted)] hover:bg-white/5 hover:text-white"
        >
          Close
        </button>
      </div>

      <CollapsibleSection
        title="Presets"
        open={expanded.presets}
        onToggle={() => toggle('presets')}
      >
        <div className="space-y-1.5">
          {THEME_PRESETS.map((preset) => {
            const active = activePreset === preset.id
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`flex w-full flex-col rounded-md border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10'
                    : 'border-slate-700 hover:bg-slate-800'
                }`}
              >
                <span className="text-sm font-medium text-slate-100">{preset.label}</span>
                <span className="text-[11px] text-slate-500">{preset.description}</span>
              </button>
            )
          })}
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Candles"
        open={expanded.candles}
        onToggle={() => toggle('candles')}
      >
        <div className="space-y-2">
          <ColorRow label="Up body" value={settings.upColor} onChange={(upColor) => update({ upColor })} />
          <ColorRow
            label="Down body"
            value={settings.downColor}
            onChange={(downColor) => update({ downColor })}
          />
          <ColorRow
            label="Up border"
            value={settings.upBorderColor}
            onChange={(upBorderColor) => update({ upBorderColor })}
          />
          <ColorRow
            label="Down border"
            value={settings.downBorderColor}
            onChange={(downBorderColor) => update({ downBorderColor })}
          />
          <ColorRow
            label="Up wick"
            value={settings.upWickColor}
            onChange={(upWickColor) => update({ upWickColor })}
          />
          <ColorRow
            label="Down wick"
            value={settings.downWickColor}
            onChange={(downWickColor) => update({ downWickColor })}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Volume"
        open={expanded.volume}
        onToggle={() => toggle('volume')}
      >
        <div className="space-y-2">
          <ColorRow
            label="Volume up"
            value={settings.volumeUpColor}
            onChange={(volumeUpColor) => update({ volumeUpColor })}
          />
          <ColorRow
            label="Volume down"
            value={settings.volumeDownColor}
            onChange={(volumeDownColor) => update({ volumeDownColor })}
          />
        </div>
      </CollapsibleSection>

      <CollapsibleSection
        title="Chart chrome"
        open={expanded.chrome}
        onToggle={() => toggle('chrome')}
      >
        <div className="space-y-2">
          <ColorRow
            label="Background"
            value={settings.backgroundColor}
            onChange={(backgroundColor) => update({ backgroundColor })}
          />
          <ColorRow
            label="Grid"
            value={settings.gridColor}
            onChange={(gridColor) => update({ gridColor })}
          />
          <ColorRow
            label="Text"
            value={settings.textColor}
            onChange={(textColor) => update({ textColor })}
          />
          <ColorRow
            label="Axis"
            value={settings.axisColor}
            onChange={(axisColor) => update({ axisColor })}
          />
        </div>
      </CollapsibleSection>

      <button
        type="button"
        onClick={() => onChange({ ...DEFAULT_SETTINGS })}
        className="mt-3 w-full rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
      >
        Reset to Default Dark
      </button>
      <p className="mt-2 px-1 text-[11px] leading-snug text-slate-500">
        Changes apply live and persist in localStorage.
      </p>
    </div>
  )
}

function CollapsibleSection({
  title,
  open,
  onToggle,
  children,
}: {
  title: string
  open: boolean
  onToggle: () => void
  children: ReactNode
}) {
  return (
    <div className="border-t border-slate-800 first:border-t-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-1 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 hover:text-slate-200"
      >
        <span>{title}</span>
        <span className="font-mono text-slate-500" aria-hidden>
          {open ? '−' : '+'}
        </span>
      </button>
      {open && <div className="pb-3">{children}</div>}
    </div>
  )
}

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (v: string) => void
}) {
  return (
    <label className="flex items-center justify-between gap-3 text-sm text-slate-300">
      <span>{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="color"
          value={normalizeColorInput(value)}
          onChange={(e) => onChange(e.target.value)}
          className="h-8 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-xs text-slate-200 outline-none focus:border-emerald-500/50"
        />
      </span>
    </label>
  )
}

/** `<input type="color">` requires #RRGGBB. */
function normalizeColorInput(value: string): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(value.trim())
  return m ? `#${m[1]}` : '#000000'
}
