export type AssetClass = 'crypto' | 'stock'

export type Timeframe =
  | '1m'
  | '5m'
  | '15m'
  | '1h'
  | '4h'
  | '1d'
  | '1w'
  | '1M'

export interface SymbolInfo {
  id: string
  label: string
  assetClass: AssetClass
  /** Exchange / provider symbol code */
  code: string
}

export interface Candle {
  /** Unix seconds */
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface CandleUpdate {
  candle: Candle
  /** When true, replace the last bar; otherwise append */
  isFinal: boolean
}

export type Unsubscribe = () => void

export interface SubscribeOptions {
  /** Last historical candle — seeds live OHLC for the forming bar (Finnhub trades). */
  seedCandle?: Candle
}

export interface MarketDataProvider {
  readonly id: string
  fetchHistory(symbol: SymbolInfo, timeframe: Timeframe): Promise<Candle[]>
  /**
   * Subscribe to live updates for the current (forming) candle.
   * Crypto: Binance kline WS. Stocks: Finnhub trade WS (Alpha Vantage polls as fallback).
   */
  subscribe(
    symbol: SymbolInfo,
    timeframe: Timeframe,
    onUpdate: (update: CandleUpdate) => void,
    options?: SubscribeOptions,
  ): Unsubscribe
}
