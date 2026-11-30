import type {
  Candle,
  MarketDataProvider,
  SubscribeOptions,
  SymbolInfo,
  Timeframe,
  Unsubscribe,
} from '../types'

const REST_BASE = 'https://finnhub.io/api/v1'
const WS_URL = 'wss://ws.finnhub.io'

/** Leave headroom under the free-tier 60 requests / minute ceiling. */
const MAX_REQUESTS_PER_MINUTE = 55
/** Finnhub free tier allows roughly 50 concurrent WS symbols. */
const MAX_WS_SYMBOLS = 50

const RESOLUTION_MAP: Record<Exclude<Timeframe, '4h'>, string> = {
  '1m': '1',
  '5m': '5',
  '15m': '15',
  '1h': '60',
  '1d': 'D',
  '1w': 'W',
  '1M': 'M',
}

/** How far back to request for each resolution (seconds). */
const LOOKBACK_SEC: Record<Timeframe, number> = {
  '1m': 5 * 86_400,
  '5m': 10 * 86_400,
  '15m': 20 * 86_400,
  '1h': 60 * 86_400,
  '4h': 90 * 86_400,
  '1d': 2 * 365 * 86_400,
  '1w': 5 * 365 * 86_400,
  '1M': 10 * 365 * 86_400,
}

export function getFinnhubApiKey(): string {
  return (import.meta.env.VITE_FINNHUB_API_KEY as string | undefined)?.trim() ?? ''
}

export function hasFinnhubKey(): boolean {
  return getFinnhubApiKey().length > 0
}

function missingKeyError(): Error {
  return new Error(
    'Missing VITE_FINNHUB_API_KEY. Copy .env.example to .env and add a free key from https://finnhub.io/register',
  )
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Simple sliding-window limiter for free-tier REST (60/min). */
class RateLimiter {
  private stamps: number[] = []

  async acquire(): Promise<void> {
    for (;;) {
      const now = Date.now()
      this.stamps = this.stamps.filter((t) => now - t < 60_000)
      if (this.stamps.length < MAX_REQUESTS_PER_MINUTE) {
        this.stamps.push(now)
        return
      }
      const oldest = this.stamps[0] ?? now
      await sleep(Math.max(50, 60_000 - (now - oldest) + 25))
    }
  }
}

const restLimiter = new RateLimiter()

interface FinnhubCandleResponse {
  c?: number[]
  h?: number[]
  l?: number[]
  o?: number[]
  v?: number[]
  t?: number[]
  s?: string
  error?: string
}

interface FinnhubTrade {
  s: string
  p: number
  t: number
  v: number
}

interface FinnhubWsMessage {
  type?: string
  data?: FinnhubTrade[]
  msg?: string
}

function mapCandleArrays(data: FinnhubCandleResponse): Candle[] {
  const { c, h, l, o, v, t } = data
  if (!c || !h || !l || !o || !t || !v) return []
  const n = Math.min(c.length, h.length, l.length, o.length, v.length, t.length)
  const out: Candle[] = []
  for (let i = 0; i < n; i++) {
    out.push({
      time: t[i]!,
      open: o[i]!,
      high: h[i]!,
      low: l[i]!,
      close: c[i]!,
      volume: v[i]!,
    })
  }
  out.sort((a, b) => a.time - b.time)
  return out
}

/** Aggregate 60-minute bars into 4-hour candles (UTC buckets). */
function aggregateTo4h(hourly: Candle[]): Candle[] {
  if (hourly.length === 0) return []
  const buckets = new Map<number, Candle[]>()
  for (const bar of hourly) {
    const bucket = Math.floor(bar.time / (4 * 3600)) * (4 * 3600)
    const list = buckets.get(bucket) ?? []
    list.push(bar)
    buckets.set(bucket, list)
  }
  const out: Candle[] = []
  for (const [time, bars] of [...buckets.entries()].sort((a, b) => a[0] - b[0])) {
    const first = bars[0]!
    const last = bars[bars.length - 1]!
    out.push({
      time,
      open: first.open,
      high: Math.max(...bars.map((b) => b.high)),
      low: Math.min(...bars.map((b) => b.low)),
      close: last.close,
      volume: bars.reduce((s, b) => s + b.volume, 0),
    })
  }
  return out
}

export function candleBucket(timeSec: number, timeframe: Timeframe): number {
  switch (timeframe) {
    case '1m':
      return Math.floor(timeSec / 60) * 60
    case '5m':
      return Math.floor(timeSec / 300) * 300
    case '15m':
      return Math.floor(timeSec / 900) * 900
    case '1h':
      return Math.floor(timeSec / 3600) * 3600
    case '4h':
      return Math.floor(timeSec / (4 * 3600)) * (4 * 3600)
    case '1d':
      return Math.floor(timeSec / 86_400) * 86_400
    case '1w': {
      const d = new Date(timeSec * 1000)
      const day = d.getUTCDay()
      const sinceMon = (day + 6) % 7
      return Math.floor(
        Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - sinceMon) / 1000,
      )
    }
    case '1M': {
      const d = new Date(timeSec * 1000)
      return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) / 1000)
    }
  }
}

