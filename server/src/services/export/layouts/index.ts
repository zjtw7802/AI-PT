/**
 * Layout registry and auto-selection logic.
 *
 * Provides the central registry for all layout variants,
 * automatic layout selection based on slide content,
 * and the main renderSlideWithLayout dispatcher.
 */

import type { SlideItem } from '../../../shared/types.js'
import type { LayoutVariant, LayoutConfig, LayoutEntry, LayoutRenderFn, LayoutRenderContext } from './types.js'
import type { PptxColors } from '../export-utils.js'
import { CONTENT_LAYOUTS } from './content-layouts.js'
import { DATA_LAYOUTS } from './data-layouts.js'
import { SPECIAL_LAYOUTS } from './special-layouts.js'
import { computeDynamicLayout } from '../layout-engine.js'

// Re-export types for consumers
export type { LayoutVariant, LayoutArea, LayoutConfig, LayoutRenderFn, LayoutRenderContext, LayoutEntry, DynamicLayoutParams } from './types.js'
export type { PptxColors } from '../export-utils.js'
export type { ContentMetrics } from '../layout-engine.js'
export { measureContent, computeDynamicLayout } from '../layout-engine.js'

/* ================================================================
 * Layout registry
 * ================================================================ */

const registry = new Map<LayoutVariant, LayoutEntry>()

/** Register a layout variant with its config and render function. */
export function registerLayout(variant: LayoutVariant, config: LayoutConfig, render: LayoutRenderFn): void {
  registry.set(variant, { config, render })
}

/** Get layout config by variant name. Throws if unknown. */
export function getLayout(variant: LayoutVariant): LayoutConfig {
  const entry = registry.get(variant)
  if (!entry) throw new Error(`Unknown layout variant: ${variant}`)
  return entry.config
}

/** Get full layout entry (config + render) by variant name. Throws if unknown. */
export function getLayoutEntry(variant: LayoutVariant): LayoutEntry {
  const entry = registry.get(variant)
  if (!entry) throw new Error(`Unknown layout variant: ${variant}`)
  return entry
}

/* ================================================================
 * Register all layout modules
 * ================================================================ */

for (const entry of [...CONTENT_LAYOUTS, ...DATA_LAYOUTS, ...SPECIAL_LAYOUTS]) {
  registry.set(entry.config.variant, entry)
}

/* ================================================================
 * Layout auto-selection
 * ================================================================ */

/**
 * Select the best layout variant for a slide based on its content.
 *
 * Decision logic:
 * - content: image → two-column; 3-4 points → cards; else → bullets
 * - data:    chart+points → chart-with-text; chart only → chart-full; else → comparison
 * - title:   → centered
 * - summary: ≥3 points → cards; else → numbered
 * - transition: → fullscreen
 * - image:  has points → side; else → full
 */
export function selectLayout(slide: { type: string; points?: string[]; chart?: unknown; image?: unknown; tableData?: unknown }): LayoutConfig {
  const hasChart = !!slide.chart
  const hasImage = !!slide.image
  const hasPoints = !!(slide.points && slide.points.length > 0)
  const pointCount = slide.points?.length ?? 0

  switch (slide.type) {
    case 'content':
      if (hasImage) return getLayout('content-two-column')
      if (pointCount >= 3 && pointCount <= 4) return getLayout('content-cards')
      return getLayout('content-bullets')

    case 'data':
      if (hasChart && hasPoints) return getLayout('data-chart-with-text')
      if (hasChart) return getLayout('data-chart-full')
      return getLayout('data-comparison')

    case 'title':
      return getLayout('title-centered')

    case 'summary':
      if (pointCount >= 3) return getLayout('summary-cards')
      return getLayout('summary-numbered')

    case 'transition':
      return getLayout('transition-fullscreen')

    case 'image':
      if (hasPoints) return getLayout('image-side')
      return getLayout('image-full')

    default:
      return getLayout('content-bullets')
  }
}

/* ================================================================
 * Slide rendering with layout
 * ================================================================ */

/**
 * Render a slide using its layout configuration.
 * Delegates to the layout's registered render function.
 * Automatically computes dynamic layout parameters unless provided.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function renderSlideWithLayout(
  pptxSlide: any,
  slide: SlideItem,
  layout: LayoutConfig,
  colors: PptxColors,
  context?: LayoutRenderContext,
): void {
  const entry = getLayoutEntry(layout.variant)
  const dynamicParams = context?.dynamicParams ?? computeDynamicLayout(slide, layout)
  entry.render(slide, pptxSlide, colors, layout, { ...context, dynamicParams })
}
