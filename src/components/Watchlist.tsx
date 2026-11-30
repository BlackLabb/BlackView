import type { SymbolInfo } from '../data/types'

interface WatchlistProps {
  symbols: SymbolInfo[]
  activeId: string
  onSelect: (symbol: SymbolInfo) => void
  onRemove: (symbolId: string) => void
}

export function Watchlist({ symbols, activeId, onSelect, onRemove }: WatchlistProps) {
  const crypto = symbols.filter((s) => s.assetClass === 'crypto')
  const stocks = symbols.filter((s) => s.assetClass === 'stock')

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Watchlist
        </span>
        <span className="text-[10px] text-slate-600">{symbols.length} symbols</span>
      </div>

      {crypto.length > 0 && (
        <WatchGroup
          title="Crypto"
          symbols={crypto}
          activeId={activeId}
          onSelect={onSelect}
          onRemove={onRemove}
          canRemove={symbols.length > 1}
        />
      )}
      {stocks.length > 0 && (
        <WatchGroup
          title="US stocks"
          symbols={stocks}
          activeId={activeId}
          onSelect={onSelect}
          onRemove={onRemove}
          canRemove={symbols.length > 1}
        />
      )}
    </div>
  )
}

function WatchGroup({
  title,
  symbols,
  activeId,
  onSelect,
  onRemove,
  canRemove,
}: {
  title: string
  symbols: SymbolInfo[]
  activeId: string
  onSelect: (s: SymbolInfo) => void
  onRemove: (id: string) => void
  canRemove: boolean
}) {
  return (
    <div>
      <p className="mb-1 px-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
        {title}
      </p>
      <ul className="space-y-0.5">
        {symbols.map((s) => {
          const active = s.id === activeId
          return (
            <li key={s.id} className="group flex items-center gap-1">
              <button
                type="button"
                onClick={() => onSelect(s)}
                className={`flex min-w-0 flex-1 items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/40'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="truncate font-medium">{s.label}</span>
              </button>
              <button
                type="button"
                title={canRemove ? `Remove ${s.label}` : 'Keep at least one symbol'}
                disabled={!canRemove}
                onClick={() => onRemove(s.id)}
                className="rounded px-1.5 py-1 text-sm leading-none text-slate-500 hover:bg-red-500/10 hover:text-red-300 disabled:invisible"
              >
                ×
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
