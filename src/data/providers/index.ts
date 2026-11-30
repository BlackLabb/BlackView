import type { MarketDataProvider, SymbolInfo } from '../types'
import { alphaVantageProvider } from './alphaVantage'
import { binanceProvider } from './binance'

export function getProviderForSymbol(symbol: SymbolInfo): MarketDataProvider {
  return symbol.assetClass === 'crypto' ? binanceProvider : alphaVantageProvider
}

export { binanceProvider, alphaVantageProvider }
