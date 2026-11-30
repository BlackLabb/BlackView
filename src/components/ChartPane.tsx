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

/** One chart workspace with TV-like OHLC overlay on the chart surface. */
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
      className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-colors ${
        focused
          ? 'ring-1 ring-inset ring-[var(--tp-accent)]/50'
          : 'ring-1 ring-inset ring-[var(--tp-border-soft)]'
      }`}
      onMouseDown={onFocus}
    >
      <div className="relative min-h-0 flex-1">
        {/* TV-style legend strip over the chart */}
        <div className="pointer-events-none absolute left-2 top-2 z-[6] max-w-[calc(100%-1rem)]">
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-2 gap-y-1 rounded bg-[var(--tp-panel)]/80 px-2 py-1.5 backdrop-blur-sm">
            {label && (
              <span className="rounded bg-white/5 px-1 py-0.5 text-[10px] font-bold uppercase text-[var(--tp-muted)]">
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
                className="max-w-[120px] truncate rounded border-0 bg-transparent py-0 text-xs font-bold text-white outline-none"
              >
                {symbolOptions.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[var(--tp-panel)]">
                    {s.label}
                  </option>
                ))}
              </select>
            ) : (
              <span className="text-xs font-bold text-white">{symbol.label}</span>
            )}
            <span className="text-[10px] uppercase text-[var(--tp-muted)]">{symbol.assetClass}</span>
            <span className="text-[10px] text-[var(--tp-muted)]">· {timeframe}</span>
            {focused && tool !== 'select' && (
              <span className="text-[10px] text-[var(--tp-accent)]">drawing</span>
            )}
            <OhlcDisplay candle={last} prevClose={prev?.close} live={live} compact />
          </div>
        </div>

        <ChartStatus
          symbol={symbol}
          loading={loading}
          refreshing={refreshing}
          error={error}
          onRetry={retry}
          backgroundColor={settings.backgroundColor}
        />
        <div className="h-full min-h-[200px]">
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
