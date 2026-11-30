import type { Candle } from '../data/types'

export interface LinePoint {
  time: number
  value: number
}

export interface HistPoint {
  time: number
  value: number
}

export interface SmaConfig {
  enabled: boolean
  period: number
  color: string
}

export interface EmaConfig {
  enabled: boolean
  period: number
  color: string
}

export interface BbConfig {
  enabled: boolean
  period: number
  stdDev: number
  color: string
}

export interface RsiConfig {
  enabled: boolean
  period: number
  color: string
}

export interface MacdConfig {
  enabled: boolean
  fast: number
  slow: number
  signal: number
  macdColor: string
  signalColor: string
  histUpColor: string
  histDownColor: string
}

export interface IndicatorSettings {
  sma: SmaConfig
  ema: EmaConfig
  bb: BbConfig
  rsi: RsiConfig
  macd: MacdConfig
}

export const DEFAULT_INDICATORS: IndicatorSettings = {
  sma: { enabled: false, period: 20, color: '#38bdf8' },
  ema: { enabled: false, period: 50, color: '#f472b6' },
  bb: { enabled: false, period: 20, stdDev: 2, color: '#a78bfa' },
  rsi: { enabled: false, period: 14, color: '#fbbf24' },
  macd: {
    enabled: false,
    fast: 12,
    slow: 26,
    signal: 9,
    macdColor: '#22d3ee',
    signalColor: '#fb923c',
    histUpColor: '#22c55e',
    histDownColor: '#ef4444',
  },
}

const STORAGE_KEY = 'tradingpai.indicators.v1'

export function loadIndicators(): IndicatorSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(DEFAULT_INDICATORS)
    const parsed = JSON.parse(raw) as Partial<IndicatorSettings>
    return {
      sma: { ...DEFAULT_INDICATORS.sma, ...parsed.sma },
      ema: { ...DEFAULT_INDICATORS.ema, ...parsed.ema },
      bb: { ...DEFAULT_INDICATORS.bb, ...parsed.bb },
      rsi: { ...DEFAULT_INDICATORS.rsi, ...parsed.rsi },
      macd: { ...DEFAULT_INDICATORS.macd, ...parsed.macd },
    }
  } catch {
    return structuredClone(DEFAULT_INDICATORS)
  }
}

export function saveIndicators(settings: IndicatorSettings): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
}

function closes(candles: Candle[]): number[] {
  return candles.map((c) => c.close)
}

export function calcSMA(candles: Candle[], period: number): LinePoint[] {
  if (period < 1 || candles.length < period) return []
  const out: LinePoint[] = []
  let sum = 0
  const c = closes(candles)
  for (let i = 0; i < c.length; i++) {
    sum += c[i]!
    if (i >= period) sum -= c[i - period]!
    if (i >= period - 1) {
      out.push({ time: candles[i]!.time, value: sum / period })
    }
  }
  return out
}

export function calcEMA(candles: Candle[], period: number): LinePoint[] {
  if (period < 1 || candles.length < period) return []
  const c = closes(candles)
  const k = 2 / (period + 1)
  const out: LinePoint[] = []
  let ema = 0
  for (let i = 0; i < period; i++) ema += c[i]!
  ema /= period
  out.push({ time: candles[period - 1]!.time, value: ema })
  for (let i = period; i < c.length; i++) {
    ema = c[i]! * k + ema * (1 - k)
    out.push({ time: candles[i]!.time, value: ema })
  }
  return out
}

/** EMA over a numeric series aligned to candle times (for MACD signal). */
function emaSeries(values: { time: number; value: number }[], period: number): LinePoint[] {
  if (period < 1 || values.length < period) return []
  const k = 2 / (period + 1)
  let ema = 0
  for (let i = 0; i < period; i++) ema += values[i]!.value
  ema /= period
  const out: LinePoint[] = [{ time: values[period - 1]!.time, value: ema }]
  for (let i = period; i < values.length; i++) {
    ema = values[i]!.value * k + ema * (1 - k)
    out.push({ time: values[i]!.time, value: ema })
  }
  return out
}

export function calcBollinger(
  candles: Candle[],
  period: number,
  stdDev: number,
): { middle: LinePoint[]; upper: LinePoint[]; lower: LinePoint[] } {
  if (period < 1 || candles.length < period) {
    return { middle: [], upper: [], lower: [] }
  }
  const c = closes(candles)
  const middle: LinePoint[] = []
  const upper: LinePoint[] = []
  const lower: LinePoint[] = []
  for (let i = period - 1; i < c.length; i++) {
    let sum = 0
    for (let j = i - period + 1; j <= i; j++) sum += c[j]!
    const mean = sum / period
    let variance = 0
    for (let j = i - period + 1; j <= i; j++) {
      const d = c[j]! - mean
      variance += d * d
    }
    const sd = Math.sqrt(variance / period)
    const t = candles[i]!.time
    middle.push({ time: t, value: mean })
    upper.push({ time: t, value: mean + stdDev * sd })
    lower.push({ time: t, value: mean - stdDev * sd })
  }
  return { middle, upper, lower }
}

/** Wilder RSI */
export function calcRSI(candles: Candle[], period: number): LinePoint[] {
  if (period < 1 || candles.length < period + 1) return []
  const c = closes(candles)
  let avgGain = 0
  let avgLoss = 0
  for (let i = 1; i <= period; i++) {
    const ch = c[i]! - c[i - 1]!
    if (ch >= 0) avgGain += ch
    else avgLoss -= ch
  }
  avgGain /= period
  avgLoss /= period
  const out: LinePoint[] = []
  const rsiAt = (gain: number, loss: number, time: number) => {
    if (loss === 0) out.push({ time, value: 100 })
    else {
      const rs = gain / loss
      out.push({ time, value: 100 - 100 / (1 + rs) })
    }
  }
  rsiAt(avgGain, avgLoss, candles[period]!.time)
  for (let i = period + 1; i < c.length; i++) {
    const ch = c[i]! - c[i - 1]!
    const gain = ch > 0 ? ch : 0
    const loss = ch < 0 ? -ch : 0
    avgGain = (avgGain * (period - 1) + gain) / period
    avgLoss = (avgLoss * (period - 1) + loss) / period
    rsiAt(avgGain, avgLoss, candles[i]!.time)
  }
  return out
}

export function calcMACD(
  candles: Candle[],
  fast: number,
  slow: number,
  signal: number,
): { macd: LinePoint[]; signal: LinePoint[]; hist: HistPoint[] } {
  if (fast < 1 || slow < 1 || signal < 1 || fast >= slow) {
    return { macd: [], signal: [], hist: [] }
  }
  const fastEma = calcEMA(candles, fast)
  const slowEma = calcEMA(candles, slow)
  if (slowEma.length === 0) return { macd: [], signal: [], hist: [] }

  const slowMap = new Map(slowEma.map((p) => [p.time, p.value]))
  const macdLine: LinePoint[] = []
  for (const p of fastEma) {
    const s = slowMap.get(p.time)
    if (s == null) continue
    macdLine.push({ time: p.time, value: p.value - s })
  }
  const signalLine = emaSeries(macdLine, signal)
  const sigMap = new Map(signalLine.map((p) => [p.time, p.value]))
  const hist: HistPoint[] = []
  for (const p of macdLine) {
    const sig = sigMap.get(p.time)
    if (sig == null) continue
    hist.push({ time: p.time, value: p.value - sig })
  }
  return { macd: macdLine, signal: signalLine, hist }
}

export function clampPeriod(n: number, min = 1, max = 500): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, Math.round(n)))
}
