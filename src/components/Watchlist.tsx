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
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-8 shrink-0 items-center justify-between border-b border-[var(--tp-border-soft)] px-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--tp-muted)]">
          Watchlist
        </span>
        <span className="tp-mono text-[10px] text-[var(--tp-muted)]">{symbols.length}</span>
      </div>

      <div className="tp-scroll min-h-0 flex-1 overflow-y-auto py-1">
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
            title="Stocks"
            symbols={stocks}
            activeId={activeId}
            onSelect={onSelect}
            onRemove={onRemove}
            canRemove={symbols.length > 1}
          />
        )}
      </div>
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
    <div className="mb-1">
      <p className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-[var(--tp-muted)]/80">
        {title}
      </p>
      <ul>
        {symbols.map((s) => {
          const active = s.id === activeId
          return (
            <li key={s.id} className="group flex h-8 items-stretch">
              <button
                type="button"
                onClick={() => onSelect(s)}
                className={`flex min-w-0 flex-1 items-center px-2 text-left text-[12px] transition-colors ${
                  active
                    ? 'bg-[var(--tp-accent)]/15 font-semibold text-[var(--tp-accent)]'
                    : 'text-[var(--tp-text)] hover:bg-white/[0.04]'
                }`}
              >
                <span className="truncate">{s.label}</span>
              </button>
              <button
                type="button"
                title={canRemove ? `Remove ${s.label}` : 'Keep at least one symbol'}
                disabled={!canRemove}
                onClick={() => onRemove(s.id)}
                className="w-6 text-[var(--tp-muted)] opacity-0 hover:bg-red-500/10 hover:text-[var(--tp-down)] group-hover:opacity-100 disabled:invisible"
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
