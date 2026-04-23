/**
 * Infographic renderer — converts PptxShape descriptors from
 * infographic-templates into actual pptxgenjs addShape/addText calls.
 *
 * This module bridges the template system (which produces declarative
 * shape descriptors) with the pptxgenjs slide API.
 */

import type { PptxShape, InfoGraphicData, InfoGraphicTemplate, RenderArea } from './infographic-templates.js'
import { getInfoGraphicTemplate, INFOGRAPHIC_TEMPLATES, UNSUPPORTED_CHART_TYPES } from './infographic-templates.js'

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Render an infographic template onto a pptxgenjs slide.
 *
 * @param pptxSlide - The pptxgenjs slide object
 * @param templateId - The infographic template ID (e.g. 'ig-timeline')
 * @param data - The data to render
 * @param area - The area on the slide to render into (inches)
 * @returns true if rendering succeeded, false if template not found
 */
export function renderInfoGraphic(
  pptxSlide: any,
  templateId: string,
  data: InfoGraphicData,
  area: RenderArea,
): boolean {
  const template = getInfoGraphicTemplate(templateId)
  if (!template) return false

  const shapes = template.render(data, area)
  for (const shape of shapes) {
    renderShape(pptxSlide, shape)
  }
  return true
}

/**
 * Render an infographic by category, automatically selecting
 * the first template that matches the given category.
 */
export function renderInfoGraphicByCategory(
  pptxSlide: any,
  category: InfoGraphicTemplate['category'],
  data: InfoGraphicData,
  area: RenderArea,
): boolean {
  const template = INFOGRAPHIC_TEMPLATES.find(t => t.category === category)
  if (!template) return false
  return renderInfoGraphic(pptxSlide, template.id, data, area)
}

/**
 * Check if a given chart type is a C-class unsupported type.
 */
export function isUnsupportedChartType(chartType: string): boolean {
  return UNSUPPORTED_CHART_TYPES.some(c => c.id === chartType)
}

/**
 * Get the list of unsupported chart types with reasons.
 */
export function getUnsupportedChartTypes() {
  return [...UNSUPPORTED_CHART_TYPES]
}

/**
 * Convert a PptxShape descriptor into pptxgenjs API calls.
 */
function renderShape(slide: any, shape: PptxShape): void {
  const opts = { ...shape.options }

  switch (shape.type) {
    case 'rect':
      slide.addShape(pptxShapeType('rect'), normalizeRectOpts(opts))
      break

    case 'roundedRect':
      slide.addShape(pptxShapeType('roundRect'), normalizeRectOpts(opts))
      break

    case 'text':
      slide.addText(String(opts.text ?? ''), normalizeTextOpts(opts))
      break

    case 'line':
      slide.addShape(pptxShapeType('line'), normalizeLineOpts(opts))
      break

    case 'circle':
      slide.addShape(pptxShapeType('ellipse'), normalizeRectOpts(opts))
      break

    case 'arrow':
      slide.addShape(pptxShapeType('arrow'), normalizeRectOpts(opts))
      break

    case 'trapezoid':
      slide.addShape(pptxShapeType('trapezoid'), normalizeRectOpts(opts))
      break
  }
}

/**
 * Map our shape type names to pptxgenjs shape type constants.
 * pptxgenjs uses string constants like 'rect', 'roundRect', etc.
 */
function pptxShapeType(type: string): any {
  // pptxgenjs ShapeType enum values (these are just strings)
  const map: Record<string, string> = {
    'rect': 'rect',
    'roundRect': 'roundRect',
    'ellipse': 'ellipse',
    'line': 'line',
    'arrow': 'arrow',
    'trapezoid': 'trapezoid',
    'chevron': 'chevron',
  }
  return map[type] ?? type
}

/**
 * Normalize rectangle-like shape options for pptxgenjs.
 * Converts our coordinate system to pptxgenjs addShape options.
 */
function normalizeRectOpts(opts: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
  }

  // Fill color
  if (opts.fill) result.fill = { color: stripHash(opts.fill) }
  if (opts.opacity !== undefined) result.fill.opacity = opts.opacity

  // Border
  if (opts.lineColor || opts.lineWidth) {
    result.line = {
      color: opts.lineColor ? stripHash(String(opts.lineColor)) : '000000',
      width: opts.lineWidth ?? 1,
    }
  }

  // Rounded corners
  if (opts.rectRadius !== undefined) {
    result.rectRadius = opts.rectRadius
  }

  // Dash type for lines/borders
  if (opts.dashType) {
    result.line = result.line ?? { color: '000000', width: 1 }
    result.line.dashType = opts.dashType
  }

  // Shadow
  if (opts.shadow) {
    result.shadow = opts.shadow
  }

  // Shape-specific options
  if (opts.shape) {
    result.shape = opts.shape
  }

  // Rotate
  if (opts.rotate) {
    result.rotate = opts.rotate
  }

  return result
}

/**
 * Normalize text options for pptxgenjs addText.
 */
function normalizeTextOpts(opts: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
  }

  // Text content and styling
  const textOpts: Record<string, any> = {
    text: String(opts.text ?? ''),
    options: {},
  }

  if (opts.fontSize) textOpts.options.fontSize = opts.fontSize
  if (opts.fontFace) textOpts.options.fontFace = opts.fontFace
  if (opts.bold) textOpts.options.bold = opts.bold
  if (opts.italic) textOpts.options.italic = opts.italic
  if (opts.color) textOpts.options.color = stripHash(String(opts.color))
  if (opts.align) textOpts.options.align = opts.align
  if (opts.valign) textOpts.options.valign = opts.valign

  // Paragraph-level options
  result.text = [textOpts]

  // Shape-level options
  if (opts.fill) result.fill = { color: stripHash(String(opts.fill)) }
  if (opts.opacity !== undefined && result.fill) result.fill.opacity = opts.opacity

  // Border
  if (opts.lineColor || opts.lineWidth) {
    result.line = {
      color: opts.lineColor ? stripHash(String(opts.lineColor)) : '000000',
      width: opts.lineWidth ?? 0.5,
    }
  }

  if (opts.rectRadius) result.rectRadius = opts.rectRadius

  return result
}

/**
 * Normalize line options for pptxgenjs addShape('line').
 * pptxgenjs lines use x,y,w,h where w/h can be negative for direction.
 */
function normalizeLineOpts(opts: Record<string, any>): Record<string, any> {
  const result: Record<string, any> = {
    x: opts.x,
    y: opts.y,
    w: opts.w,
    h: opts.h,
  }

  if (opts.lineColor) {
    result.line = { color: stripHash(String(opts.lineColor)), width: opts.lineWidth ?? 1 }
  }
  if (opts.dashType) {
    result.line = result.line ?? { color: '000000', width: 1 }
    result.line.dashType = opts.dashType
  }

  // Flip direction flags for lines
  if (opts.flipH) result.flipH = opts.flipH
  if (opts.flipV) result.flipV = opts.flipV

  return result
}

/**
 * Remove leading '#' from color strings if present.
 * pptxgenjs expects colors without the '#' prefix.
 */
function stripHash(color: string): string {
  return color.startsWith('#') ? color.slice(1) : color
}
