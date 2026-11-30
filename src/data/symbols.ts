import type { SymbolInfo } from './types'

export const SYMBOLS: SymbolInfo[] = [
  { id: 'BTCUSDT', label: 'BTC/USDT', assetClass: 'crypto', code: 'BTCUSDT' },
  { id: 'ETHUSDT', label: 'ETH/USDT', assetClass: 'crypto', code: 'ETHUSDT' },
  { id: 'AAPL', label: 'AAPL', assetClass: 'stock', code: 'AAPL' },
  { id: 'TSLA', label: 'TSLA', assetClass: 'stock', code: 'TSLA' },
  { id: 'NVDA', label: 'NVDA', assetClass: 'stock', code: 'NVDA' },
]

export const DEFAULT_SYMBOL = SYMBOLS[0]!

export function getSymbolById(id: string): SymbolInfo | undefined {
  return SYMBOLS.find((s) => s.id === id)
}
