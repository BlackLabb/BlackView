import type { SymbolInfo } from '../data/types'

interface ChartStatusProps {
  symbol: SymbolInfo
  loading: boolean
  refreshing: boolean
  error: string | null
  onRetry: () => void
  backgroundColor: string
}

export function ChartStatus({
  symbol,
  loading,
  refreshing,
  error,
  onRetry,
  backgroundColor,
}: ChartStatusProps) {
  if (refreshing && !error) {
    return (
      <div className="pointer-events-none absolute right-2 top-2 z-10 border border-[var(--tp-border)] bg-[var(--tp-panel)]/90 px-2 py-1 text-[10px] text-[var(--tp-text)]">
        <span className="mr-1.5 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--tp-accent)]" />
        Refreshing…
      </div>
    )
  }

  if (loading) {
    return (
      <div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3"
        style={{ backgroundColor: `${backgroundColor}e6` }}
        role="status"
        aria-live="polite"
      >
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--tp-border)] border-t-[var(--tp-accent)]" />
        <div className="text-center">
          <p className="text-[13px] font-medium text-white">Loading {symbol.label}</p>
          <p className="mt-1 text-[11px] text-[var(--tp-muted)]">
            {symbol.assetClass === 'crypto'
              ? 'Fetching Binance klines…'
              : 'Fetching Finnhub candles…'}
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--tp-bg)]/95 p-6">
        <div className="max-w-lg text-center">
          <p className="mb-1 text-[13px] font-semibold text-[var(--tp-down)]">
            Failed to load {symbol.label}
          </p>
          <p className="text-[12px] leading-relaxed text-[var(--tp-muted)]">{error}</p>
          {symbol.assetClass === 'stock' && (
            <p className="mt-3 text-[11px] text-[var(--tp-muted)]">
              Set <code className="bg-white/5 px-1">VITE_FINNHUB_API_KEY</code> in{' '}
              <code className="bg-white/5 px-1">.env</code> (free key at finnhub.io) and restart
              the dev server. Optional fallback:{' '}
              <code className="bg-white/5 px-1">VITE_ALPHA_VANTAGE_API_KEY</code>.
            </p>
          )}
          {symbol.assetClass === 'crypto' && (
            <p className="mt-3 text-[11px] text-[var(--tp-muted)]">
              Check access to <code className="bg-white/5 px-1">*.binance.vision</code>.
            </p>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 border border-[var(--tp-border)] bg-[var(--tp-panel)] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-white/5"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return null
}
