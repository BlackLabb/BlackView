export function formatPrice(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  const abs = Math.abs(value)
  const d = abs >= 1000 ? 2 : abs >= 1 ? Math.min(4, digits + 1) : 6
  return value.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: d,
  })
}

export function formatVolume(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`
  return value.toFixed(2)
}

export function formatChangePct(open: number, close: number): {
  text: string
  positive: boolean
  zero: boolean
} {
  if (!Number.isFinite(open) || !Number.isFinite(close) || open === 0) {
    return { text: '—', positive: false, zero: true }
  }
  const pct = ((close - open) / open) * 100
  const zero = Math.abs(pct) < 1e-8
  const positive = pct >= 0
  const sign = positive ? '+' : ''
  return { text: `${sign}${pct.toFixed(2)}%`, positive, zero }
}
