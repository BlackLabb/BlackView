import { useCallback, useEffect, useRef, useState } from 'react'
import { getProviderForSymbol } from '../data/providers'
import type { Candle, SymbolInfo, Timeframe } from '../data/types'

export interface MarketDataState {
  candles: Candle[]
  /** True while fetching with no candles to show yet. */
  loading: boolean
  /** True while re-fetching but still showing previous candles (retry). */
  refreshing: boolean
  error: string | null
  live: boolean
  retry: () => void
}

function upsertCandle(candles: Candle[], next: Candle): Candle[] {
  if (candles.length === 0) return [next]
  const last = candles[candles.length - 1]!
  if (next.time === last.time) {
    const copy = candles.slice()
    copy[copy.length - 1] = next
    return copy
  }
  if (next.time > last.time) {
    return [...candles, next]
  }
  const idx = candles.findIndex((c) => c.time === next.time)
  if (idx === -1) return candles
  const copy = candles.slice()
  copy[idx] = next
  return copy
}

export function useMarketData(symbol: SymbolInfo, timeframe: Timeframe): MarketDataState {
  const [candles, setCandles] = useState<Candle[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const [retryToken, setRetryToken] = useState(0)
  const requestId = useRef(0)
  const hasDataRef = useRef(false)
  const chartKeyRef = useRef(`${symbol.id}:${timeframe}`)

  const retry = useCallback(() => {
    setRetryToken((n) => n + 1)
  }, [])

  useEffect(() => {
    const id = ++requestId.current
    const provider = getProviderForSymbol(symbol)
    let unsub: (() => void) | undefined
    let cancelled = false

    const chartKey = `${symbol.id}:${timeframe}`
    const sameChart = chartKeyRef.current === chartKey
    chartKeyRef.current = chartKey
    const keepStale = sameChart && hasDataRef.current

    setLoading(!keepStale)
    setRefreshing(keepStale)
    setError(null)
    setLive(false)
    if (!keepStale) {
      setCandles([])
      hasDataRef.current = false
    }

    ;(async () => {
      try {
        const history = await provider.fetchHistory(symbol, timeframe)
        if (cancelled || id !== requestId.current) return
        setCandles(history)
        hasDataRef.current = history.length > 0
        setLoading(false)
        setRefreshing(false)
        setError(null)

        const seedCandle = history[history.length - 1]
        unsub = provider.subscribe(
          symbol,
          timeframe,
          (update) => {
            if (cancelled || id !== requestId.current) return
            setCandles((prev) => upsertCandle(prev, update.candle))
            setLive(true)
          },
          seedCandle ? { seedCandle } : undefined,
        )
      } catch (err) {
        if (cancelled || id !== requestId.current) return
        setLoading(false)
        setRefreshing(false)
        if (!keepStale) {
          setCandles([])
          hasDataRef.current = false
        }
        setError(err instanceof Error ? err.message : String(err))
      }
    })()

    return () => {
      cancelled = true
      unsub?.()
    }
  }, [symbol, timeframe, retryToken])

  return { candles, loading, refreshing, error, live, retry }
}
