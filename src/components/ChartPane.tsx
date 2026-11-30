import { useEffect, useState, type RefObject } from 'react'
import type { SymbolInfo, Timeframe } from '../data/types'
import { useMarketData } from '../hooks/useMarketData'
import {
  loadDrawingsForSymbol,
  saveDrawingsForSymbol,
  type Drawing,
  type DrawingTool,
} from '../lib/drawings'
import type { IndicatorSettings } from '../lib/indicators'
import type { ChartSettings } from '../lib/settings'
import { Chart, type ChartHandle } from './Chart'
import { ChartStatus } from './ChartStatus'
import { OhlcDisplay } from './OhlcDisplay'

interface ChartPaneProps {
  symbol: SymbolInfo
  timeframe: Timeframe
  settings: ChartSettings
  indicators: IndicatorSettings
  tool: DrawingTool
  onToolChange: (tool: DrawingTool) => void
  focused: boolean
  onFocus: () => void
  symbolOptions?: SymbolInfo[]
  onSymbolChange?: (symbol: SymbolInfo) => void
  label?: string
  chartRef?: RefObject<ChartHandle | null>
  onDrawingsMeta?: (meta: {
    selectedId: string | null
    count: number
    clear: () => void
    deleteSelected: () => void
  }) => void
}

/** One chart workspace: market data, OHLC, drawings, and status for a symbol. */
export function ChartPane({
  symbol,
  timeframe,
  settings,
  indicators,
  tool,
  onToolChange,
  focused,
  onFocus,
  symbolOptions,
  onSymbolChange,
  label,
  chartRef,
  onDrawingsMeta,
}: ChartPaneProps) {
  const [drawings, setDrawings] = useState<Drawing[]>(() => loadDrawingsForSymbol(symbol.id))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { candles, loading, refreshing, error, live, retry } = useMarketData(symbol, timeframe)

  useEffect(() => {
    setDrawings(loadDrawingsForSymbol(symbol.id))
    setSelectedId(null)
  }, [symbol.id])

  useEffect(() => {
    saveDrawingsForSymbol(symbol.id, drawings)
  }, [symbol.id, drawings])

  useEffect(() => {
    if (!focused || !onDrawingsMeta) return
    onDrawingsMeta({
      selectedId,
      count: drawings.length,
      clear: () => {
        setDrawings([])
        setSelectedId(null)
      },
      deleteSelected: () => {
        if (!selectedId) return
        setDrawings((ds) => ds.filter((d) => d.id !== selectedId))
        setSelectedId(null)
      },
    })
  }, [focused, selectedId, drawings, onDrawingsMeta])

  const last = candles.length > 0 ? candles[candles.length - 1]! : null
  const prev = candles.length > 1 ? candles[candles.length - 2]! : null

  return (
    <div
      className={`flex min-w-0 flex-1 flex-col gap-2 rounded-lg border p-2 transition-colors ${
        focused ? 'border-sky-500/50 bg-[#0b0f14]' : 'border-slate-800 bg-[#0b0f14]/80'
      }`}
      onMouseDown={onFocus}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          {label && (
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-400">
              {label}
            </span>
          )}
          {symbolOptions && onSymbolChange ? (
            <select
              value={symbol.id}
              onChange={(e) => {
                const next = symbolOptions.find((s) => s.id === e.target.value)
                if (next) onSymbolChange(next)
              }}
              onMouseDown={onFocus}
              className="max-w-[140px] truncate rounded border border-slate-700 bg-slate-950 px-2 py-1 text-sm font-semibold text-white outline-none focus:border-sky-500/50"
            >
              {symbolOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-semibold text-white">{symbol.label}</span>
          )}
          <span className="rounded bg-slate-800/80 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-400">
            {symbol.assetClass}
          </span>
          <span className="text-xs text-slate-500">{timeframe}</span>
          {focused && tool !== 'select' && (
            <span className="text-xs text-sky-400">Drawing…</span>
          )}
        </div>
        <OhlcDisplay candle={last} prevClose={prev?.close} live={live} />
      </div>

      <div className="relative min-h-0 flex-1">
        <ChartStatus
          symbol={symbol}
          loading={loading}
          refreshing={refreshing}
          error={error}
          onRetry={retry}
          backgroundColor={settings.backgroundColor}
        />
        <div className="h-full min-h-[280px]">
          <Chart
            ref={chartRef}
            candles={candles}
            settings={settings}
            indicators={indicators}
            drawings={drawings}
            tool={tool}
            selectedId={selectedId}
            onDrawingsChange={setDrawings}
            onSelectDrawing={setSelectedId}
            onToolChange={onToolChange}
            interactive={focused}
          />
        </div>
      </div>
    </div>
  )
}
