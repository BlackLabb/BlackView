const STORAGE_KEY = 'tradingpai.settings.v1'

export interface ChartSettings {
  upColor: string
  downColor: string
  upWickColor: string
  downWickColor: string
}

export const DEFAULT_SETTINGS: ChartSettings = {
  upColor: '#22c55e',
  downColor: '#ef4444',
  upWickColor: '#22c55e',
  downWickColor: '#ef4444',
}

export function loadSettings(): ChartSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    const parsed = JSON.parse(raw) as Partial<ChartSettings>
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: ChartSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}
