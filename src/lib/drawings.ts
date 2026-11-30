export type DrawingType = 'trend' | 'horizontal' | 'rectangle' | 'fibonacci'

export type DrawingTool = 'select' | DrawingType

export interface ChartPoint {
  /** Unix seconds (UTCTimestamp) */
  time: number
  price: number
}

export interface Drawing {
  id: string
  type: DrawingType
  /** Two anchor points (horizontal uses both times + shared price from p0) */
  points: [ChartPoint, ChartPoint]
  color: string
}

export const DRAWING_COLORS: Record<DrawingType, string> = {
  trend: '#60a5fa',
  horizontal: '#f472b6',
  rectangle: '#a78bfa',
  fibonacci: '#fbbf24',
}

export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const

const STORAGE_KEY = 'tradingpai.drawings.v1'

/** All drawings keyed by symbol id — shared across asset classes. */
export type DrawingStore = Record<string, Drawing[]>

export function createDrawingId(): string {
  return `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function loadDrawingStore(): DrawingStore {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as DrawingStore
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

export function saveDrawingStore(store: DrawingStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
}

export function loadDrawingsForSymbol(symbolId: string): Drawing[] {
  return loadDrawingStore()[symbolId] ?? []
}

export function saveDrawingsForSymbol(symbolId: string, drawings: Drawing[]): void {
  const store = loadDrawingStore()
  if (drawings.length === 0) {
    delete store[symbolId]
  } else {
    store[symbolId] = drawings
  }
  saveDrawingStore(store)
}

export function translateDrawing(drawing: Drawing, dTime: number, dPrice: number): Drawing {
  return {
    ...drawing,
    points: [
      { time: drawing.points[0].time + dTime, price: drawing.points[0].price + dPrice },
      { time: drawing.points[1].time + dTime, price: drawing.points[1].price + dPrice },
    ],
  }
}

export function fibPrices(p0: ChartPoint, p1: ChartPoint): { level: number; price: number }[] {
  const high = Math.max(p0.price, p1.price)
  const low = Math.min(p0.price, p1.price)
  const range = high - low
  // Retracement from high toward low (standard when drawing high→low or either direction)
  return FIB_LEVELS.map((level) => ({
    level,
    price: high - range * level,
  }))
}
