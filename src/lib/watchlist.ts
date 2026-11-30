import { SYMBOLS, getSymbolById } from '../data/symbols'
import type { SymbolInfo } from '../data/types'

const STORAGE_KEY = 'tradingpai.watchlist.v1'
const ACTIVE_KEY = 'tradingpai.watchlist.active.v1'

export const DEFAULT_WATCHLIST_IDS: string[] = SYMBOLS.map((s) => s.id)

export function loadWatchlistIds(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return [...DEFAULT_WATCHLIST_IDS]
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return [...DEFAULT_WATCHLIST_IDS]
    const ids = parsed.filter((x): x is string => typeof x === 'string')
    const unique = [...new Set(ids)].filter((id) => getSymbolById(id))
    return unique.length > 0 ? unique : [...DEFAULT_WATCHLIST_IDS]
  } catch {
    return [...DEFAULT_WATCHLIST_IDS]
  }
}

export function saveWatchlistIds(ids: string[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
}

export function loadActiveSymbolId(watchlistIds: string[]): string {
  try {
    const saved = localStorage.getItem(ACTIVE_KEY)
    if (saved && watchlistIds.includes(saved) && getSymbolById(saved)) return saved
  } catch {
    // ignore
  }
  return watchlistIds[0] ?? DEFAULT_WATCHLIST_IDS[0]!
}

export function saveActiveSymbolId(id: string): void {
  localStorage.setItem(ACTIVE_KEY, id)
}

export function resolveWatchlist(ids: string[]): SymbolInfo[] {
  return ids.map((id) => getSymbolById(id)).filter((s): s is SymbolInfo => !!s)
}

export function addToWatchlist(ids: string[], symbolId: string): string[] {
  if (ids.includes(symbolId)) return ids
  if (!getSymbolById(symbolId)) return ids
  return [...ids, symbolId]
}

export function removeFromWatchlist(ids: string[], symbolId: string): string[] {
  const next = ids.filter((id) => id !== symbolId)
  return next.length > 0 ? next : ids // keep at least one
}
