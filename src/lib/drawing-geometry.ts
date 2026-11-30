import { fibPrices, type ChartPoint, type Drawing } from './drawings'

export interface PixelPoint {
  x: number
  y: number
}

export type PointProjector = (p: ChartPoint) => PixelPoint | null
export type PointUnprojector = (x: number, y: number) => ChartPoint | null

function dist(a: PixelPoint, b: PixelPoint): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  return Math.hypot(dx, dy)
}

function distToSegment(p: PixelPoint, a: PixelPoint, b: PixelPoint): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  if (dx === 0 && dy === 0) return dist(p, a)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)))
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy })
}

const HIT_PX = 8

export function hitTestDrawing(
  drawing: Drawing,
  px: PixelPoint,
  project: PointProjector,
  paneWidth: number,
): boolean {
  const a = project(drawing.points[0])
  const b = project(drawing.points[1])
  if (!a || !b) return false

  switch (drawing.type) {
    case 'trend':
      return distToSegment(px, a, b) <= HIT_PX
    case 'horizontal': {
      const y = a.y
      return Math.abs(px.y - y) <= HIT_PX && px.x >= 0 && px.x <= paneWidth
    }
    case 'rectangle': {
      const left = Math.min(a.x, b.x)
      const right = Math.max(a.x, b.x)
      const top = Math.min(a.y, b.y)
      const bottom = Math.max(a.y, b.y)
      const nearEdge =
        (Math.abs(px.x - left) <= HIT_PX && px.y >= top - HIT_PX && px.y <= bottom + HIT_PX) ||
        (Math.abs(px.x - right) <= HIT_PX && px.y >= top - HIT_PX && px.y <= bottom + HIT_PX) ||
        (Math.abs(px.y - top) <= HIT_PX && px.x >= left - HIT_PX && px.x <= right + HIT_PX) ||
        (Math.abs(px.y - bottom) <= HIT_PX && px.x >= left - HIT_PX && px.x <= right + HIT_PX)
      const inside = px.x >= left && px.x <= right && px.y >= top && px.y <= bottom
      return nearEdge || inside
    }
    case 'fibonacci': {
      const left = Math.min(a.x, b.x)
      const right = Math.max(a.x, b.x)
      for (const { price } of fibPrices(drawing.points[0], drawing.points[1])) {
        const p = project({ time: drawing.points[0].time, price })
        if (!p) continue
        if (
          Math.abs(px.y - p.y) <= HIT_PX &&
          px.x >= left - HIT_PX &&
          px.x <= right + HIT_PX
        ) {
          return true
        }
      }
      return distToSegment(px, a, b) <= HIT_PX
    }
  }
}

export function findHitDrawing(
  drawings: Drawing[],
  px: PixelPoint,
  project: PointProjector,
  paneWidth: number,
): Drawing | null {
  // Top-most last
  for (let i = drawings.length - 1; i >= 0; i--) {
    const d = drawings[i]!
    if (hitTestDrawing(d, px, project, paneWidth)) return d
  }
  return null
}
