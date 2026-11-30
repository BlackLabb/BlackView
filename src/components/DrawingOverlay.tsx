import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import type { IChartApi, ISeriesApi, Time, UTCTimestamp } from 'lightweight-charts'
import { findHitDrawing } from '../lib/drawing-geometry'
import {
  DRAWING_COLORS,
  createDrawingId,
  fibPrices,
  translateDrawing,
  type ChartPoint,
  type Drawing,
  type DrawingTool,
} from '../lib/drawings'

interface DrawingOverlayProps {
  chart: IChartApi | null
  series: ISeriesApi<'Candlestick'> | null
  drawings: Drawing[]
  tool: DrawingTool
  selectedId: string | null
  onChange: (drawings: Drawing[]) => void
  onSelect: (id: string | null) => void
  onToolChange: (tool: DrawingTool) => void
  /** Optional external ref for PNG export compositing. */
  svgRef?: RefObject<SVGSVGElement | null>
}

interface Draft {
  type: Drawing['type']
  start: ChartPoint
  current: ChartPoint
}

function asUnix(time: Time): number | null {
  if (typeof time === 'number') return time
  if (time && typeof time === 'object' && 'year' in time) {
    return Math.floor(Date.UTC(time.year, time.month - 1, time.day) / 1000)
  }
  return null
}

