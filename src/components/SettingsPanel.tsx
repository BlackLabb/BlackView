import { DEFAULT_SETTINGS, type ChartSettings } from '../lib/settings'

interface SettingsPanelProps {
  settings: ChartSettings
  onChange: (next: ChartSettings) => void
  open: boolean
  onClose: () => void
}

export function SettingsPanel({ settings, onChange, open, onClose }: SettingsPanelProps) {
  if (!open) return null

  const update = (patch: Partial<ChartSettings>) => {
    onChange({ ...settings, ...patch })
  }

  return (
    <div className="absolute right-3 top-14 z-40 w-72 rounded-lg border border-slate-700 bg-slate-900 p-4 shadow-2xl">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-100">Candle colors</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded px-2 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          Close
        </button>
      </div>

      <div className="space-y-3">
        <ColorRow
          label="Up body"
          value={settings.upColor}
          onChange={(upColor) => update({ upColor, upWickColor: upColor })}
        />
        <ColorRow
          label="Down body"
          value={settings.downColor}
          onChange={(downColor) => update({ downColor, downWickColor: downColor })}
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

      <button
        type="button"
        onClick={() => onChange({ ...DEFAULT_SETTINGS })}
        className="mt-4 w-full rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
      >
        Reset defaults
      </button>
      <p className="mt-2 text-[11px] leading-snug text-slate-500">
        Changes apply live and persist in localStorage.
      </p>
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
          value={value}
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
