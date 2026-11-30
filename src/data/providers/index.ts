import type { MarketDataProvider, SymbolInfo } from '../types'
import { alphaVantageProvider, hasAlphaVantageKey } from './alphaVantage'
import { binanceProvider } from './binance'
import { finnhubProvider, hasFinnhubKey } from './finnhub'

/**
 * Crypto → Binance.
 * Stocks → Finnhub (primary). Alpha Vantage only if Finnhub key is missing
 * but an Alpha Vantage key is present (optional fallback).
 */
export function getProviderForSymbol(symbol: SymbolInfo): MarketDataProvider {
  if (symbol.assetClass === 'crypto') return binanceProvider
  if (hasFinnhubKey()) return finnhubProvider
  if (hasAlphaVantageKey()) return alphaVantageProvider
  return finnhubProvider
}

export { binanceProvider, finnhubProvider, alphaVantageProvider, hasFinnhubKey, hasAlphaVantageKey }
