const STORAGE_KEY_V1 = 'tradingpai.settings.v1'
const STORAGE_KEY = 'tradingpai.settings.v2'

export interface ChartSettings {
  /** Candlestick body (fill) */
  upColor: string
  downColor: string
  /** Candlestick border */
  upBorderColor: string
  downBorderColor: string
  /** Candlestick wick */
  upWickColor: string
  downWickColor: string
  /** Volume histogram */
  volumeUpColor: string
  volumeDownColor: string
  /** Chart chrome */
  backgroundColor: string
  gridColor: string
  textColor: string
  axisColor: string
}

export type ThemePresetId = 'default-dark' | 'red-up' | 'midnight'

export interface ThemePreset {
  id: ThemePresetId
  label: string
  description: string
  settings: ChartSettings
}

export const DEFAULT_SETTINGS: ChartSettings = {
  upColor: '#22c55e',
  downColor: '#ef4444',
  upBorderColor: '#22c55e',
  downBorderColor: '#ef4444',
  upWickColor: '#22c55e',
  downWickColor: '#ef4444',
  volumeUpColor: '#22c55e',
  volumeDownColor: '#ef4444',
  backgroundColor: '#0b0f14',
  gridColor: '#1a2332',
  textColor: '#9ca3af',
  axisColor: '#1f2937',
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'default-dark',
    label: 'Default Dark',
    description: 'Green up / red down',
    settings: { ...DEFAULT_SETTINGS },
  },
  {
    id: 'red-up',
    label: 'Red Up',
    description: 'Red up / green down (CN/HK style)',
    settings: {
      upColor: '#ef4444',
      downColor: '#22c55e',
      upBorderColor: '#ef4444',
      downBorderColor: '#22c55e',
      upWickColor: '#f87171',
      downWickColor: '#4ade80',
      volumeUpColor: '#ef4444',
      volumeDownColor: '#22c55e',
      backgroundColor: '#0b0f14',
      gridColor: '#1a2332',
      textColor: '#9ca3af',
      axisColor: '#1f2937',
    },
  },
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Cyan / amber on deep navy',
    settings: {
      upColor: '#22d3ee',
      downColor: '#f59e0b',
      upBorderColor: '#67e8f9',
      downBorderColor: '#fbbf24',
      upWickColor: '#a5f3fc',
      downWickColor: '#fde68a',
      volumeUpColor: '#0891b2',
      volumeDownColor: '#d97706',
      backgroundColor: '#070b16',
      gridColor: '#152038',
      textColor: '#94a3b8',
      axisColor: '#1e293b',
    },
  },
]

/** Append alpha hex (00–ff) to a #RRGGBB color for translucent volume bars. */
export function withAlpha(hex: string, alphaHex = '99'): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim())
  if (!m) return hex
  return `#${m[1]}${alphaHex}`
}

function migrateFromV1(raw: string): ChartSettings | null {
  try {
    const parsed = JSON.parse(raw) as Partial<ChartSettings> & {
      upColor?: string
      downColor?: string
      upWickColor?: string
      downWickColor?: string
    }
    const up = parsed.upColor ?? DEFAULT_SETTINGS.upColor
    const down = parsed.downColor ?? DEFAULT_SETTINGS.downColor
    return {
      ...DEFAULT_SETTINGS,
      upColor: up,
      downColor: down,
      upBorderColor: up,
      downBorderColor: down,
      upWickColor: parsed.upWickColor ?? up,
      downWickColor: parsed.downWickColor ?? down,
      volumeUpColor: up,
      volumeDownColor: down,
    }
  } catch {
    return null
  }
}

export function loadSettings(): ChartSettings {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY)
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<ChartSettings>
      return { ...DEFAULT_SETTINGS, ...parsed }
    }
    const rawV1 = localStorage.getItem(STORAGE_KEY_V1)
    if (rawV1) {
      const migrated = migrateFromV1(rawV1)
      if (migrated) {
        saveSettings(migrated)
        return migrated
      }
    }
    return { ...DEFAULT_SETTINGS }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: ChartSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

export function matchPresetId(settings: ChartSettings): ThemePresetId | null {
  for (const preset of THEME_PRESETS) {
    const keys = Object.keys(preset.settings) as (keyof ChartSettings)[]
    if (keys.every((k) => preset.settings[k] === settings[k])) {
      return preset.id
    }
  }
  return null
}
