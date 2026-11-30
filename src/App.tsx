import { useEffect, useMemo, useRef, useState } from 'react'
import { ChartPane } from './components/ChartPane'
import type { ChartHandle } from './components/Chart'
import { DrawingToolbar } from './components/DrawingToolbar'
import { IndicatorsPanel } from './components/IndicatorsPanel'
import { SettingsPanel } from './components/SettingsPanel'
import { SymbolSearch } from './components/SymbolSearch'
import { TimeframeSelector } from './components/TimeframeSelector'
import { Watchlist } from './components/Watchlist'
import { DEFAULT_SYMBOL, getSymbolById } from './data/symbols'
import { DEFAULT_TIMEFRAME } from './data/timeframes'
import type { SymbolInfo, Timeframe } from './data/types'
import type { DrawingTool } from './lib/drawings'
import {
  loadIndicators,
  saveIndicators,
  type IndicatorSettings,
} from './lib/indicators'
import {
  loadLayoutMode,
  loadSecondarySymbolId,
  saveLayoutMode,
  saveSecondarySymbolId,
  type LayoutMode,
} from './lib/layout'
import { loadSettings, saveSettings, type ChartSettings } from './lib/settings'
import {
  addToWatchlist,
  loadActiveSymbolId,
  loadWatchlistIds,
  removeFromWatchlist,
  resolveWatchlist,
  saveActiveSymbolId,
  saveWatchlistIds,
} from './lib/watchlist'

type FocusPane = 'a' | 'b'