export function DrawingOverlay({
  chart,
  series,
  drawings,
  tool,
  selectedId,
  onChange,
  onSelect,
  onToolChange,
  svgRef: externalSvgRef,
}: DrawingOverlayProps) {
  const localSvgRef = useRef<SVGSVGElement>(null)
  const svgRef = externalSvgRef ?? localSvgRef
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [tick, setTick] = useState(0)
  const [draft, setDraft] = useState<Draft | null>(null)
  /** Sync ref so fast second clicks see the in-progress draft (React state lags). */
  const draftRef = useRef<Draft | null>(null)
  const dragRef = useRef<{
    id: string
    startPoint: ChartPoint
    origin: Drawing
  } | null>(null)

  const setDraftBoth = (next: Draft | null) => {
    draftRef.current = next
    setDraft(next)
  }

  const project = useCallback(
    (p: ChartPoint): { x: number; y: number } | null => {
      if (!chart || !series) return null
      const x = chart.timeScale().timeToCoordinate(p.time as UTCTimestamp)
      const y = series.priceToCoordinate(p.price)
      if (x == null || y == null) return null
      return { x, y }
    },
    [chart, series],
  )

  const unproject = useCallback(
    (x: number, y: number): ChartPoint | null => {
      if (!chart || !series) return null
      const timeRaw = chart.timeScale().coordinateToTime(x)
      const price = series.coordinateToPrice(y)
      if (timeRaw == null || price == null) return null
      const time = asUnix(timeRaw)
      if (time == null) return null
      return { time, price: Number(price) }
    },
    [chart, series],
  )

  // Keep SVG sized to chart pane + re-project on pan/zoom
  useEffect(() => {
    if (!chart || !svgRef.current?.parentElement) return
    const parent = svgRef.current.parentElement

    const syncSize = () => {
      const r = parent.getBoundingClientRect()
      // Drawings only map to the main candle pane — ignore indicator panes below.
      let h = r.height
      try {
        const pane = chart.paneSize(0)
        if (pane?.height) h = pane.height
      } catch {
        // paneSize may throw before layout
      }
      setSize({ w: r.width, h })
      setTick((t) => t + 1)
    }
    syncSize()

    const ro = new ResizeObserver(syncSize)
    ro.observe(parent)

    const onRange = () => setTick((t) => t + 1)
    chart.timeScale().subscribeVisibleLogicalRangeChange(onRange)
    chart.timeScale().subscribeVisibleTimeRangeChange(onRange)

    return () => {
      ro.disconnect()
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(onRange)
      chart.timeScale().unsubscribeVisibleTimeRangeChange(onRange)
    }
  }, [chart])

  // Disable chart drag-pan while drawing tools are active
  useEffect(() => {
    if (!chart) return
    const drawingMode = tool !== 'select'
    chart.applyOptions({
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: !drawingMode,
        horzTouchDrag: !drawingMode,
        vertTouchDrag: !drawingMode,
      },
      handleScale: {
        axisPressedMouseMove: !drawingMode,
        mouseWheel: true,
        pinch: !drawingMode,
      },
    })
  }, [chart, tool])

  // Keyboard delete
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDraftBoth(null)
        onSelect(null)
        onToolChange('select')
        return
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        const tag = (e.target as HTMLElement | null)?.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA') return
        e.preventDefault()
        onChange(drawings.filter((d) => d.id !== selectedId))
        onSelect(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selectedId, drawings, onChange, onSelect, onToolChange])

  const localPoint = (e: React.PointerEvent): { x: number; y: number } | null => {
    const svg = svgRef.current
    if (!svg) return null
    const r = svg.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }

  const draftMovedRef = useRef(false)

  const finishDraft = (start: ChartPoint, end: ChartPoint, type: Drawing['type']) => {
    const color = DRAWING_COLORS[type]
    let points: [ChartPoint, ChartPoint] = [start, end]
    if (type === 'horizontal') {
      points = [
        { time: start.time, price: start.price },
        { time: end.time, price: start.price },
      ]
    }
    const next: Drawing = {
      id: createDrawingId(),
      type,
      points,
      color,
    }
    onChange([...drawings, next])
    onSelect(next.id)
    setDraftBoth(null)
    draftMovedRef.current = false
    onToolChange('select')
  }

  const resolvePoint = (e: React.PointerEvent): ChartPoint | null => {
    const loc = localPoint(e)
    if (!loc) return null
    return unproject(loc.x, loc.y)
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || !chart || !series) return
    const loc = localPoint(e)
    if (!loc) return
    const point = unproject(loc.x, loc.y)

    if (tool === 'select') {
      if (!point) return
      const hit = findHitDrawing(drawings, loc, project, size.w)
      if (hit) {
        onSelect(hit.id)
        dragRef.current = { id: hit.id, startPoint: point, origin: structuredClone(hit) }
        svgRef.current?.setPointerCapture?.(e.pointerId)
      } else {
        onSelect(null)
        dragRef.current = null
      }
      return
    }

    if (tool === 'horizontal') {
      if (!point) return
      const next: Drawing = {
        id: createDrawingId(),
        type: 'horizontal',
        points: [
          { time: point.time - 3600, price: point.price },
          { time: point.time + 3600, price: point.price },
        ],
        color: DRAWING_COLORS.horizontal,
      }
      onChange([...drawings, next])
      onSelect(next.id)
      onToolChange('select')
      return
    }

    // Two-point tools: second press completes (ref-based so rapid clicks work).
    const existingDraft = draftRef.current
    if (existingDraft) {
      const end = point ?? existingDraft.current
      if (!end) return
      finishDraft(existingDraft.start, end, existingDraft.type)
      return
    }

    if (!point) return
    setDraftBoth({ type: tool, start: point, current: point })
    draftMovedRef.current = false
    onSelect(null)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const point = resolvePoint(e)
    if (!point) return

    if (dragRef.current && tool === 'select') {
      const { startPoint, origin, id } = dragRef.current
      const dTime = point.time - startPoint.time
      const dPrice = point.price - startPoint.price
      const moved = translateDrawing(origin, dTime, dPrice)
      onChange(drawings.map((d) => (d.id === id ? moved : d)))
      return
    }

    if (draftRef.current) {
      draftMovedRef.current = true
      setDraftBoth({ ...draftRef.current, current: point })
    }
  }

  const onPointerUp = (e: React.PointerEvent) => {
    dragRef.current = null
    if (svgRef.current?.hasPointerCapture?.(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId)
    }
    // Click-drag: complete only when the pointer moved meaningfully (not a tiny jitter).
    const d = draftRef.current
    if (!d || !draftMovedRef.current) return
    if (tool === 'select' || tool === 'horizontal') return
    const end = resolvePoint(e) ?? d.current
    const a = project(d.start)
    const b = project(end)
    if (!a || !b) return
    if (Math.hypot(b.x - a.x, b.y - a.y) < 12) return
    finishDraft(d.start, end, d.type)
  }

  // Force re-render when tick changes (pan/zoom)
  void tick

  const renderDrawing = (d: Drawing, preview = false) => {
    const selected = d.id === selectedId
    const stroke = d.color
    const opacity = preview ? 0.7 : 1
    const a = project(d.points[0])
    const b = project(d.points[1])
    if (!a || !b) {
      // Horizontal can still render by price even if times are off-screen
      if (d.type === 'horizontal') {
        const y = series?.priceToCoordinate(d.points[0].price)
        if (y == null) return null
        return (
          <g key={d.id} opacity={opacity}>
            <line
              x1={0}
              y1={y}
              x2={size.w}
              y2={y}
              stroke={stroke}
              strokeWidth={selected ? 2.5 : 1.5}
              strokeDasharray={preview ? '6 4' : undefined}
            />
            {selected && <circle cx={size.w / 2} cy={y} r={5} fill={stroke} />}
          </g>
        )
      }
      return null
    }

    const handles =
      selected && !preview ? (
        <>
          <circle cx={a.x} cy={a.y} r={5} fill={stroke} stroke="#0b0f14" strokeWidth={1} />
          <circle cx={b.x} cy={b.y} r={5} fill={stroke} stroke="#0b0f14" strokeWidth={1} />
        </>
      ) : null

    switch (d.type) {
      case 'trend':
        return (
          <g key={d.id} opacity={opacity}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={stroke}
              strokeWidth={selected ? 2.5 : 1.75}
              strokeDasharray={preview ? '6 4' : undefined}
            />
            {handles}
          </g>
        )
      case 'horizontal': {
        const y = a.y
        return (
          <g key={d.id} opacity={opacity}>
            <line
              x1={0}
              y1={y}
              x2={size.w}
              y2={y}
              stroke={stroke}
              strokeWidth={selected ? 2.5 : 1.5}
              strokeDasharray={preview ? '6 4' : undefined}
            />
            {selected && !preview && (
              <circle cx={size.w / 2} cy={y} r={5} fill={stroke} stroke="#0b0f14" strokeWidth={1} />
            )}
          </g>
        )
      }
      case 'rectangle': {
        const x = Math.min(a.x, b.x)
        const y = Math.min(a.y, b.y)
        const w = Math.abs(b.x - a.x)
        const h = Math.abs(b.y - a.y)
        return (
          <g key={d.id} opacity={opacity}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              fill={`${stroke}22`}
              stroke={stroke}
              strokeWidth={selected ? 2.5 : 1.5}
              strokeDasharray={preview ? '6 4' : undefined}
            />
            {handles}
          </g>
        )
      }
      case 'fibonacci': {
        const left = Math.min(a.x, b.x)
        const right = Math.max(a.x, b.x)
        const levels = fibPrices(d.points[0], d.points[1])
        return (
          <g key={d.id} opacity={opacity}>
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={stroke}
              strokeWidth={1}
              strokeDasharray="4 3"
              opacity={0.5}
            />
            {levels.map(({ level, price }) => {
              const py = series?.priceToCoordinate(price)
              if (py == null) return null
              return (
                <g key={`${d.id}-${level}`}>
                  <line
                    x1={left}
                    y1={py}
                    x2={right}
                    y2={py}
                    stroke={stroke}
                    strokeWidth={level === 0 || level === 1 || level === 0.5 ? 1.75 : 1}
                    strokeDasharray={preview ? '6 4' : undefined}
                  />
                  <text
                    x={right + 4}
                    y={py - 2}
                    fill={stroke}
                    fontSize={10}
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                  >
                    {(level * 100).toFixed(level === 0 || level === 1 || level === 0.5 ? 0 : 1)}%
                  </text>
                </g>
              )
            })}
            {handles}
          </g>
        )
      }
    }
  }

  const draftDrawing: Drawing | null = draft
    ? {
        id: 'draft',
        type: draft.type,
        points: [draft.start, draft.current],
        color: DRAWING_COLORS[draft.type],
      }
    : null

  const cursor =
    tool === 'select' ? (selectedId ? 'move' : 'default') : tool === 'horizontal' ? 'crosshair' : 'crosshair'

  return (
    <svg
      ref={svgRef}
      className="absolute left-0 top-0 z-[5]"
      width={size.w}
      height={size.h}
      style={{ cursor, pointerEvents: size.h > 0 ? 'auto' : 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      {drawings.map((d) => renderDrawing(d))}
      {draftDrawing && renderDrawing(draftDrawing, true)}
    </svg>
  )
}
