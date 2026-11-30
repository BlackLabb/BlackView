import {
  HistogramSeries,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { Candle } from '../data/types'
import {
  calcBollinger,
  calcEMA,
  calcMACD,
  calcRSI,
  calcSMA,
  type IndicatorSettings,
  type LinePoint,
} from './indicators'

type AnySeries = ISeriesApi<'Line'> | ISeriesApi<'Histogram'>

export interface IndicatorSeriesRefs {
  sma?: ISeriesApi<'Line'>
  ema?: ISeriesApi<'Line'>
  bbMid?: ISeriesApi<'Line'>
  bbUpper?: ISeriesApi<'Line'>
  bbLower?: ISeriesApi<'Line'>
  rsi?: ISeriesApi<'Line'>
  macdLine?: ISeriesApi<'Line'>
  macdSignal?: ISeriesApi<'Line'>
  macdHist?: ISeriesApi<'Histogram'>
}

function toLineData(points: LinePoint[]) {
  return points.map((p) => ({ time: p.time as UTCTimestamp, value: p.value }))
}

function removeSeries(chart: IChartApi, series: AnySeries | undefined) {
  if (!series) return
  try {
    chart.removeSeries(series)
  } catch {
    // already removed
  }
}

/** Drop every pane after the main candle pane. */
function trimExtraPanes(chart: IChartApi) {
  // Remove from the end so indices stay valid
  while (chart.panes().length > 1) {
    chart.removePane(chart.panes().length - 1)
  }
}

/**
 * Rebuild indicator series from settings + candles.
 * Overlays live on pane 0; RSI and MACD get dedicated panes (in that order).
 */
export function syncIndicatorSeries(
  chart: IChartApi,
  candles: Candle[],
  settings: IndicatorSettings,
  refs: IndicatorSeriesRefs,
): IndicatorSeriesRefs {
  // Tear down previous indicator series + extra panes
  removeSeries(chart, refs.sma)
  removeSeries(chart, refs.ema)
  removeSeries(chart, refs.bbMid)
  removeSeries(chart, refs.bbUpper)
  removeSeries(chart, refs.bbLower)
  removeSeries(chart, refs.rsi)
  removeSeries(chart, refs.macdLine)
  removeSeries(chart, refs.macdSignal)
  removeSeries(chart, refs.macdHist)
  trimExtraPanes(chart)

  const next: IndicatorSeriesRefs = {}
  let nextPane = 1

  if (settings.sma.enabled) {
    next.sma = chart.addSeries(
      LineSeries,
      {
        color: settings.sma.color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: `SMA ${settings.sma.period}`,
      },
      0,
    )
    next.sma.setData(toLineData(calcSMA(candles, settings.sma.period)))
  }

  if (settings.ema.enabled) {
    next.ema = chart.addSeries(
      LineSeries,
      {
        color: settings.ema.color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: `EMA ${settings.ema.period}`,
      },
      0,
    )
    next.ema.setData(toLineData(calcEMA(candles, settings.ema.period)))
  }

  if (settings.bb.enabled) {
    const bb = calcBollinger(candles, settings.bb.period, settings.bb.stdDev)
    const base = {
      color: settings.bb.color,
      lineWidth: 1 as const,
      priceLineVisible: false,
      lastValueVisible: false,
    }
    next.bbUpper = chart.addSeries(LineSeries, { ...base, title: 'BB Upper' }, 0)
    next.bbMid = chart.addSeries(
      LineSeries,
      { ...base, lineWidth: 2, lastValueVisible: true, title: 'BB Mid' },
      0,
    )
    next.bbLower = chart.addSeries(LineSeries, { ...base, title: 'BB Lower' }, 0)
    next.bbUpper.setData(toLineData(bb.upper))
    next.bbMid.setData(toLineData(bb.middle))
    next.bbLower.setData(toLineData(bb.lower))
  }

  if (settings.rsi.enabled) {
    const paneIndex = nextPane++
    next.rsi = chart.addSeries(
      LineSeries,
      {
        color: settings.rsi.color,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: `RSI ${settings.rsi.period}`,
        priceScaleId: 'rsi',
      },
      paneIndex,
    )
    next.rsi.setData(toLineData(calcRSI(candles, settings.rsi.period)))
    chart.priceScale('rsi', paneIndex).applyOptions({
      scaleMargins: { top: 0.1, bottom: 0.1 },
    })
    const panes = chart.panes()
    panes[paneIndex]?.setStretchFactor(0.35)
    // Reference lines via price lines on RSI series
    next.rsi.createPriceLine({
      price: 70,
      color: '#64748b',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '',
    })
    next.rsi.createPriceLine({
      price: 30,
      color: '#64748b',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '',
    })
  }

  if (settings.macd.enabled) {
    const paneIndex = nextPane++
    const { macd, signal, hist } = calcMACD(
      candles,
      settings.macd.fast,
      settings.macd.slow,
      settings.macd.signal,
    )
    next.macdHist = chart.addSeries(
      HistogramSeries,
      {
        priceFormat: { type: 'price', precision: 4, minMove: 0.0001 },
        priceLineVisible: false,
        lastValueVisible: false,
        title: 'MACD Hist',
        priceScaleId: 'macd',
      },
      paneIndex,
    )
    next.macdLine = chart.addSeries(
      LineSeries,
      {
        color: settings.macd.macdColor,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: 'MACD',
        priceScaleId: 'macd',
      },
      paneIndex,
    )
    next.macdSignal = chart.addSeries(
      LineSeries,
      {
        color: settings.macd.signalColor,
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: 'Signal',
        priceScaleId: 'macd',
      },
      paneIndex,
    )
    next.macdHist.setData(
      hist.map((p) => ({
        time: p.time as UTCTimestamp,
        value: p.value,
        color: p.value >= 0 ? settings.macd.histUpColor : settings.macd.histDownColor,
      })),
    )
    next.macdLine.setData(toLineData(macd))
    next.macdSignal.setData(toLineData(signal))
    chart.priceScale('macd', paneIndex).applyOptions({
      scaleMargins: { top: 0.1, bottom: 0.1 },
    })
    chart.panes()[paneIndex]?.setStretchFactor(0.4)
  }

  // Keep main pane dominant when indicator panes exist
  if (chart.panes().length > 1) {
    chart.panes()[0]?.setStretchFactor(1)
  }

  return next
}