export default function App() {
  const [watchlistIds, setWatchlistIds] = useState<string[]>(() => loadWatchlistIds())
  const [symbolA, setSymbolA] = useState<SymbolInfo>(() => {
    const ids = loadWatchlistIds()
    return getSymbolById(loadActiveSymbolId(ids)) ?? DEFAULT_SYMBOL
  })
  const [symbolB, setSymbolB] = useState<SymbolInfo>(() => {
    const ids = loadWatchlistIds()
    const primary = loadActiveSymbolId(ids)
    const secondaryId = loadSecondarySymbolId(
      ids.find((id) => id !== primary) ?? ids[0] ?? DEFAULT_SYMBOL.id,
    )
    return getSymbolById(secondaryId) ?? getSymbolById(ids[1] ?? ids[0]!) ?? DEFAULT_SYMBOL
  })
  const [timeframe, setTimeframe] = useState<Timeframe>(DEFAULT_TIMEFRAME)
  const [settings, setSettings] = useState<ChartSettings>(() => loadSettings())
  const [indicators, setIndicators] = useState<IndicatorSettings>(() => loadIndicators())
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(() => loadLayoutMode())
  const [focus, setFocus] = useState<FocusPane>('a')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tool, setTool] = useState<DrawingTool>('select')
  const [exportMsg, setExportMsg] = useState<string | null>(null)
  const [drawMeta, setDrawMeta] = useState<{
    selectedId: string | null
    count: number
    clear: () => void
    deleteSelected: () => void
  }>({
    selectedId: null,
    count: 0,
    clear: () => undefined,
    deleteSelected: () => undefined,
  })

  const chartARef = useRef<ChartHandle | null>(null)
  const chartBRef = useRef<ChartHandle | null>(null)

  const watchlist = useMemo(() => resolveWatchlist(watchlistIds), [watchlistIds])
  const dual = layoutMode === '2'
  const focusedSymbol = focus === 'a' || !dual ? symbolA : symbolB

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    saveIndicators(indicators)
  }, [indicators])

  useEffect(() => {
    saveWatchlistIds(watchlistIds)
  }, [watchlistIds])

  useEffect(() => {
    saveActiveSymbolId(symbolA.id)
  }, [symbolA.id])

  useEffect(() => {
    saveSecondarySymbolId(symbolB.id)
  }, [symbolB.id])

  useEffect(() => {
    saveLayoutMode(layoutMode)
  }, [layoutMode])

  const handlePrimarySymbol = (next: SymbolInfo) => {
    setSymbolA(next)
    setFocus('a')
    setTool('select')
  }

  const handleAddWatch = (s: SymbolInfo) => {
    setWatchlistIds((ids) => addToWatchlist(ids, s.id))
  }

  const handleRemoveWatch = (id: string) => {
    setWatchlistIds((ids) => {
      const next = removeFromWatchlist(ids, id)
      if (id === symbolA.id) {
        const fallback = getSymbolById(next[0]!) ?? DEFAULT_SYMBOL
        setSymbolA(fallback)
        setFocus('a')
        setTool('select')
      }
      if (id === symbolB.id) {
        const fallback =
          getSymbolById(next.find((x) => x !== symbolA.id) ?? next[0]!) ?? DEFAULT_SYMBOL
        setSymbolB(fallback)
      }
      return next
    })
  }

  const handleSearchSelect = (s: SymbolInfo) => {
    setWatchlistIds((ids) => addToWatchlist(ids, s.id))
    if (dual && focus === 'b') {
      setSymbolB(s)
      setTool('select')
    } else {
      handlePrimarySymbol(s)
    }
  }

  const handleExport = async () => {
    setExportMsg(null)
    const handle = dual && focus === 'b' ? chartBRef.current : chartARef.current
    const sym = focusedSymbol
    if (!handle) {
      setExportMsg('Chart not ready — try again in a moment.')
      return
    }
    try {
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
      await handle.exportPng(`tradingpai-${sym.id}-${timeframe}-${stamp}.png`)
      setExportMsg(`Exported ${sym.label}`)
      window.setTimeout(() => setExportMsg(null), 2500)
    } catch (err) {
      setExportMsg(err instanceof Error ? err.message : String(err))
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#070a0e] text-slate-100">
      <header className="relative z-30 border-b border-slate-800/80 bg-[#0b0f14]/70 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">TradingPai</h1>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Phase 5
              </span>
            </div>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Personal chart terminal · MIT
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-slate-700 p-0.5">
              <button
                type="button"
                onClick={() => setLayoutMode('1')}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  layoutMode === '1'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                1 chart
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('2')}
                className={`rounded px-2.5 py-1 text-xs font-semibold ${
                  layoutMode === '2'
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                2 charts
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Export PNG
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              aria-expanded={settingsOpen}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                settingsOpen
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {settingsOpen ? 'Hide settings' : 'Settings'}
            </button>
          </div>
        </div>
        {exportMsg && (
          <p className="mx-auto mt-2 max-w-[1600px] text-xs text-slate-400">{exportMsg}</p>
        )}
        <SettingsPanel
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onChange={setSettings}
        />
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 p-4 lg:flex-row lg:items-start">
        <aside className="flex w-full shrink-0 flex-col gap-3 lg:sticky lg:top-4 lg:w-56">
          <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
            <SymbolSearch
              watchlistIds={watchlistIds}
              onSelect={handleSearchSelect}
              onAddToWatchlist={handleAddWatch}
            />
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
            <Watchlist
              symbols={watchlist}
              activeId={focusedSymbol.id}
              onSelect={(s) => {
                if (dual && focus === 'b') {
                  setSymbolB(s)
                  setTool('select')
                } else {
                  handlePrimarySymbol(s)
                }
              }}
              onRemove={handleRemoveWatch}
            />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#0b0f14] p-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Timeframe
              </p>
              <div className="mt-1.5">
                <TimeframeSelector value={timeframe} onChange={setTimeframe} />
              </div>
            </div>
            {dual && (
              <p className="text-xs text-slate-500">
                Click a pane to focus drawings / export / watchlist selection.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
            <DrawingToolbar
              tool={tool}
              onToolChange={setTool}
              selectedId={drawMeta.selectedId}
              drawingCount={drawMeta.count}
              onDeleteSelected={drawMeta.deleteSelected}
              onClearAll={drawMeta.clear}
            />
            <p className="mt-2 text-[11px] text-slate-500">
              Drawings are per symbol and apply to the focused pane (A/B in dual layout).
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
            <IndicatorsPanel value={indicators} onChange={setIndicators} />
          </div>

          <div
            className={`flex gap-3 ${dual ? 'flex-col xl:flex-row' : 'flex-col'}`}
            style={{ height: dual ? 'min(85vh, 920px)' : 'min(78vh, 820px)' }}
          >
            <div className="flex min-h-[320px] min-w-0 flex-1 flex-col">
              <ChartPane
                label={dual ? 'A' : undefined}
                symbol={symbolA}
                timeframe={timeframe}
                settings={settings}
                indicators={indicators}
                tool={tool}
                onToolChange={setTool}
                focused={focus === 'a' || !dual}
                onFocus={() => setFocus('a')}
                symbolOptions={dual ? watchlist : undefined}
                onSymbolChange={dual ? handlePrimarySymbol : undefined}
                chartRef={chartARef}
                onDrawingsMeta={setDrawMeta}
              />
            </div>
            {dual && (
              <div className="flex min-h-[320px] min-w-0 flex-1 flex-col">
                <ChartPane
                  label="B"
                  symbol={symbolB}
                  timeframe={timeframe}
                  settings={settings}
                  indicators={indicators}
                  tool={tool}
                  onToolChange={setTool}
                  focused={focus === 'b'}
                  onFocus={() => setFocus('b')}
                  symbolOptions={watchlist}
                  onSymbolChange={(s) => {
                    setSymbolB(s)
                    setTool('select')
                  }}
                  chartRef={chartBRef}
                  onDrawingsMeta={setDrawMeta}
                />
              </div>
            )}
          </div>

          <footer className="pb-2 text-center text-[11px] text-slate-600">
            Crypto via Binance REST + WebSocket · Stocks via Alpha Vantage (polled) · Repo BlackView
            · Product TradingPai
          </footer>
        </div>
      </main>
    </div>
  )
}
