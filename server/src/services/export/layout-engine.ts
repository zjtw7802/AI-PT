/**
 * Responsive dynamic layout engine.
 *
 * Evaluates content volume and adjusts font sizes, line spacing,
 * and area proportions to avoid overflow and crowding.
 */

import type { SlideItem } from '../../shared/types.js'
import type { LayoutConfig, LayoutArea, DynamicLayoutParams } from './layouts/types.js'

/* ================================================================
 * Content metrics
 * ================================================================ */

export interface ContentMetrics {
  totalTextLength: number
  pointCount: number
  avgPointLength: number
  hasChart: boolean
  hasImage: boolean
  hasTable: boolean
  density: 'sparse' | 'normal' | 'dense' | 'overflow'
}

/** Compute content-volume metrics for a single slide. */
export function measureContent(slide: SlideItem): ContentMetrics {
  const points = slide.points || []
  const totalTextLength =
    slide.title.length +
    points.reduce((sum, p) => sum + p.length, 0) +
    (slide.notes?.length || 0)
  const pointCount = points.length
  const avgPointLength = pointCount > 0 ? points.reduce((s, p) => s + p.length, 0) / pointCount : 0

  let density: ContentMetrics['density']
  if (pointCount <= 2 && totalTextLength < 100) density = 'sparse'
  else if (pointCount <= 4 && totalTextLength < 250) density = 'normal'
  else if (pointCount <= 5 && totalTextLength < 400) density = 'dense'
  else density = 'overflow'

  return {
    totalTextLength,
    pointCount,
    avgPointLength,
    hasChart: !!slide.chart,
    hasImage: !!slide.image,
    hasTable: !!slide.tableData,
    density,
  }
}

/* ================================================================
 * Dynamic layout computation
 * ================================================================ */

/** Compute dynamic layout parameters based on content volume. */
export function computeDynamicLayout(slide: SlideItem, baseLayout: LayoutConfig): DynamicLayoutParams {
  const metrics = measureContent(slide)

  let titleFontSize = baseLayout.titleArea?.fontSize || 28
  let bodyFontSize = baseLayout.contentArea?.fontSize || 18
  let lineSpacing = baseLayout.contentArea?.lineSpacing || 1.5
  let splitIntoPages = false
  let splitPoints: [string[], string[]] | undefined

  // Adjust based on density
  switch (metrics.density) {
    case 'sparse':
      bodyFontSize = Math.max(14, Math.min(20, bodyFontSize + 2))
      lineSpacing = Math.max(1.1, Math.min(2.0, lineSpacing + 0.3))
      break
    case 'normal':
      // Keep base values
      break
    case 'dense':
      bodyFontSize = Math.max(14, bodyFontSize - 2)
      lineSpacing = Math.max(1.1, lineSpacing - 0.2)
      break
    case 'overflow':
      if (metrics.pointCount > 5) {
        splitIntoPages = true
        const points = slide.points || []
        const mid = Math.ceil(points.length / 2)
        splitPoints = [points.slice(0, mid), points.slice(mid)]
      } else {
        bodyFontSize = Math.max(14, bodyFontSize - 2)
        lineSpacing = Math.max(1.1, lineSpacing - 0.2)
      }
      break
  }

  // Apply page_rhythm overrides (takes priority over density-based adjustments)
  const rhythm = slide.pageRhythm
  if (rhythm === 'anchor') {
    bodyFontSize = Math.max(16, bodyFontSize)
    lineSpacing = Math.max(1.5, lineSpacing)
  } else if (rhythm === 'dense') {
    bodyFontSize = Math.max(12, Math.min(14, bodyFontSize))
    lineSpacing = Math.max(1.1, Math.min(1.2, lineSpacing))
  } else if (rhythm === 'breathing') {
    bodyFontSize = Math.max(20, bodyFontSize)
    lineSpacing = Math.max(2.0, lineSpacing)
  }

  // Start from base layout areas
  let contentArea: LayoutArea & { fontSize: number; lineSpacing: number } = {
    ...(baseLayout.contentArea || { x: 0.8, y: 1.8, w: 8.4, h: 4.5 }),
    fontSize: bodyFontSize,
    lineSpacing,
  }

  let chartArea: (LayoutArea & { fontSize: number; lineSpacing: number }) | undefined = baseLayout.chartArea
    ? { ...baseLayout.chartArea, fontSize: 12, lineSpacing: 1 }
    : undefined

  // Chart + text mixed layout: adjust proportions based on text volume
  if (metrics.hasChart && metrics.pointCount > 0) {
    if (metrics.pointCount <= 2) {
      // Little text: chart 65%, text 30%
      contentArea = { x: 0.5, y: 1.8, w: 2.8, h: 4.2, fontSize: bodyFontSize, lineSpacing }
      chartArea = { x: 3.8, y: 1.5, w: 6.0, h: 4.5, fontSize: 12, lineSpacing: 1 }
    } else {
      // More text: chart 55%, text 40%
      contentArea = { x: 0.5, y: 1.8, w: 3.6, h: 4.2, fontSize: bodyFontSize, lineSpacing }
      chartArea = { x: 4.5, y: 1.5, w: 5.3, h: 4.5, fontSize: 12, lineSpacing: 1 }
    }
  }

  // Image + text mixed layout: compute imageArea and adjust contentArea
  let imageArea: LayoutArea | undefined
  if (metrics.hasImage && slide.image) {
    const position = slide.image.position || 'right'
    switch (position) {
      case 'right':
        imageArea = { x: 5.2, y: 1.3, w: 4.2, h: 4.0 }
        contentArea = { ...contentArea, x: 0.6, w: 4.2 }
        break
      case 'left':
        imageArea = { x: 0.4, y: 1.3, w: 4.2, h: 4.0 }
        contentArea = { ...contentArea, x: 5.0, w: 4.4 }
        break
      case 'background':
        imageArea = { x: 0, y: 0, w: 10, h: 5.63 }
        // contentArea unchanged — background-position slides use image-full layout
        break
      case 'center':
        imageArea = { x: 2.5, y: 1.5, w: 5, h: 3.5 }
        contentArea = { ...contentArea, y: 5.1, w: 8.5, h: 0.4 }
        break
    }
  }

  // Text overflow detection: estimate text box height
  const estimatedHeight = estimateTextHeight(slide.points || [], bodyFontSize, lineSpacing, contentArea.w)
  if (estimatedHeight > contentArea.h && bodyFontSize > 14) {
    bodyFontSize = Math.max(14, bodyFontSize - 2)
    lineSpacing = Math.max(1.1, lineSpacing - 0.2)
    contentArea.fontSize = bodyFontSize
    contentArea.lineSpacing = lineSpacing
  }

  return {
    titleFontSize,
    bodyFontSize,
    lineSpacing,
    contentArea,
    chartArea,
    imageArea,
    splitIntoPages,
    splitPoints,
    pageRhythm: rhythm,
  }
}

/* ================================================================
 * Helpers
 * ================================================================ */

/** Roughly estimate text height under a given width (inches). */
function estimateTextHeight(points: string[], fontSize: number, lineSpacing: number, widthInches: number): number {
  const charsPerLine = Math.floor((widthInches * 72) / (fontSize * 0.6))
  let totalLines = 0
  for (const point of points) {
    totalLines += Math.ceil(point.length / charsPerLine)
  }
  const lineHeightInches = (fontSize * lineSpacing) / 72
  return totalLines * lineHeightInches
}
