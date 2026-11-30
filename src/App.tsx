import { useEffect, useState } from 'react'
import { Chart } from './components/Chart'
import { DrawingToolbar } from './components/DrawingToolbar'
import { IndicatorsPanel } from './components/IndicatorsPanel'
import { OhlcDisplay } from './components/OhlcDisplay'
import { SettingsPanel } from './components/SettingsPanel'
import { SymbolSelector } from './components/SymbolSelector'
import { TimeframeSelector } from './components/TimeframeSelector'
import { DEFAULT_SYMBOL } from './data/symbols'
import { DEFAULT_TIMEFRAME } from './data/timeframes'
import type { SymbolInfo, Timeframe } from './data/types'
import { useMarketData } from './hooks/useMarketData'
import {
  loadDrawingsForSymbol,
  saveDrawingsForSymbol,
  type Drawing,
  type DrawingTool,
} from './lib/drawings'
import {
  loadIndicators,
  saveIndicators,
  type IndicatorSettings,
} from './lib/indicators'
import { loadSettings, saveSettings, type ChartSettings } from './lib/settings'

export default function App() {
  const [symbol, setSymbol] = useState<SymbolInfo>(DEFAULT_SYMBOL)
  const [timeframe, setTimeframe] = useState<Timeframe>(DEFAULT_TIMEFRAME)
  const [settings, setSettings] = useState<ChartSettings>(() => loadSettings())
  const [indicators, setIndicators] = useState<IndicatorSettings>(() => loadIndicators())
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [tool, setTool] = useState<DrawingTool>('select')
  const [drawings, setDrawings] = useState<Drawing[]>(() =>
    loadDrawingsForSymbol(DEFAULT_SYMBOL.id),
  )
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const { candles, loading, error, live } = useMarketData(symbol, timeframe)

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    saveIndicators(indicators)
  }, [indicators])

  useEffect(() => {
    saveDrawingsForSymbol(symbol.id, drawings)
  }, [symbol.id, drawings])

  const handleSymbolChange = (next: SymbolInfo) => {
    saveDrawingsForSymbol(symbol.id, drawings)
    setSymbol(next)
    setDrawings(loadDrawingsForSymbol(next.id))
    setSelectedId(null)
    setTool('select')
  }

  const last = candles.length > 0 ? candles[candles.length - 1]! : null
  const prev = candles.length > 1 ? candles[candles.length - 2]! : null

  return (
    <div className="flex min-h-dvh flex-col bg-[#070a0e] text-slate-100">
      <header className="relative z-30 border-b border-slate-800/80 bg-[#0b0f14]/70 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex items-baseline gap-2">
              <h1 className="text-lg font-bold tracking-tight text-white">TradingPai</h1>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Phase 3
              </span>
            </div>
            <span className="hidden text-xs text-slate-500 sm:inline">
              Personal chart terminal · MIT
            </span>
          </div>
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
        <SettingsPanel
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onChange={setSettings}
        />
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-3 p-4">
        <div className="flex flex-col gap-3 rounded-lg border border-slate-800 bg-[#0b0f14] p-3 sm:flex-row sm:items-center sm:justify-between">
          <SymbolSelector value={symbol} onChange={handleSymbolChange} />
          <TimeframeSelector value={timeframe} onChange={setTimeframe} />
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
          <DrawingToolbar
            tool={tool}
            onToolChange={setTool}
            selectedId={selectedId}
            drawingCount={drawings.length}
            onDeleteSelected={() => {
              if (!selectedId) return
              setDrawings((ds) => ds.filter((d) => d.id !== selectedId))
              setSelectedId(null)
            }}
            onClearAll={() => {
              setDrawings([])
              setSelectedId(null)
            }}
          />
        </div>

        <div className="rounded-lg border border-slate-800 bg-[#0b0f14] p-3">
          <IndicatorsPanel value={indicators} onChange={setIndicators} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-3">
            <span className="text-base font-semibold text-white">{symbol.label}</span>
            <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-400">
              {symbol.assetClass}
            </span>
            <span className="text-xs text-slate-500">{timeframe}</span>
            {tool !== 'select' && (
              <span className="text-xs text-sky-400">
                Drawing {tool} —{' '}
                {tool === 'horizontal' ? 'click chart' : 'click two points'} (Esc cancel)
              </span>
            )}
          </div>
          <OhlcDisplay candle={last} prevClose={prev?.close} live={live} />
        </div>

        <div className="relative min-h-0 flex-1">
          {loading && (
            <div
              className="absolute inset-0 z-10 flex items-center justify-center rounded-lg text-sm text-slate-400"
              style={{ backgroundColor: `${settings.backgroundColor}cc` }}
            >
              Loading {symbol.label}…
            </div>
          )}
          {error && !loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg border border-red-900/50 bg-[#0b0f14] p-6">
              <div className="max-w-lg text-center">
                <p className="mb-1 text-sm font-semibold text-red-400">Failed to load data</p>
                <p className="text-sm leading-relaxed text-slate-400">{error}</p>
                {symbol.assetClass === 'stock' && (
                  <p className="mt-3 text-xs text-slate-500">
                    Stocks use Alpha Vantage free tier. Set{' '}
                    <code className="rounded bg-slate-800 px-1">VITE_ALPHA_VANTAGE_API_KEY</code> in{' '}
                    <code className="rounded bg-slate-800 px-1">.env</code> and watch the daily rate
                    limit.
                  </p>
                )}
              </div>
            </div>
          )}
          <div className="h-[min(78vh,820px)] min-h-[420px]">
            <Chart
              candles={candles}
              settings={settings}
              indicators={indicators}
              drawings={drawings}
              tool={tool}
              selectedId={selectedId}
              onDrawingsChange={setDrawings}
              onSelectDrawing={setSelectedId}
              onToolChange={setTool}
            />
          </div>
        </div>

        <footer className="pb-2 text-center text-[11px] text-slate-600">
          Crypto via Binance REST + WebSocket · Stocks via Alpha Vantage (polled) · Repo BlackView ·
          Product TradingPai
        </footer>
      </main>
    </div>
  )
}
