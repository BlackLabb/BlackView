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
    <div ref={rootRef} className="relative w-full">
      <label className="sr-only" htmlFor={`${listId}-input`}>
        Search symbols
      </label>
      <input
        id={`${listId}-input`}
        type="search"
        value={query}
        placeholder="Symbol"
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
        className="h-8 w-full border-0 border-b border-[var(--tp-border-soft)] bg-transparent px-2 text-[12px] text-white outline-none placeholder:text-[var(--tp-muted)] focus:border-[var(--tp-accent)]/50"
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          className="tp-scroll absolute z-50 mt-0 max-h-56 w-full overflow-auto border border-[var(--tp-border)] bg-[var(--tp-panel-2)] shadow-xl"
        >
          {results.length === 0 ? (
            <li className="px-2 py-2 text-[12px] text-[var(--tp-muted)]">No matches</li>
          ) : (
            results.map((s, i) => {
              const inList = watchlistIds.includes(s.id)
              return (
                <li
                  key={s.id}
                  role="option"
                  aria-selected={i === active}
                  className={`flex h-8 items-center justify-between gap-1 px-1 ${
                    i === active ? 'bg-white/5' : ''
                  }`}
                  onMouseEnter={() => setActive(i)}
                >
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 items-center gap-2 px-1 text-left text-[12px]"
                    onClick={() => choose(s)}
                  >
                    <span className="font-semibold text-white">{s.label}</span>
                    <span className="text-[9px] uppercase text-[var(--tp-muted)]">
                      {s.assetClass}
                    </span>
                  </button>
                  <button
                    type="button"
                    title={inList ? 'Already in watchlist' : 'Add to watchlist'}
                    disabled={inList}
                    onClick={() => onAddToWatchlist(s)}
                    className="shrink-0 px-1.5 text-[10px] font-semibold text-[var(--tp-accent)] enabled:hover:bg-[var(--tp-accent)]/10 disabled:text-[var(--tp-muted)]"
                  >
                    {inList ? '✓' : '+'}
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
