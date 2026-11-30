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
      <div className="pointer-events-none absolute left-3 top-3 z-10 rounded-md border border-slate-700/80 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-300 shadow">
        <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-sky-400" />
        Refreshing {symbol.label}…
      </div>
    )
  }

  if (loading) {
    return (
      <div
        className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 rounded-lg"
        style={{ backgroundColor: `${backgroundColor}e6` }}
        role="status"
        aria-live="polite"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-600 border-t-sky-400" />
        <div className="text-center">
          <p className="text-sm font-medium text-slate-200">Loading {symbol.label}</p>
          <p className="mt-1 text-xs text-slate-500">
            {symbol.assetClass === 'crypto'
              ? 'Fetching Binance klines…'
              : 'Fetching Alpha Vantage series…'}
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg border border-red-900/50 bg-[#0b0f14]/95 p-6">
        <div className="max-w-lg text-center">
          <p className="mb-1 text-sm font-semibold text-red-400">Failed to load {symbol.label}</p>
          <p className="text-sm leading-relaxed text-slate-400">{error}</p>
          {symbol.assetClass === 'stock' && (
            <p className="mt-3 text-xs text-slate-500">
              Stocks use Alpha Vantage free tier. Set{' '}
              <code className="rounded bg-slate-800 px-1">VITE_ALPHA_VANTAGE_API_KEY</code> in{' '}
              <code className="rounded bg-slate-800 px-1">.env</code>, restart the dev server, and
              mind the daily rate limit.
            </p>
          )}
          {symbol.assetClass === 'crypto' && (
            <p className="mt-3 text-xs text-slate-500">
              Check network access to Binance market-data hosts (
              <code className="rounded bg-slate-800 px-1">*.binance.vision</code>).
            </p>
          )}
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-md border border-slate-600 bg-slate-900 px-4 py-1.5 text-xs font-semibold text-slate-100 hover:bg-slate-800"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  return null
}
