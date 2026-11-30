import type {
  Candle,
  CandleUpdate,
  MarketDataProvider,
  SymbolInfo,
  Timeframe,
  Unsubscribe,
} from '../types'

// Use Binance market-data hosts (not api.binance.com) so geo-restricted
// regions can still load public klines / streams without an account.
const REST_BASE = 'https://data-api.binance.vision'
const WS_BASE = 'wss://data-stream.binance.vision/ws'

const INTERVAL_MAP: Record<Timeframe, string> = {
  '1m': '1m',
  '5m': '5m',
  '15m': '15m',
  '1h': '1h',
  '4h': '4h',
  '1d': '1d',
  '1w': '1w',
  '1M': '1M',
}

type BinanceKline = [
  number, // open time ms
  string, // open
  string, // high
  string, // low
  string, // close
  string, // volume
  number, // close time
  string, // quote volume
  number, // trades
  string, // taker buy base
  string, // taker buy quote
  string, // ignore
]

function mapKline(row: BinanceKline): Candle {
  return {
    time: Math.floor(row[0] / 1000),
    open: parseFloat(row[1]),
    high: parseFloat(row[2]),
    low: parseFloat(row[3]),
    close: parseFloat(row[4]),
    volume: parseFloat(row[5]),
  }
}

interface BinanceWsKlineMessage {
  e: string
  k: {
    t: number
    o: string
    h: string
    l: string
    c: string
    v: string
    x: boolean
  }
}

export const binanceProvider: MarketDataProvider = {
  id: 'binance',

  async fetchHistory(symbol: SymbolInfo, timeframe: Timeframe): Promise<Candle[]> {
    const interval = INTERVAL_MAP[timeframe]
    const url = `${REST_BASE}/api/v3/klines?symbol=${encodeURIComponent(symbol.code)}&interval=${interval}&limit=500`
    const res = await fetch(url)
    if (!res.ok) {
      const body = await res.text().catch(() => '')
      throw new Error(
        `Binance REST error ${res.status}${body ? `: ${body.slice(0, 180)}` : ''}`,
      )
    }
    const rows = (await res.json()) as unknown
    if (!Array.isArray(rows)) {
      throw new Error('Binance returned unexpected kline payload (not an array).')
    }
    if (rows.length === 0) {
      throw new Error(`No Binance klines for ${symbol.code} (${timeframe}).`)
    }
    return (rows as BinanceKline[]).map(mapKline)
  },

  subscribe(
    symbol: SymbolInfo,
    timeframe: Timeframe,
    onUpdate: (update: CandleUpdate) => void,
  ): Unsubscribe {
    const interval = INTERVAL_MAP[timeframe]
    const stream = `${symbol.code.toLowerCase()}@kline_${interval}`
    const ws = new WebSocket(`${WS_BASE}/${stream}`)

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data as string) as BinanceWsKlineMessage
        if (msg.e !== 'kline' || !msg.k) return
        const k = msg.k
        onUpdate({
          candle: {
            time: Math.floor(k.t / 1000),
            open: parseFloat(k.o),
            high: parseFloat(k.h),
            low: parseFloat(k.l),
            close: parseFloat(k.c),
            volume: parseFloat(k.v),
          },
          isFinal: k.x,
        })
      } catch {
        // ignore malformed frames
      }
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close()
      }
    }
  },
}
