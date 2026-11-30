import { useEffect, useRef, useState } from 'react'
import { getProviderForSymbol } from '../data/providers'
import type { Candle, SymbolInfo, Timeframe } from '../data/types'

export interface MarketDataState {
  candles: Candle[]
  loading: boolean
  error: string | null
  live: boolean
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
  // Out-of-order (rare): replace matching bar or ignore
  const idx = candles.findIndex((c) => c.time === next.time)
  if (idx === -1) return candles
  const copy = candles.slice()
  copy[idx] = next
  return copy
}

export function useMarketData(symbol: SymbolInfo, timeframe: Timeframe): MarketDataState {
  const [candles, setCandles] = useState<Candle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [live, setLive] = useState(false)
  const requestId = useRef(0)

  useEffect(() => {
    const id = ++requestId.current
    const provider = getProviderForSymbol(symbol)
    let unsub: (() => void) | undefined
    let cancelled = false

    setLoading(true)
    setError(null)
    setLive(false)
    setCandles([])

    ;(async () => {
      try {
        const history = await provider.fetchHistory(symbol, timeframe)
        if (cancelled || id !== requestId.current) return
        setCandles(history)
        setLoading(false)

        unsub = provider.subscribe(symbol, timeframe, (update) => {
          if (cancelled || id !== requestId.current) return
          setCandles((prev) => upsertCandle(prev, update.candle))
          setLive(true)
        })
      } catch (err) {
        if (cancelled || id !== requestId.current) return
        setLoading(false)
        setError(err instanceof Error ? err.message : String(err))
      }
    })()

    return () => {
      cancelled = true
      unsub?.()
    }
  }, [symbol, timeframe])

  return { candles, loading, error, live }
}