async function fetchCandlePayload(
  symbol: string,
  resolution: string,
  from: number,
  to: number,
  apiKey: string,
): Promise<FinnhubCandleResponse> {
  await restLimiter.acquire()
  const params = new URLSearchParams({
    symbol,
    resolution,
    from: String(from),
    to: String(to),
    token: apiKey,
  })
  const url = `${REST_BASE}/stock/candle?${params.toString()}`

  let res = await fetch(url)
  if (res.status === 429) {
    await sleep(2_000)
    await restLimiter.acquire()
    res = await fetch(url)
  }

  if (res.status === 401 || res.status === 403) {
    const body = await res.text().catch(() => '')
    throw new Error(
      `Finnhub auth/plan error ${res.status}${body ? `: ${body.slice(0, 180)}` : ''}. Check VITE_FINNHUB_API_KEY and free-tier candle access.`,
    )
  }
  if (!res.ok) {
    const body = await res.text().catch(() => '')
    throw new Error(
      `Finnhub REST error ${res.status}${body ? `: ${body.slice(0, 180)}` : ''}`,
    )
  }

  const data = (await res.json()) as FinnhubCandleResponse
  if (data.error) {
    throw new Error(`Finnhub: ${data.error}`)
  }
  return data
}

async function fetchCandles(symbol: SymbolInfo, timeframe: Timeframe): Promise<Candle[]> {
  const apiKey = getFinnhubApiKey()
  if (!apiKey) throw missingKeyError()

  const to = Math.floor(Date.now() / 1000)
  const from = to - LOOKBACK_SEC[timeframe]

  if (timeframe === '4h') {
    const data = await fetchCandlePayload(symbol.code, '60', from, to, apiKey)
    if (data.s === 'no_data') {
      throw new Error(`No Finnhub candle data for ${symbol.code} (4h via 60m).`)
    }
    const hourly = mapCandleArrays(data)
    const candles = aggregateTo4h(hourly)
    if (candles.length === 0) {
      throw new Error(`No Finnhub 4h candles for ${symbol.code}.`)
    }
    return candles
  }

  const resolution = RESOLUTION_MAP[timeframe]
  const data = await fetchCandlePayload(symbol.code, resolution, from, to, apiKey)
  if (data.s === 'no_data') {
    throw new Error(`No Finnhub candle data for ${symbol.code} (${timeframe}).`)
  }
  if (data.s && data.s !== 'ok') {
    throw new Error(
      `Finnhub candle status "${data.s}" for ${symbol.code}. Free tier may limit historical candles — verify your plan at finnhub.io.`,
    )
  }
  const candles = mapCandleArrays(data)
  if (candles.length === 0) {
    throw new Error(`Finnhub returned empty candles for ${symbol.code} (${timeframe}).`)
  }
  return candles
}

type TradeListener = (trade: FinnhubTrade) => void

/**
 * Shared Finnhub trades WebSocket — one connection per API key,
 * ref-counted symbol subscriptions, soft cap near free-tier (~50).
 */
class FinnhubWsHub {
  private ws: WebSocket | null = null
  private readonly listeners = new Map<string, Set<TradeListener>>()
  private reconnectTimer: ReturnType<typeof setTimeout> | undefined
  private intentionalClose = false
  private readonly pendingSubscribe = new Set<string>()

  subscribe(symbol: string, listener: TradeListener): Unsubscribe {
    const key = symbol.toUpperCase()
    let set = this.listeners.get(key)
    if (!set) {
      if (this.listeners.size >= MAX_WS_SYMBOLS) {
        console.warn(
          `[Finnhub] WS symbol cap (${MAX_WS_SYMBOLS}) reached; live updates skipped for ${key}`,
        )
        return () => undefined
      }
      set = new Set()
      this.listeners.set(key, set)
      this.sendSubscribe(key)
    }
    set.add(listener)
    this.ensureConnected()

    return () => {
      const current = this.listeners.get(key)
      if (!current) return
      current.delete(listener)
      if (current.size === 0) {
        this.listeners.delete(key)
        this.sendUnsubscribe(key)
      }
      if (this.listeners.size === 0) {
        this.teardown()
      }
    }
  }

