import type { Timeframe } from './types'

export interface TimeframeOption {
  id: Timeframe
  label: string
}

export const TIMEFRAMES: TimeframeOption[] = [
  { id: '1m', label: '1m' },
  { id: '5m', label: '5m' },
  { id: '15m', label: '15m' },
  { id: '1h', label: '1h' },
  { id: '4h', label: '4h' },
  { id: '1d', label: '1D' },
  { id: '1w', label: '1W' },
  { id: '1M', label: '1M' },
]

export const DEFAULT_TIMEFRAME: Timeframe = '1h'
