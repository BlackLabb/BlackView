import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { Candle } from '../data/types'
import {
  syncIndicatorSeries,
  type IndicatorSeriesRefs,
} from '../lib/chart-indicators'
import type { Drawing, DrawingTool } from '../lib/drawings'
import { exportChartPng } from '../lib/export-chart'
import type { IndicatorSettings } from '../lib/indicators'
import { withAlpha, type ChartSettings } from '../lib/settings'
import { DrawingOverlay } from './DrawingOverlay'

export interface ChartHandle {
  exportPng: (filename: string) => Promise<void>
}

interface ChartProps {
  candles: Candle[]
  settings: ChartSettings
  indicators: IndicatorSettings
  drawings: Drawing[]
  tool: DrawingTool
  selectedId: string | null
  onDrawingsChange: (drawings: Drawing[]) => void
  onSelectDrawing: (id: string | null) => void
  onToolChange: (tool: DrawingTool) => void
  /** When false, drawing tools are forced to select (used for unfocused dual pane). */
  interactive?: boolean
}

export const Chart = forwardRef<ChartHandle, ChartProps>(function Chart(
  {
    candles,
    settings,
    indicators,
    drawings,
    tool,
    selectedId,
    onDrawingsChange,
    onSelectDrawing,
    onToolChange,
    interactive = true,
  },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const indicatorRefs = useRef<IndicatorSeriesRefs>({})
  const drawingSvgRef = useRef<SVGSVGElement | null>(null)
  const fittedRef = useRef(false)
  const [chartApi, setChartApi] = useState<IChartApi | null>(null)
  const [seriesApi, setSeriesApi] = useState<ISeriesApi<'Candlestick'> | null>(null)

  useImperativeHandle(ref, () => ({
    exportPng: async (filename: string) => {
      const chart = chartRef.current
      if (!chart) throw new Error('Chart is not ready yet.')
      await exportChartPng(chart, filename, drawingSvgRef.current)
    },
  }))

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: settings.backgroundColor },
        textColor: settings.textColor,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      },
      grid: {
        vertLines: { color: settings.gridColor },
        horzLines: { color: settings.gridColor },
      },
      crosshair: {
        vertLine: { color: settings.textColor, labelBackgroundColor: settings.axisColor },
        horzLine: { color: settings.textColor, labelBackgroundColor: settings.axisColor },
      },
      rightPriceScale: {
        borderColor: settings.axisColor,
      },
      timeScale: {
        borderColor: settings.axisColor,
        timeVisible: true,
        secondsVisible: false,
      },
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: settings.upColor,
      downColor: settings.downColor,
      borderUpColor: settings.upBorderColor,
      borderDownColor: settings.downBorderColor,
      wickUpColor: settings.upWickColor,
      wickDownColor: settings.downWickColor,
    })

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    })
    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries
    fittedRef.current = false
    setChartApi(chart)
    setSeriesApi(candleSeries)

    return () => {
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
      indicatorRefs.current = {}
      setChartApi(null)
      setSeriesApi(null)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return

    chart.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: settings.backgroundColor },
        textColor: settings.textColor,
      },
      grid: {
        vertLines: { color: settings.gridColor },
        horzLines: { color: settings.gridColor },
      },
      crosshair: {
        vertLine: { color: settings.textColor, labelBackgroundColor: settings.axisColor },
        horzLine: { color: settings.textColor, labelBackgroundColor: settings.axisColor },
      },
      rightPriceScale: {
        borderColor: settings.axisColor,
      },
      timeScale: {
        borderColor: settings.axisColor,
      },
    })

    candleSeriesRef.current?.applyOptions({
      upColor: settings.upColor,
      downColor: settings.downColor,
      borderUpColor: settings.upBorderColor,
      borderDownColor: settings.downBorderColor,
      wickUpColor: settings.upWickColor,
      wickDownColor: settings.downWickColor,
    })
  }, [settings])

  useEffect(() => {
    const candleSeries = candleSeriesRef.current
    const volumeSeries = volumeSeriesRef.current
    const chart = chartRef.current
    if (!candleSeries || !volumeSeries || !chart) return

    // Guard empty / invalid candles so lightweight-charts never sees NaNs.
    const clean = candles.filter(
      (c) =>
        Number.isFinite(c.time) &&
        Number.isFinite(c.open) &&
        Number.isFinite(c.high) &&
        Number.isFinite(c.low) &&
        Number.isFinite(c.close) &&
        Number.isFinite(c.volume),
    )

    const candleData = clean.map((c) => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }))

    const volumeData = clean.map((c) => ({
      time: c.time as UTCTimestamp,
      value: c.volume,
      color:
        c.close >= c.open
          ? withAlpha(settings.volumeUpColor)
          : withAlpha(settings.volumeDownColor),
    }))

    candleSeries.setData(candleData)
    volumeSeries.setData(volumeData)

    indicatorRefs.current = syncIndicatorSeries(
      chart,
      clean,
      indicators,
      indicatorRefs.current,
    )

    if (clean.length > 0 && !fittedRef.current) {
      chart.timeScale().fitContent()
      fittedRef.current = true
    }
  }, [candles, settings.volumeUpColor, settings.volumeDownColor, indicators])

  useEffect(() => {
    if (candles.length === 0) fittedRef.current = false
  }, [candles.length])

  const activeTool = interactive ? tool : 'select'

  return (
    <div
      className="relative h-full min-h-[280px] w-full overflow-hidden rounded-lg border"
      style={{
        backgroundColor: settings.backgroundColor,
        borderColor: settings.axisColor,
      }}
    >
      <div ref={containerRef} className="absolute inset-0" />
      <DrawingOverlay
        chart={chartApi}
        series={seriesApi}
        drawings={drawings}
        tool={activeTool}
        selectedId={interactive ? selectedId : null}
        onChange={onDrawingsChange}
        onSelect={onSelectDrawing}
        onToolChange={onToolChange}
        svgRef={drawingSvgRef}
      />
    </div>
  )
})
