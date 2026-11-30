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

/**
 * TradingPai shell — TradingView-inspired chart terminal chrome
 * (original branding; no TV trademarks/assets).
 */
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
  const [indicatorsOpen, setIndicatorsOpen] = useState(true)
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
      setExportMsg('Chart not ready')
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
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--tp-bg)] text-[var(--tp-text)]">
      {/* ── Top bar ───────────────────────────────────────── */}
      <header
        className="relative z-40 flex shrink-0 items-center gap-2 border-b border-[var(--tp-border)] bg-[var(--tp-panel)] px-2"
        style={{ height: 'var(--tp-topbar-h)' }}
      >
        <div className="tp-brand flex shrink-0 items-baseline gap-1.5 pr-2">
          <span className="text-[15px] font-bold text-white">TradingPai</span>
          <span className="hidden text-[9px] font-semibold uppercase tracking-wider text-[var(--tp-muted)] sm:inline">
            chart
          </span>
        </div>

        <div className="h-5 w-px shrink-0 bg-[var(--tp-border)]" />

        <div className="flex min-w-0 items-center gap-1">
          <span className="hidden max-w-[100px] truncate text-[12px] font-bold text-white sm:inline">
            {focusedSymbol.label}
          </span>
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <div className="mr-1 flex overflow-hidden rounded border border-[var(--tp-border)]">
            <button
              type="button"
              onClick={() => setLayoutMode('1')}
              className={`h-7 px-2 text-[11px] font-semibold ${
                layoutMode === '1'
                  ? 'bg-white/10 text-white'
                  : 'text-[var(--tp-muted)] hover:bg-white/5'
              }`}
            >
              1
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('2')}
              className={`h-7 px-2 text-[11px] font-semibold ${
                layoutMode === '2'
                  ? 'bg-white/10 text-white'
                  : 'text-[var(--tp-muted)] hover:bg-white/5'
              }`}
            >
              2
            </button>
          </div>
          <button
            type="button"
            onClick={() => void handleExport()}
            className="h-7 px-2 text-[11px] font-medium text-[var(--tp-muted)] hover:bg-white/5 hover:text-white"
          >
            Export
          </button>
          <button
            type="button"
            onClick={() => setIndicatorsOpen((o) => !o)}
            aria-pressed={indicatorsOpen}
            className={`h-7 px-2 text-[11px] font-medium ${
              indicatorsOpen
                ? 'text-[var(--tp-accent)]'
                : 'text-[var(--tp-muted)] hover:text-white'
            }`}
          >
            Indicators
          </button>
          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            aria-expanded={settingsOpen}
            className={`h-7 px-2 text-[11px] font-medium ${
              settingsOpen
                ? 'text-[var(--tp-accent)]'
                : 'text-[var(--tp-muted)] hover:text-white'
            }`}
          >
            Theme
          </button>
        </div>

        <SettingsPanel
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onChange={setSettings}
        />
      </header>

      {/* ── Workspace ─────────────────────────────────────── */}
      <div className="flex min-h-0 flex-1">
        {/* Left drawing rail */}
        <aside
          className="flex shrink-0 flex-col border-r border-[var(--tp-border)] bg-[var(--tp-rail)]"
          style={{ width: 'var(--tp-rail-w)' }}
        >
          <DrawingToolbar
            orientation="vertical"
            tool={tool}
            onToolChange={setTool}
            selectedId={drawMeta.selectedId}
            drawingCount={drawMeta.count}
            onDeleteSelected={drawMeta.deleteSelected}
            onClearAll={drawMeta.clear}
          />
        </aside>

        {/* Chart stage */}
        <div className="flex min-w-0 flex-1 flex-col bg-[var(--tp-bg)]">
          <div
            className={`flex min-h-0 flex-1 ${dual ? 'flex-col xl:flex-row' : 'flex-col'}`}
          >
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
            {dual && (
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
            )}
          </div>
        </div>

        {/* Right watchlist + indicators */}
        <aside
          className="hidden min-h-0 shrink-0 flex-col border-l border-[var(--tp-border)] bg-[var(--tp-panel)] sm:flex"
          style={{ width: 'var(--tp-side-w)' }}
        >
          <div className="shrink-0 border-b border-[var(--tp-border-soft)]">
            <SymbolSearch
              watchlistIds={watchlistIds}
              onSelect={handleSearchSelect}
              onAddToWatchlist={handleAddWatch}
            />
          </div>
          <div className={`min-h-0 ${indicatorsOpen ? 'flex-[1.1]' : 'flex-1'}`}>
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
          {indicatorsOpen && (
            <div className="tp-scroll max-h-[42%] min-h-[140px] shrink-0 overflow-y-auto border-t border-[var(--tp-border)]">
              <IndicatorsPanel dense value={indicators} onChange={setIndicators} />
            </div>
          )}
        </aside>
      </div>

      {/* ── Status bar ────────────────────────────────────── */}
      <footer
        className="flex shrink-0 items-center gap-3 border-t border-[var(--tp-border)] bg-[var(--tp-panel)] px-2 text-[10px] text-[var(--tp-muted)]"
        style={{ height: 'var(--tp-statusbar-h)' }}
      >
        <span className="font-medium text-[var(--tp-text)]">{focusedSymbol.label}</span>
        <span>·</span>
        <span>{timeframe}</span>
        <span>·</span>
        <span className="capitalize">{focusedSymbol.assetClass}</span>
        {dual && (
          <>
            <span>·</span>
            <span>Focus {focus.toUpperCase()}</span>
          </>
        )}
        {exportMsg && (
          <>
            <span>·</span>
            <span className="text-[var(--tp-accent)]">{exportMsg}</span>
          </>
        )}
        <span className="ml-auto truncate">
          Binance · Alpha Vantage · MIT · TradingPai
        </span>
      </footer>
    </div>
  )
}
