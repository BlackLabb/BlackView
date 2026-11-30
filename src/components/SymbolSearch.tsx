import { useEffect, useId, useRef, useState } from 'react'
import { searchSymbols } from '../data/symbols'
import type { SymbolInfo } from '../data/types'

interface SymbolSearchProps {
  onSelect: (symbol: SymbolInfo) => void
  onAddToWatchlist: (symbol: SymbolInfo) => void
  watchlistIds: string[]
}

export function SymbolSearch({ onSelect, onAddToWatchlist, watchlistIds }: SymbolSearchProps) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const results = searchSymbols(query, 12)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  useEffect(() => {
    setActive(0)
  }, [query])

  const choose = (s: SymbolInfo) => {
    onSelect(s)
    setQuery('')
    setOpen(false)
  }

  return (
    <div ref={rootRef} className="relative min-w-[200px] flex-1">
      <label className="sr-only" htmlFor={`${listId}-input`}>
        Search symbols
      </label>
      <input
        id={`${listId}-input`}
        type="search"
        value={query}
        placeholder="Search symbols (BTC, AAPL…)"
        autoComplete="off"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (!open || results.length === 0) return
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(results.length - 1, i + 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(0, i - 1))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            const s = results[active]
            if (s) choose(s)
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
        className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500/50"
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-40 mt-1 max-h-64 w-full overflow-auto rounded-md border border-slate-700 bg-slate-900 py-1 shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">No matches</li>
          ) : (
            results.map((s, i) => {
              const inList = watchlistIds.includes(s.id)
              return (
                <li
                  key={s.id}
                  role="option"
                  aria-selected={i === active}
                  className={`flex items-center justify-between gap-2 px-2 py-1.5 text-sm ${
                    i === active ? 'bg-slate-800' : ''
                  }`}
                  onMouseEnter={() => setActive(i)}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 rounded px-1 py-0.5 text-left hover:text-white"
                    onClick={() => choose(s)}
                  >
                    <span className="font-medium text-slate-100">{s.label}</span>
                    <span className="truncate text-[10px] uppercase text-slate-500">
                      {s.assetClass}
                    </span>
                  </button>
                  <button
                    type="button"
                    title={inList ? 'Already in watchlist' : 'Add to watchlist'}
                    disabled={inList}
                    onClick={() => onAddToWatchlist(s)}
                    className="shrink-0 rounded px-2 py-0.5 text-[11px] font-medium text-sky-300 enabled:hover:bg-sky-500/10 disabled:text-slate-600"
                  >
                    {inList ? 'Added' : '+ Watch'}
                  </button>
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
