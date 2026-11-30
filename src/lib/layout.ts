/** Simple Phase 5 layout: one chart or two side-by-side panes. */
export type LayoutMode = '1' | '2'

const STORAGE_KEY = 'tradingpai.layout.v1'
const SECONDARY_KEY = 'tradingpai.layout.secondary.v1'

export function loadLayoutMode(): LayoutMode {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    return v === '2' ? '2' : '1'
  } catch {
    return '1'
  }
}

export function saveLayoutMode(mode: LayoutMode): void {
  localStorage.setItem(STORAGE_KEY, mode)
}

export function loadSecondarySymbolId(fallback: string): string {
  try {
    return localStorage.getItem(SECONDARY_KEY) ?? fallback
  } catch {
    return fallback
  }
}

export function saveSecondarySymbolId(id: string): void {
  localStorage.setItem(SECONDARY_KEY, id)
}
