import type { IChartApi } from 'lightweight-charts'

/**
 * Download a PNG of the chart canvas, optionally compositing the drawing SVG overlay.
 * Never embeds API keys or network data beyond what is already painted on screen.
 */
export async function exportChartPng(
  chart: IChartApi,
  filename: string,
  drawingSvg?: SVGSVGElement | null,
): Promise<void> {
  // Include top-layer series primitives; crosshair omitted for a clean still.
  const chartCanvas = chart.takeScreenshot(true, false)
  const width = chartCanvas.width
  const height = chartCanvas.height
  if (width <= 0 || height <= 0) {
    throw new Error('Chart screenshot is empty — wait for the chart to finish rendering.')
  }

  const out = document.createElement('canvas')
  out.width = width
  out.height = height
  const ctx = out.getContext('2d')
  if (!ctx) throw new Error('Could not create canvas context for export.')
  ctx.drawImage(chartCanvas, 0, 0)

  if (drawingSvg) {
    try {
      const svgData = new XMLSerializer().serializeToString(drawingSvg)
      const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      await new Promise<void>((resolve, reject) => {
        const img = new Image()
        img.onload = () => {
          // Scale SVG CSS pixels to the chart canvas backing store if needed.
          const cssW = drawingSvg.clientWidth || drawingSvg.width.baseVal.value || width
          const cssH = drawingSvg.clientHeight || drawingSvg.height.baseVal.value || height
          ctx.drawImage(img, 0, 0, cssW, cssH, 0, 0, width, height)
          URL.revokeObjectURL(url)
          resolve()
        }
        img.onerror = () => {
          URL.revokeObjectURL(url)
          reject(new Error('Failed to composite drawings into export.'))
        }
        img.src = url
      })
    } catch {
      // Chart-only export is still useful if SVG composite fails.
    }
  }

  const link = document.createElement('a')
  link.download = filename.endsWith('.png') ? filename : `${filename}.png`
  link.href = out.toDataURL('image/png')
  link.click()
}
