import type { SymbolInfo } from './types'

/** Phase 1 defaults — always available. */
export const SYMBOLS: SymbolInfo[] = [
  { id: 'BTCUSDT', label: 'BTC/USDT', assetClass: 'crypto', code: 'BTCUSDT' },
  { id: 'ETHUSDT', label: 'ETH/USDT', assetClass: 'crypto', code: 'ETHUSDT' },
  { id: 'AAPL', label: 'AAPL', assetClass: 'stock', code: 'AAPL' },
  { id: 'TSLA', label: 'TSLA', assetClass: 'stock', code: 'TSLA' },
  { id: 'NVDA', label: 'NVDA', assetClass: 'stock', code: 'NVDA' },
]

/** Extended catalog for search / watchlist (crypto + US stocks). */
export const SYMBOL_CATALOG: SymbolInfo[] = [
  ...SYMBOLS,
  { id: 'SOLUSDT', label: 'SOL/USDT', assetClass: 'crypto', code: 'SOLUSDT' },
  { id: 'BNBUSDT', label: 'BNB/USDT', assetClass: 'crypto', code: 'BNBUSDT' },
  { id: 'XRPUSDT', label: 'XRP/USDT', assetClass: 'crypto', code: 'XRPUSDT' },
  { id: 'DOGEUSDT', label: 'DOGE/USDT', assetClass: 'crypto', code: 'DOGEUSDT' },
  { id: 'ADAUSDT', label: 'ADA/USDT', assetClass: 'crypto', code: 'ADAUSDT' },
  { id: 'MSFT', label: 'MSFT', assetClass: 'stock', code: 'MSFT' },
  { id: 'AMZN', label: 'AMZN', assetClass: 'stock', code: 'AMZN' },
  { id: 'GOOGL', label: 'GOOGL', assetClass: 'stock', code: 'GOOGL' },
  { id: 'META', label: 'META', assetClass: 'stock', code: 'META' },
  { id: 'AMD', label: 'AMD', assetClass: 'stock', code: 'AMD' },
  { id: 'NFLX', label: 'NFLX', assetClass: 'stock', code: 'NFLX' },
]

export const DEFAULT_SYMBOL = SYMBOLS[0]!

const byId = new Map(SYMBOL_CATALOG.map((s) => [s.id, s]))

export function getSymbolById(id: string): SymbolInfo | undefined {
  return byId.get(id) ?? SYMBOLS.find((s) => s.id === id)
}

export function searchSymbols(query: string, limit = 20): SymbolInfo[] {
  const q = query.trim().toLowerCase()
  if (!q) return SYMBOL_CATALOG.slice(0, limit)
  const scored = SYMBOL_CATALOG.map((s) => {
    const id = s.id.toLowerCase()
    const label = s.label.toLowerCase()
    const code = s.code.toLowerCase()
    let score = 0
    if (id === q || code === q || label === q) score = 100
    else if (id.startsWith(q) || code.startsWith(q) || label.startsWith(q)) score = 80
    else if (id.includes(q) || code.includes(q) || label.includes(q)) score = 40
    return { s, score }
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.s.label.localeCompare(b.s.label))
  return scored.slice(0, limit).map((x) => x.s)
}
