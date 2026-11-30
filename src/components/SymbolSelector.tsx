import { SYMBOLS } from '../data/symbols'
import type { SymbolInfo } from '../data/types'

interface SymbolSelectorProps {
  value: SymbolInfo
  onChange: (symbol: SymbolInfo) => void
}

export function SymbolSelector({ value, onChange }: SymbolSelectorProps) {
  const crypto = SYMBOLS.filter((s) => s.assetClass === 'crypto')
  const stocks = SYMBOLS.filter((s) => s.assetClass === 'stock')

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-xs font-medium uppercase tracking-wide text-slate-500">
        Crypto
      </span>
      {crypto.map((s) => (
        <SymbolButton key={s.id} symbol={s} active={s.id === value.id} onSelect={onChange} />
      ))}
      <span className="mx-1 h-4 w-px bg-slate-700" />
      <span className="mr-1 text-xs font-medium uppercase tracking-wide text-slate-500">
        Stocks
      </span>
      {stocks.map((s) => (
        <SymbolButton key={s.id} symbol={s} active={s.id === value.id} onSelect={onChange} />
      ))}
    </div>
  )
}

function SymbolButton({
  symbol,
  active,
  onSelect,
}: {
  symbol: SymbolInfo
  active: boolean
  onSelect: (s: SymbolInfo) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(symbol)}
      className={`rounded-md px-2.5 py-1 text-sm font-medium transition-colors ${
        active
          ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/40'
          : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`}
    >
      {symbol.label}
    </button>
  )
}
