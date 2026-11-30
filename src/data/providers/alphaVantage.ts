import type {
  Candle,
  MarketDataProvider,
  SymbolInfo,
  Timeframe,
  Unsubscribe,
} from '../types'

const API_BASE = 'https://www.alphavantage.co/query'

/** Free-tier friendly poll interval (ms). Keep well under rate limits. */
const POLL_MS = 60_000

export function getAlphaVantageApiKey(): string {
  return (import.meta.env.VITE_ALPHA_VANTAGE_API_KEY as string | undefined)?.trim() ?? ''
}

export function hasAlphaVantageKey(): boolean {
  return getAlphaVantageApiKey().length > 0
}

function getApiKey(): string {
  return getAlphaVantageApiKey()
}

interface AvMeta {
  '1. Information'?: string
  '2. Symbol'?: string
  '3. Last Refreshed'?: string
  '4. Interval'?: string
  '5. Output Size'?: string
  '6. Time Zone'?: string
}

type AvSeries = Record<
  string,
  {
    '1. open': string
    '2. high': string
    '3. low': string
    '4. close': string
    '5. volume': string
  }
>

interface AvResponse {
  'Meta Data'?: AvMeta
  'Time Series (1min)'?: AvSeries
  'Time Series (5min)'?: AvSeries
  'Time Series (15min)'?: AvSeries
  'Time Series (60min)'?: AvSeries
  'Time Series (Daily)'?: AvSeries
  'Weekly Time Series'?: AvSeries
  'Monthly Time Series'?: AvSeries
  Note?: string
  Information?: string
  'Error Message'?: string
}

function parseSeries(series: AvSeries | undefined): Candle[] {
  if (!series) return []
  const candles: Candle[] = Object.entries(series).map(([datetime, bar]) => {
    // Alpha Vantage returns "YYYY-MM-DD" or "YYYY-MM-DD HH:MM:SS" in exchange local time.
    // Treat as UTC-ish wall clock for charting consistency.
    const iso = datetime.includes(' ')
      ? `${datetime.replace(' ', 'T')}Z`
      : `${datetime}T00:00:00Z`
    return {
      time: Math.floor(new Date(iso).getTime() / 1000),
      open: parseFloat(bar['1. open']),
      high: parseFloat(bar['2. high']),
      low: parseFloat(bar['3. low']),
      close: parseFloat(bar['4. close']),
      volume: parseFloat(bar['5. volume']),
    }
  })
  candles.sort((a, b) => a.time - b.time)
  return candles
}

function pickSeries(data: AvResponse, timeframe: Timeframe): AvSeries | undefined {
  switch (timeframe) {
    case '1m':
      return data['Time Series (1min)']
    case '5m':
      return data['Time Series (5min)']
    case '15m':
      return data['Time Series (15min)']
    case '1h':
    case '4h':
      return data['Time Series (60min)']
    case '1d':
      return data['Time Series (Daily)']
    case '1w':
      return data['Weekly Time Series']
    case '1M':
      return data['Monthly Time Series']
  }
}

/** Aggregate 60-minute bars into 4-hour candles. */
function aggregateTo4h(hourly: Candle[]): Candle[] {
  if (hourly.length === 0) return []
  const buckets = new Map<number, Candle[]>()
  for (const c of hourly) {
    // Floor to 4h UTC boundary
    const bucket = Math.floor(c.time / (4 * 3600)) * (4 * 3600)
    const list = buckets.get(bucket) ?? []
    list.push(c)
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

function buildUrl(symbol: SymbolInfo, timeframe: Timeframe, apiKey: string): string {
  const params = new URLSearchParams({ symbol: symbol.code, apikey: apiKey })

  switch (timeframe) {
    case '1m':
      params.set('function', 'TIME_SERIES_INTRADAY')
      params.set('interval', '1min')
      params.set('outputsize', 'compact')
      break
    case '5m':
      params.set('function', 'TIME_SERIES_INTRADAY')
      params.set('interval', '5min')
      params.set('outputsize', 'compact')
      break
    case '15m':
      params.set('function', 'TIME_SERIES_INTRADAY')
      params.set('interval', '15min')
      params.set('outputsize', 'compact')
      break
    case '1h':
    case '4h':
      params.set('function', 'TIME_SERIES_INTRADAY')
      params.set('interval', '60min')
      params.set('outputsize', 'compact')
      break
    case '1d':
      params.set('function', 'TIME_SERIES_DAILY')
      params.set('outputsize', 'compact')
      break
    case '1w':
      params.set('function', 'TIME_SERIES_WEEKLY')
      break
    case '1M':
      params.set('function', 'TIME_SERIES_MONTHLY')
      break
  }

  return `${API_BASE}?${params.toString()}`
}

async function fetchCandles(symbol: SymbolInfo, timeframe: Timeframe): Promise<Candle[]> {
  const apiKey = getApiKey()
  if (!apiKey) {
    throw new Error(
      'Missing VITE_ALPHA_VANTAGE_API_KEY. Copy .env.example to .env and add a free key from https://www.alphavantage.co/support/#api-key',
    )
  }

  const url = buildUrl(symbol, timeframe, apiKey)
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Alpha Vantage HTTP ${res.status}`)
  }
  const data = (await res.json()) as AvResponse

  if (data.Note || data.Information) {
    throw new Error(
      data.Note ??
        data.Information ??
        'Alpha Vantage rate limit or premium notice. Free tier is tightly limited — wait and retry.',
    )
  }
  if (data['Error Message']) {
    throw new Error(data['Error Message'])
  }

  let candles = parseSeries(pickSeries(data, timeframe))
  if (timeframe === '4h') {
    candles = aggregateTo4h(candles)
  }
  if (candles.length === 0) {
    throw new Error('Alpha Vantage returned no series data for this symbol/timeframe.')
  }
  return candles
}

export const alphaVantageProvider: MarketDataProvider = {
  id: 'alpha-vantage',

  fetchHistory(symbol, timeframe) {
    return fetchCandles(symbol, timeframe)
  },

  subscribe(symbol, timeframe, onUpdate): Unsubscribe {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const poll = async () => {
      if (cancelled) return
      try {
        const candles = await fetchCandles(symbol, timeframe)
        const last = candles[candles.length - 1]
        if (last && !cancelled) {
          onUpdate({ candle: last, isFinal: false })
        }
      } catch {
        // Keep polling; UI already surfaces initial load errors.
      }
      if (!cancelled) {
        timer = setTimeout(poll, POLL_MS)
      }
    }

    timer = setTimeout(poll, POLL_MS)

    return () => {
      cancelled = true
      if (timer !== undefined) clearTimeout(timer)
    }
  },
}