  private ensureConnected(): void {
    const apiKey = getFinnhubApiKey()
    if (!apiKey) return
    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return
    }

    this.intentionalClose = false
    const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(apiKey)}`)
    this.ws = ws

    ws.onopen = () => {
      for (const sym of this.listeners.keys()) {
        this.rawSend({ type: 'subscribe', symbol: sym })
      }
      for (const sym of this.pendingSubscribe) {
        this.rawSend({ type: 'subscribe', symbol: sym })
      }
      this.pendingSubscribe.clear()
    }

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as FinnhubWsMessage
        if (msg.type === 'ping') {
          this.rawSend({ type: 'pong' })
          return
        }
        if (msg.type !== 'trade' || !Array.isArray(msg.data)) return
        for (const trade of msg.data) {
          const sym = trade.s?.toUpperCase()
          if (!sym) continue
          const set = this.listeners.get(sym)
          if (!set) continue
          for (const fn of set) fn(trade)
        }
      } catch {
        // ignore malformed frames
      }
    }

    ws.onclose = () => {
      this.ws = null
      if (this.intentionalClose || this.listeners.size === 0) return
      this.reconnectTimer = setTimeout(() => this.ensureConnected(), 2_000)
    }

    ws.onerror = () => {
      // onclose handles reconnect
    }
  }

  private sendSubscribe(symbol: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.rawSend({ type: 'subscribe', symbol })
    } else {
      this.pendingSubscribe.add(symbol)
    }
  }

  private sendUnsubscribe(symbol: string): void {
    this.pendingSubscribe.delete(symbol)
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.rawSend({ type: 'unsubscribe', symbol })
    }
  }

  private rawSend(payload: Record<string, string>): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return
    try {
      this.ws.send(JSON.stringify(payload))
    } catch {
      // ignore send failures; reconnect path recovers
    }
  }

  private teardown(): void {
    this.intentionalClose = true
    if (this.reconnectTimer !== undefined) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = undefined
    }
    this.pendingSubscribe.clear()
    if (this.ws) {
      try {
        this.ws.close()
      } catch {
        // ignore
      }
      this.ws = null
    }
  }
}

const wsHub = new FinnhubWsHub()

function applyTradeToCandle(
  current: Candle | null,
  trade: FinnhubTrade,
  timeframe: Timeframe,
): { candle: Candle; isFinal: boolean } | null {
  const tradeSec = Math.floor(trade.t / 1000)
  const bucket = candleBucket(tradeSec, timeframe)
  const price = trade.p
  const vol = Number.isFinite(trade.v) ? trade.v : 0

  if (!current || bucket > current.time) {
    // Previous bar is complete when a newer bucket opens.
    return {
      candle: {
        time: bucket,
        open: price,
        high: price,
        low: price,
        close: price,
        volume: vol,
      },
      isFinal: false,
    }
  }

  if (bucket < current.time) return null

  return {
    candle: {
      time: current.time,
      open: current.open,
      high: Math.max(current.high, price),
      low: Math.min(current.low, price),
      close: price,
      volume: current.volume + vol,
    },
    isFinal: false,
  }
}

export const finnhubProvider: MarketDataProvider = {
  id: 'finnhub',

  fetchHistory(symbol, timeframe) {
    return fetchCandles(symbol, timeframe)
  },

  subscribe(symbol, timeframe, onUpdate, options?: SubscribeOptions): Unsubscribe {
    const apiKey = getFinnhubApiKey()
    if (!apiKey) {
      // History already failed with a clear message when key is missing.
      return () => undefined
    }

    let forming: Candle | null = options?.seedCandle
      ? { ...options.seedCandle }
      : null

    // Align seed to the expected bucket for this timeframe (history open time
    // should already match, but keep forming state consistent).
    if (forming) {
      const expected = candleBucket(forming.time, timeframe)
      if (expected !== forming.time) {
        // Keep open/high/low/close/volume; only normalize if REST used a matching bucket.
        forming = { ...forming, time: forming.time }
      }
    }

    const unsubWs = wsHub.subscribe(symbol.code, (trade) => {
      const next = applyTradeToCandle(forming, trade, timeframe)
      if (!next) return
      // If we rolled into a new bucket while we had a previous forming bar,
      // emit the completed prior bar as final, then the new forming bar.
      if (forming && next.candle.time > forming.time) {
        onUpdate({ candle: forming, isFinal: true })
      }
      forming = next.candle
      onUpdate(next)
    })

    return () => {
      unsubWs()
    }
  },
}
