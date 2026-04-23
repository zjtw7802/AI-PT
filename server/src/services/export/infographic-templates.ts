/**
 * Infographic template system — shape-based visualization templates
 * for pptxgenjs that cannot be rendered as native chart types.
 *
 * Each template defines a render function that produces an array of
 * PptxShape descriptors which the renderer converts into pptxgenjs
 * addShape / addText calls on a slide.
 *
 * Colors are extracted from the corresponding ppt-master SVG templates.
 */

/* ================================================================
 * Types
 * ================================================================ */

export interface InfoGraphicTemplate {
  id: string
  name: string
  nameZh: string
  /** Template category */
  category: 'process' | 'timeline' | 'comparison' | 'hierarchy' | 'matrix' | 'kpi' | 'other'
  /** Use-case description */
  description: string
  /** Maximum data items the template can display */
  maxItems: number
  /** Color palette (HEX, no # prefix) */
  colors: string[]
  /** Render function: given data and area, returns shape descriptors */
  render: (data: InfoGraphicData, area: RenderArea) => PptxShape[]
}

export interface InfoGraphicData {
  title?: string
  subtitle?: string
  items: InfoGraphicItem[]
}

export interface InfoGraphicItem {
  label: string
  value?: string | number
  description?: string
  icon?: string
  /** Optional status: for timeline, gantt etc. */
  status?: 'completed' | 'in-progress' | 'planned'
  /** Optional sub-items (for org chart children, fishbone branches) */
  children?: InfoGraphicItem[]
  /** Optional numeric position for gantt/roadmap (0-100 scale) */
  startPos?: number
  endPos?: number
}

export interface RenderArea {
  x: number
  y: number
  w: number
  h: number
}

export interface PptxShape {
  type: 'rect' | 'line' | 'text' | 'circle' | 'arrow' | 'trapezoid' | 'roundedRect'
  options: Record<string, unknown>
}

/* ================================================================
 * Color palettes extracted from SVG templates
 * ================================================================ */

const PALETTES = {
  // KPI Cards — from kpi_cards.svg
  kpi: {
    indicators: ['2196F3', '4CAF50', 'FF9800', '9C27B0'],
    bg: 'F8F9FA',
    cardBg: 'FFFFFF',
    cardBorder: 'E8EAED',
    textDark: '1A252F',
    textMuted: '5F6368',
    textLight: '9AA0A6',
    greenUp: '27AE60',
    redDown: 'E74C3C',
  },
  // Timeline — from timeline.svg
  timeline: {
    completed: '4CAF50',
    completedDark: '388E3C',
    inProgress: '2196F3',
    inProgressDark: '1976D2',
    planned: 'E0E0E0',
    plannedText: '607D8B',
    line: 'E0E0E0',
    textDark: '2C3E50',
    textMuted: '5D6D7E',
    white: 'FFFFFF',
  },
  // Process Flow — from process_flow.svg
  processFlow: {
    step: '2196F3',
    stepDark: '1976D2',
    decision: 'FF9800',
    decisionDark: 'F57C00',
    end: '4CAF50',
    endDark: '388E3C',
    rework: 'F57C00',
    bg: 'FAFBFC',
    textDark: '1A252F',
    textMuted: '9AA0A6',
    white: 'FFFFFF',
  },
  // Pyramid — from pyramid_chart.svg
  pyramid: {
    layers: ['6C5CE7', 'A29BFE', '74B9FF', '55EFC4', 'FDCB6E'],
    bg: 'F8F9FA',
    textDark: '1A252F',
    textMuted: '7F8C8D',
    white: 'FFFFFF',
  },
  // SWOT — from swot_analysis.svg
  swot: {
    strengths: '4CAF50',
    strengthsBg: 'E8F5E9',
    weaknesses: 'E74C3C',
    weaknessesBg: 'FFEBEE',
    opportunities: '2196F3',
    opportunitiesBg: 'E3F2FD',
    threats: 'FF9800',
    threatsBg: 'FFF3E0',
    bg: 'FAFBFC',
    textDark: '2C3E50',
    white: 'FFFFFF',
  },
  // Comparison Columns — from comparison_columns.svg
  comparisonColumns: {
    primary: '6C5CE7',
    highlight: '00B894',
    enterprise: '1A252F',
    bg: 'F8F9FA',
    textDark: '1A252F',
    textMuted: '95A5A6',
    checkMark: '00B894',
    crossMark: 'BDC3C7',
    white: 'FFFFFF',
  },
  // Gantt — from gantt_chart.svg
  gantt: {
    phase1: '2196F3',
    phase1Dark: '1976D2',
    phase2: '4CAF50',
    phase2Dark: '388E3C',
    phase3: 'FF9800',
    phase3Dark: 'F57C00',
    phase4: '9C27B0',
    phase4Dark: '7B1FA2',
    milestone: 'E74C3C',
    bg: 'FFFFFF',
    grid: 'E0E0E0',
    textDark: '2C3E50',
    textMuted: '5D6D7E',
    white: 'FFFFFF',
  },
  // Matrix 2x2 — from matrix_2x2.svg
  matrix: {
    star: '4CAF50',
    starBg: 'C8E6C9',
    question: 'FF9800',
    questionBg: 'FFE082',
    dog: 'E74C3C',
    dogBg: 'FFCDD2',
    cashCow: '2196F3',
    cashCowBg: 'BBDEFB',
    bg: 'FAFBFC',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Venn Diagram — from venn_diagram.svg
  venn: {
    circle1: '2196F3',
    circle2: '4CAF50',
    circle3: 'FF9800',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Hub & Spoke — from hub_spoke.svg
  hubSpoke: {
    hub: '2196F3',
    hubDark: '1976D2',
    spokes: ['4CAF50', 'FF9800', '9C27B0', 'EF5350', '00BCD4', '8BC34A'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Chevron Process — from chevron_process.svg
  chevron: {
    steps: ['2196F3', '42A5F5', '4CAF50', '66BB6A', 'FF9800', 'FFB74D'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Org Chart — from org_chart.svg
  orgChart: {
    level1: '2196F3',
    level2: '42A5F5',
    level3: '90CAF9',
    connector: '90A4AE',
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Mind Map — from mind_map.svg
  mindMap: {
    center: '2196F3',
    branches: ['4CAF50', 'FF9800', '9C27B0', 'EF5350', '00BCD4', '8BC34A'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Pros & Cons — from pros_cons_chart.svg
  prosCons: {
    pros: '4CAF50',
    prosBg: 'E8F5E9',
    cons: 'E74C3C',
    consBg: 'FFEBEE',
    bg: 'FFFFFF',
    textDark: '2C3E50',
    textMuted: '7F8C8D',
    white: 'FFFFFF',
  },
  // Numbered Steps — from numbered_steps.svg
  numberedSteps: {
    steps: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Cycle Diagram — from cycle_diagram.svg
  cycle: {
    segments: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Comparison Table — from comparison_table.svg
  comparisonTable: {
    header: '2196F3',
    highlight: 'E8F5E9',
    bg: 'FFFFFF',
    textDark: '2C3E50',
    border: 'E0E0E0',
    white: 'FFFFFF',
  },
  // Concentric Circles — from concentric_circles.svg
  concentric: {
    rings: ['2196F3', '42A5F5', '90CAF9', 'BBDEFB', 'E3F2FD'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    textMuted: '7F8C8D',
    white: 'FFFFFF',
  },
  // Fishbone — from fishbone_diagram.svg
  fishbone: {
    spine: '455A64',
    branches: ['2196F3', '4CAF50', 'FF9800', '9C27B0', 'EF5350', '00BCD4'],
    bg: 'FFFFFF',
    textDark: '2C3E50',
    white: 'FFFFFF',
  },
  // Porter Five Forces — from porter_five_forces.svg
  porter: {
    center: '2196F3',
    forces: ['4CAF50', 'FF9800', '9C27B0', 'EF5350', '00BCD4'],
    bg: 'FFFFFF',
    textDark: '2C3E50',
    white: 'FFFFFF',
  },
  // Icon Grid — from icon_grid.svg
  iconGrid: {
    accents: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A', 'EF5350', 'E91E63', 'F5A623'],
    bg: 'FFFFFF',
    cardBg: 'FFFFFF',
    textDark: '1A252F',
    textMuted: '7F8C8D',
    white: 'FFFFFF',
  },
  // Vertical Roadmap — from roadmap_vertical.svg
  roadmap: {
    completed: '4CAF50',
    inProgress: '2196F3',
    planned: 'E0E0E0',
    bg: 'FFFFFF',
    textDark: '2C3E50',
    white: 'FFFFFF',
  },
  // Sector Diagram — from sector_diagram.svg
  sector: {
    segments: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A', 'EF5350', 'E91E63'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Snake Flow — from snake_flow.svg
  snakeFlow: {
    steps: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A', 'EF5350', 'E91E63', 'F5A623', '6C5CE7'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
  // Vertical List — from vertical_list.svg
  verticalList: {
    accents: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A'],
    bg: 'FFFFFF',
    cardBg: 'FFFFFF',
    textDark: '1A252F',
    textMuted: '7F8C8D',
    white: 'FFFFFF',
  },
  // Isometric Stairs — from isometric_stairs.svg
  isometricStairs: {
    steps: ['2196F3', '4CAF50', 'FF9800', '9C27B0', '00BCD4', '8BC34A', 'EF5350'],
    bg: 'FFFFFF',
    textDark: '1A252F',
    white: 'FFFFFF',
  },
}

/* ================================================================
 * Helper: create standard shapes
 * ================================================================ */

function rect(x: number, y: number, w: number, h: number, fill: string, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'rect', options: { x, y, w, h, fill, rectRadius: 0, ...opts } }
}

function roundedRect(x: number, y: number, w: number, h: number, fill: string, radius = 0.1, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'roundedRect', options: { x, y, w, h, fill, rectRadius: radius, ...opts } }
}

function text(x: number, y: number, w: number, h: number, content: string, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'text', options: { x, y, w, h, text: content, fontSize: 12, fontFace: 'Microsoft YaHei', color: '1A252F', ...opts } }
}

function line(x1: number, y1: number, x2: number, y2: number, color: string, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'line', options: { x: x1, y: y1, w: x2 - x1, h: y2 - y1, lineColor: color, lineWidth: 1, ...opts } }
}

function circle(cx: number, cy: number, r: number, fill: string, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'circle', options: { x: cx - r, y: cy - r, w: r * 2, h: r * 2, fill, ...opts } }
}

function arrow(x: number, y: number, w: number, h: number, fill: string, opts: Record<string, unknown> = {}): PptxShape {
  return { type: 'arrow', options: { x, y, w, h, fill, ...opts } }
}

/* ================================================================
 * Renderers — one per B-class template
 * ================================================================ */

/** 1. KPI Cards — 2×2 card layout with indicator bars, big numbers, and trend */
function renderKpiCards(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.kpi
  const items = data.items.slice(0, 4)
  const gap = 0.15
  const cols = items.length >= 4 ? 2 : items.length
  const rows = items.length >= 3 ? 2 : 1
  const cardW = (area.w - gap * (cols + 1)) / cols
  const cardH = (area.h - gap * (rows + 1)) / rows

  items.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cx = area.x + gap + col * (cardW + gap)
    const cy = area.y + gap + row * (cardH + gap)
    const accent = p.indicators[i % p.indicators.length]

    // Card background
    shapes.push(roundedRect(cx, cy, cardW, cardH, p.cardBg, 0.05, { lineColor: p.cardBorder, lineWidth: 0.5 }))

    // Left accent bar
    shapes.push(roundedRect(cx + 0.05, cy + 0.1, 0.06, cardH * 0.35, accent, 0.5))

    // Label
    shapes.push(text(cx + 0.2, cy + 0.1, cardW - 0.3, 0.3, item.label, { fontSize: 10, color: p.textMuted }))

    // Value (big number)
    shapes.push(text(cx + 0.2, cy + 0.35, cardW - 0.3, 0.5, String(item.value ?? ''), { fontSize: 28, color: p.textDark, bold: true }))

    // Description / trend
    if (item.description) {
      shapes.push(text(cx + 0.2, cy + cardH - 0.35, cardW - 0.3, 0.25, item.description, { fontSize: 9, color: p.textLight }))
    }
  })

  return shapes
}

/** 2. Timeline — horizontal line with milestone nodes above/below alternately */
function renderTimeline(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.timeline
  const items = data.items.slice(0, 8)
  if (items.length === 0) return shapes

  const lineY = area.y + area.h * 0.5
  const startX = area.x + 0.3
  const endX = area.x + area.w - 0.3
  const spacing = (endX - startX) / Math.max(items.length - 1, 1)

  // Main timeline line
  shapes.push(line(startX, lineY, endX, lineY, p.line, { lineWidth: 3 }))

  // Completed progress bar
  const completedCount = items.filter(it => it.status === 'completed').length
  if (completedCount > 0) {
    const progressEnd = startX + spacing * completedCount
    shapes.push(line(startX, lineY, progressEnd, lineY, p.completed, { lineWidth: 3 }))
  }

  items.forEach((item, i) => {
    const nodeX = startX + i * spacing
    const isAbove = i % 2 === 0
    const nodeColor = item.status === 'completed' ? p.completed
      : item.status === 'in-progress' ? p.inProgress
      : p.planned

    // Node circle
    const nodeR = item.status === 'in-progress' ? 0.18 : 0.15
    shapes.push(circle(nodeX, lineY, nodeR, nodeColor, { lineColor: p.white, lineWidth: 2 }))

    // For in-progress, add inner dot
    if (item.status === 'in-progress') {
      shapes.push(circle(nodeX, lineY, 0.06, p.white))
    }

    // Card position: above or below
    const cardW = spacing * 0.8
    const cardH = area.h * 0.3
    const cardY = isAbove ? lineY - 0.15 - cardH : lineY + 0.15 + 0.1
    const cardX = nodeX - cardW / 2

    // Connector line
    if (isAbove) {
      shapes.push(line(nodeX, lineY - nodeR, nodeX, cardY + cardH, nodeColor, { lineWidth: 1, dashType: 'dash' }))
    } else {
      shapes.push(line(nodeX, lineY + nodeR, nodeX, cardY, nodeColor, { lineWidth: 1, dashType: 'dash' }))
    }

    // Card
    const cardBorder = nodeColor
    const cardFill = item.status === 'planned' ? 'F8F9FA' : p.white
    shapes.push(roundedRect(cardX, cardY, cardW, cardH, cardFill, 0.06, { lineColor: cardBorder, lineWidth: 1.5 }))

    // Label inside card
    shapes.push(text(cardX + 0.05, cardY + 0.05, cardW - 0.1, 0.2, item.label, { fontSize: 8, color: nodeColor, bold: true, align: 'center' }))

    // Title
    shapes.push(text(cardX + 0.05, cardY + 0.25, cardW - 0.1, 0.2, item.value ? String(item.value) : '', { fontSize: 10, color: p.textDark, bold: true, align: 'center' }))

    // Description
    if (item.description) {
      shapes.push(text(cardX + 0.05, cardY + cardH - 0.25, cardW - 0.1, 0.2, item.description, { fontSize: 7, color: p.textMuted, align: 'center' }))
    }
  })

  return shapes
}

/** 3. Process Flow — horizontal steps connected by arrows */
function renderProcessFlow(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.processFlow
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const stepW = (area.w - 0.2) / items.length - 0.12
  const stepH = Math.min(area.h * 0.35, 0.8)
  const stepY = area.y + (area.h - stepH) / 2

  items.forEach((item, i) => {
    const stepX = area.x + 0.1 + i * (stepW + 0.12)
    const stepColor = i === items.length - 1 ? p.end : p.step

    // Step box
    const radius = i === 0 || i === items.length - 1 ? 0.3 : 0.08
    shapes.push(roundedRect(stepX, stepY, stepW, stepH, stepColor, radius))

    // Step number
    shapes.push(text(stepX, stepY + 0.05, stepW, 0.25, `${i + 1}`, { fontSize: 14, color: p.white, bold: true, align: 'center' }))

    // Step label
    shapes.push(text(stepX + 0.05, stepY + stepH * 0.45, stepW - 0.1, 0.3, item.label, { fontSize: 9, color: p.white, bold: true, align: 'center' }))

    // Description
    if (item.description) {
      shapes.push(text(stepX + 0.05, stepY + stepH * 0.7, stepW - 0.1, 0.25, item.description, { fontSize: 7, color: p.white, align: 'center' }))
    }

    // Arrow connector (not for last item)
    if (i < items.length - 1) {
      const arrowX = stepX + stepW + 0.01
      const arrowY = stepY + stepH / 2 - 0.08
      shapes.push(arrow(arrowX, arrowY, 0.1, 0.16, p.stepDark))
    }
  })

  return shapes
}

/** 4. Pyramid — stacked trapezoid layers */
function renderPyramid(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.pyramid
  const items = data.items.slice(0, 5)
  if (items.length === 0) return shapes

  const layerCount = items.length
  const totalH = area.h - 0.2
  const layerH = totalH / layerCount
  const centerX = area.x + area.w * 0.35

  items.forEach((item, i) => {
    const layerIndex = layerCount - 1 - i // top = last index
    const y = area.y + 0.1 + layerIndex * layerH
    const topWidth = 0.3 + i * (area.w * 0.5 / layerCount)
    const bottomWidth = 0.3 + (i + 1) * (area.w * 0.5 / layerCount)
    const color = p.layers[i % p.layers.length]

    // Trapezoid layer (approximated with rect; pptxgenjs supports trapezoid shape)
    shapes.push({ type: 'trapezoid', options: {
      x: centerX - bottomWidth / 2,
      y: y + 0.03,
      w: bottomWidth,
      h: layerH - 0.06,
      fill: color,
    }})

    // Layer label
    shapes.push(text(centerX - bottomWidth / 2, y + layerH * 0.2, bottomWidth, layerH * 0.5, item.label, {
      fontSize: 10, color: p.white, bold: true, align: 'center', valign: 'middle',
    }))
  })

  // Right side description cards
  const cardX = area.x + area.w * 0.7
  const cardW = area.w * 0.28
  items.forEach((item, i) => {
    const layerIndex = layerCount - 1 - i
    const cardY = area.y + 0.1 + layerIndex * layerH
    const color = p.layers[i % p.layers.length]

    shapes.push(roundedRect(cardX, cardY + 0.03, cardW, layerH - 0.06, p.white, 0.06, { lineColor: color, lineWidth: 1 }))
    // Left accent
    shapes.push(rect(cardX, cardY + 0.03, 0.04, layerH - 0.06, color, { rectRadius: 0.02 }))
    // Label
    shapes.push(text(cardX + 0.08, cardY + 0.06, cardW - 0.1, 0.2, item.label, { fontSize: 9, color: p.textDark, bold: true }))
    // Description
    if (item.description) {
      shapes.push(text(cardX + 0.08, cardY + layerH * 0.4, cardW - 0.1, 0.2, item.description, { fontSize: 7, color: p.textMuted }))
    }
  })

  return shapes
}

/** 5. SWOT Analysis — 2×2 colored quadrant grid */
function renderSwot(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.swot

  // Default 4 items for S, W, O, T
  const swotItems = data.items.slice(0, 4)
  const labels = ['Strengths', 'Weaknesses', 'Opportunities', 'Threats']
  const headerColors = [p.strengths, p.weaknesses, p.opportunities, p.threats]
  const bgColors = [p.strengthsBg, p.weaknessesBg, p.opportunitiesBg, p.threatsBg]
  const gap = 0.12
  const halfW = (area.w - gap) / 2
  const halfH = (area.h - gap) / 2

  const positions = [
    { x: area.x, y: area.y },                         // top-left: Strengths
    { x: area.x + halfW + gap, y: area.y },           // top-right: Weaknesses
    { x: area.x, y: area.y + halfH + gap },           // bottom-left: Opportunities
    { x: area.x + halfW + gap, y: area.y + halfH + gap }, // bottom-right: Threats
  ]

  positions.forEach((pos, i) => {
    // Background
    shapes.push(roundedRect(pos.x, pos.y, halfW, halfH, bgColors[i], 0.04, { lineColor: headerColors[i], lineWidth: 2 }))

    // Header bar
    shapes.push(roundedRect(pos.x, pos.y, halfW, 0.4, headerColors[i], 0.04))

    // Header text
    shapes.push(text(pos.x + 0.1, pos.y + 0.05, halfW - 0.2, 0.3, labels[i], { fontSize: 14, color: p.white, bold: true }))

    // Content
    const item = swotItems[i]
    if (item) {
      // Main label
      shapes.push(text(pos.x + 0.15, pos.y + 0.5, halfW - 0.3, 0.3, item.label, { fontSize: 10, color: p.textDark, bold: true }))
      // Description bullet points
      if (item.description) {
        const lines = item.description.split(/[;；|]/).filter(l => l.trim())
        lines.slice(0, 4).forEach((line, li) => {
          shapes.push(text(pos.x + 0.2, pos.y + 0.8 + li * 0.25, halfW - 0.35, 0.2, `• ${line.trim()}`, { fontSize: 8, color: p.textDark }))
        })
      }
    }
  })

  // Center circle
  const centerX = area.x + area.w / 2
  const centerY = area.y + area.h / 2
  shapes.push(circle(centerX, centerY, 0.3, '2C3E50'))
  shapes.push(text(centerX - 0.25, centerY - 0.15, 0.5, 0.15, 'SWOT', { fontSize: 10, color: p.white, bold: true, align: 'center' }))
  shapes.push(text(centerX - 0.25, centerY + 0.02, 0.5, 0.15, 'Analysis', { fontSize: 7, color: p.white, align: 'center' }))

  return shapes
}

/** 6. Matrix 2x2 — Boston Matrix with quadrant labels */
function renderMatrix2x2(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.matrix
  const items = data.items.slice(0, 8)
  const gap = 0.08
  const halfW = (area.w - gap) / 2
  const halfH = (area.h - gap - 0.4) / 2

  const quadrants = [
    { label: '问题产品', sublabel: 'Question Marks', color: p.question, bg: p.questionBg, x: area.x, y: area.y + 0.4 },
    { label: '明星产品', sublabel: 'Stars', color: p.star, bg: p.starBg, x: area.x + halfW + gap, y: area.y + 0.4 },
    { label: '瘦狗产品', sublabel: 'Dogs', color: p.dog, bg: p.dogBg, x: area.x, y: area.y + 0.4 + halfH + gap },
    { label: '现金牛产品', sublabel: 'Cash Cows', color: p.cashCow, bg: p.cashCowBg, x: area.x + halfW + gap, y: area.y + 0.4 + halfH + gap },
  ]

  // Axis labels
  shapes.push(text(area.x, area.y, area.w, 0.2, '市场增长率 ↑', { fontSize: 10, color: p.textDark, bold: true, align: 'center' }))
  shapes.push(text(area.x, area.y + area.h - 0.2, area.w, 0.2, '市场占有率 →', { fontSize: 10, color: p.textDark, bold: true, align: 'center' }))

  quadrants.forEach((q, qi) => {
    // Quadrant background
    shapes.push(rect(q.x, q.y, halfW, halfH, q.bg, { lineColor: p.white, lineWidth: 3 }))

    // Quadrant label
    shapes.push(text(q.x + 0.1, q.y + 0.08, halfW - 0.2, 0.25, q.label, { fontSize: 12, color: q.color, bold: true }))
    shapes.push(text(q.x + 0.1, q.y + 0.3, halfW - 0.2, 0.2, q.sublabel, { fontSize: 7, color: q.color }))

    // Items in this quadrant (distribute items across quadrants)
    const qItems = items.filter((_, idx) => idx % 4 === qi)
    qItems.slice(0, 3).forEach((item, ii) => {
      const bx = q.x + 0.2 + ii * (halfW * 0.28)
      const by = q.y + halfH * 0.5
      const r = Math.max(0.15, Math.min(0.25, halfW * 0.1))
      shapes.push(circle(bx, by, r, q.color, { opacity: 0.85 }))
      shapes.push(text(bx - r, by - 0.08, r * 2, 0.15, item.label, { fontSize: 7, color: p.white, bold: true, align: 'center' }))
    })
  })

  // Center crosshair
  const cx = area.x + halfW + gap / 2
  const cy = area.y + 0.4 + halfH + gap / 2
  shapes.push(line(area.x, cy, area.x + area.w, cy, p.textDark, { lineWidth: 2 }))
  shapes.push(line(cx, area.y + 0.4, cx, area.y + area.h, p.textDark, { lineWidth: 2 }))

  return shapes
}

/** 7. Comparison Columns — pricing/tier card layout */
function renderComparisonColumns(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.comparisonColumns
  const items = data.items.slice(0, 4)
  if (items.length === 0) return shapes

  const gap = 0.12
  const colW = (area.w - gap * (items.length + 1)) / items.length
  const headerH = 1.0

  items.forEach((item, i) => {
    const colX = area.x + gap + i * (colW + gap)
    const isHighlight = i === Math.floor(items.length / 2) // Middle column highlighted
    const headerColor = isHighlight ? p.highlight : p.primary

    // Card background
    const cardY = isHighlight ? area.y - 0.1 : area.y
    const cardH = isHighlight ? area.h + 0.1 : area.h
    shapes.push(roundedRect(colX, cardY, colW, cardH, p.white, 0.08, { lineColor: p.textMuted, lineWidth: 0.5 }))

    // Header
    shapes.push(roundedRect(colX, cardY, colW, headerH, headerColor, 0.08))

    // "Recommended" badge for highlight
    if (isHighlight) {
      shapes.push(roundedRect(colX + colW / 2 - 0.4, cardY - 0.15, 0.8, 0.25, p.highlight, 0.5))
      shapes.push(text(colX + colW / 2 - 0.35, cardY - 0.13, 0.7, 0.2, '推荐', { fontSize: 8, color: p.white, bold: true, align: 'center' }))
    }

    // Tier name
    shapes.push(text(colX, cardY + 0.15, colW, 0.3, item.label, { fontSize: 12, color: p.white, bold: true, align: 'center' }))

    // Price / Value
    shapes.push(text(colX, cardY + 0.5, colW, 0.4, String(item.value ?? ''), { fontSize: 22, color: p.textDark, bold: true, align: 'center' }))

    // Description bullets
    if (item.description) {
      const features = item.description.split(/[;；|]/).filter(l => l.trim())
      features.slice(0, 6).forEach((feat, fi) => {
        const fy = cardY + headerH + 0.15 + fi * 0.3
        const check = fi < 4 ? '✓' : '—'
        const checkColor = fi < 4 ? p.checkMark : p.crossMark
        shapes.push(text(colX + 0.1, fy, 0.15, 0.2, check, { fontSize: 9, color: checkColor }))
        shapes.push(text(colX + 0.3, fy, colW - 0.4, 0.2, feat.trim(), { fontSize: 8, color: p.textDark }))
      })
    }
  })

  return shapes
}

/** 8. Gantt Chart — task bars on time grid */
function renderGantt(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.gantt
  const items = data.items.slice(0, 12)
  if (items.length === 0) return shapes

  const labelW = area.w * 0.22
  const chartX = area.x + labelW
  const chartW = area.w - labelW
  const headerH = 0.35
  const rowH = Math.min(0.5, (area.h - headerH) / items.length)
  const phaseColors = [p.phase1, p.phase2, p.phase3, p.phase4]

  // Header background
  shapes.push(rect(chartX, area.y, chartW, headerH, 'F5F5F5'))

  // Time axis labels (6 months)
  for (let m = 0; m < 6; m++) {
    const mx = chartX + (m / 6) * chartW
    shapes.push(line(mx, area.y, mx, area.y + area.h, p.grid, { lineWidth: 0.5 }))
    shapes.push(text(mx, area.y + 0.05, chartW / 6, 0.25, `${m + 1}月`, { fontSize: 8, color: p.textMuted, align: 'center' }))
  }

  items.forEach((item, i) => {
    const rowY = area.y + headerH + i * rowH

    // Row background (alternating)
    if (i % 2 === 1) {
      shapes.push(rect(area.x, rowY, area.w, rowH, 'FAFAFA'))
    }

    // Task label
    shapes.push(text(area.x + 0.05, rowY + 0.05, labelW - 0.1, rowH - 0.1, `${i + 1}. ${item.label}`, { fontSize: 8, color: p.textDark, bold: true }))

    // Task bar
    const start = (item.startPos ?? Math.min(i * 8, 80)) / 100
    const end = (item.endPos ?? Math.min(start + 0.2, 1.0))
    const barX = chartX + start * chartW
    const barW = Math.max((end - start) * chartW, 0.2)
    const barColor = phaseColors[Math.floor(i / 3) % phaseColors.length]
    shapes.push(roundedRect(barX, rowY + rowH * 0.25, barW, rowH * 0.5, barColor, 0.3))

    // Duration label on bar
    if (item.description) {
      shapes.push(text(barX, rowY + rowH * 0.25, barW, rowH * 0.5, item.description, { fontSize: 7, color: p.white, align: 'center', valign: 'middle' }))
    }
  })

  return shapes
}

/** 9. Venn Diagram — 2-3 overlapping circles */
function renderVenn(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.venn
  const items = data.items.slice(0, 3)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const r = Math.min(area.w, area.h) * 0.25

  const circleColors = [p.circle1, p.circle2, p.circle3]
  const offsets = items.length === 2
    ? [{ x: -r * 0.4, y: 0 }, { x: r * 0.4, y: 0 }]
    : [{ x: 0, y: -r * 0.35 }, { x: -r * 0.4, y: r * 0.25 }, { x: r * 0.4, y: r * 0.25 }]

  items.forEach((item, i) => {
    const ox = offsets[i].x
    const oy = offsets[i].y
    shapes.push(circle(cx + ox, cy + oy, r, circleColors[i % 3], { opacity: 0.4 }))
    // Label
    const labelY = cy + oy - r * 0.6
    shapes.push(text(cx + ox - r, labelY, r * 2, 0.3, item.label, { fontSize: 12, color: circleColors[i % 3], bold: true, align: 'center' }))
    if (item.description) {
      shapes.push(text(cx + ox - r, labelY + 0.3, r * 2, 0.25, item.description, { fontSize: 8, color: '333333', align: 'center' }))
    }
  })

  return shapes
}

/** 10. Hub & Spoke — central hub with satellite nodes */
function renderHubSpoke(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.hubSpoke
  const items = data.items.slice(0, 8)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const hubR = Math.min(area.w, area.h) * 0.12
  const spokeR = hubR * 0.7
  const orbitR = Math.min(area.w, area.h) * 0.35

  // Hub
  shapes.push(circle(cx, cy, hubR, p.hub))
  shapes.push(text(cx - hubR, cy - 0.12, hubR * 2, 0.24, data.title ?? '核心', { fontSize: 11, color: p.white, bold: true, align: 'center', valign: 'middle' }))

  // Spokes
  items.forEach((item, i) => {
    const angle = (2 * Math.PI * i / items.length) - Math.PI / 2
    const sx = cx + Math.cos(angle) * orbitR
    const sy = cy + Math.sin(angle) * orbitR
    const spokeColor = p.spokes[i % p.spokes.length]

    // Connection line
    shapes.push(line(cx, cy, sx, sy, 'BDC3C7', { lineWidth: 1.5 }))

    // Spoke node
    shapes.push(circle(sx, sy, spokeR, spokeColor))
    shapes.push(text(sx - spokeR, sy - 0.1, spokeR * 2, 0.2, item.label, { fontSize: 8, color: p.white, bold: true, align: 'center', valign: 'middle' }))
  })

  return shapes
}

/** 11. Chevron Process — arrow-chain steps */
function renderChevronProcess(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.chevron
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const stepW = (area.w - 0.1) / items.length - 0.05
  const stepH = area.h * 0.45
  const stepY = area.y + (area.h - stepH) / 2

  items.forEach((item, i) => {
    const stepX = area.x + 0.05 + i * (stepW + 0.05)
    const stepColor = p.steps[i % p.steps.length]

    // Chevron shape (using arrow shape type)
    shapes.push({ type: 'arrow', options: {
      x: stepX,
      y: stepY,
      w: stepW + 0.05,
      h: stepH,
      fill: stepColor,
      shape: 'chevron',
    }})

    // Step number
    shapes.push(text(stepX, stepY + stepH * 0.15, stepW, 0.2, `${i + 1}`, { fontSize: 10, color: p.white, bold: true, align: 'center' }))

    // Label
    shapes.push(text(stepX, stepY + stepH * 0.4, stepW, 0.3, item.label, { fontSize: 9, color: p.white, bold: true, align: 'center' }))

    // Description below
    if (item.description) {
      shapes.push(text(stepX, stepY + stepH + 0.1, stepW, 0.25, item.description, { fontSize: 7, color: p.textDark, align: 'center' }))
    }
  })

  return shapes
}

/** 12. Org Chart — hierarchical tree */
function renderOrgChart(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.orgChart
  const items = data.items.slice(0, 7)
  if (items.length === 0) return shapes

  const boxW = area.w * 0.2
  const boxH = 0.55
  const gap = 0.1

  // Root node at top center
  const root = items[0]
  const rootX = area.x + area.w / 2 - boxW / 2
  const rootY = area.y
  shapes.push(roundedRect(rootX, rootY, boxW, boxH, p.level1, 0.08))
  shapes.push(text(rootX, rootY + 0.1, boxW, 0.25, root.label, { fontSize: 10, color: p.white, bold: true, align: 'center' }))
  if (root.value) {
    shapes.push(text(rootX, rootY + 0.3, boxW, 0.2, String(root.value), { fontSize: 8, color: p.white, align: 'center' }))
  }

  // Children
  const children = items.slice(1)
  const childY = rootY + boxH + gap * 2
  const totalChildW = children.length * boxW + (children.length - 1) * gap
  const startX = area.x + (area.w - totalChildW) / 2

  children.forEach((child, i) => {
    const childX = startX + i * (boxW + gap)
    const childColor = i < 2 ? p.level2 : p.level3

    // Connector from root to child
    shapes.push(line(area.x + area.w / 2, rootY + boxH, childX + boxW / 2, childY, p.connector, { lineWidth: 1.5 }))

    // Child box
    shapes.push(roundedRect(childX, childY, boxW, boxH, childColor, 0.06))
    shapes.push(text(childX, childY + 0.1, boxW, 0.25, child.label, { fontSize: 8, color: p.white, bold: true, align: 'center' }))
    if (child.value) {
      shapes.push(text(childX, childY + 0.3, boxW, 0.2, String(child.value), { fontSize: 7, color: p.white, align: 'center' }))
    }

    // Grandchildren (if any)
    if (child.children && child.children.length > 0) {
      const grandY = childY + boxH + gap
      const gCount = child.children.length
      const gBoxW = boxW * 0.7
      const gTotalW = gCount * gBoxW + (gCount - 1) * gap * 0.5
      const gStartX = childX + (boxW - gTotalW) / 2

      child.children.slice(0, 3).forEach((gc, gi) => {
        const gx = gStartX + gi * (gBoxW + gap * 0.5)
        shapes.push(line(childX + boxW / 2, childY + boxH, gx + gBoxW / 2, grandY, p.connector, { lineWidth: 1 }))
        shapes.push(roundedRect(gx, grandY, gBoxW, boxH * 0.7, 'FFFFFF', 0.04, { lineColor: childColor, lineWidth: 1 }))
        shapes.push(text(gx, grandY + 0.05, gBoxW, 0.2, gc.label, { fontSize: 7, color: p.textDark, align: 'center' }))
      })
    }
  })

  return shapes
}

/** 13. Mind Map — center + radiating branches */
function renderMindMap(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.mindMap
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const hubR = Math.min(area.w, area.h) * 0.1
  const branchDist = Math.min(area.w, area.h) * 0.35

  // Center node
  shapes.push(circle(cx, cy, hubR, p.center))
  shapes.push(text(cx - hubR, cy - 0.1, hubR * 2, 0.2, data.title ?? '主题', { fontSize: 10, color: p.white, bold: true, align: 'center', valign: 'middle' }))

  // Branches
  items.forEach((item, i) => {
    const angle = (2 * Math.PI * i / items.length) - Math.PI / 2
    const bx = cx + Math.cos(angle) * branchDist
    const by = cy + Math.sin(angle) * branchDist
    const branchColor = p.branches[i % p.branches.length]

    // Line
    shapes.push(line(cx, cy, bx, by, branchColor, { lineWidth: 2 }))

    // Branch node
    const nodeR = hubR * 0.7
    shapes.push(circle(bx, by, nodeR, branchColor))
    shapes.push(text(bx - nodeR, by - 0.08, nodeR * 2, 0.16, item.label, { fontSize: 8, color: p.white, bold: true, align: 'center', valign: 'middle' }))

    // Sub-items text
    if (item.description) {
      const descAngle = angle
      const descDist = nodeR + 0.15
      const dx = bx + Math.cos(descAngle) * descDist
      const dy = by + Math.sin(descAngle) * descDist
      shapes.push(text(dx - 0.4, dy - 0.1, 0.8, 0.2, item.description, { fontSize: 7, color: p.textDark, align: 'center' }))
    }
  })

  return shapes
}

/** 14. Pros & Cons — two-column comparison */
function renderProsCons(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.prosCons
  const items = data.items.slice(0, 10)
  const halfItems = Math.ceil(items.length / 2)
  const pros = items.slice(0, halfItems)
  const cons = items.slice(halfItems)

  const gap = 0.15
  const colW = (area.w - gap) / 2

  // Pros column (left)
  const prosX = area.x
  shapes.push(roundedRect(prosX, area.y, colW, area.h, p.prosBg, 0.04, { lineColor: p.pros, lineWidth: 2 }))
  shapes.push(roundedRect(prosX, area.y, colW, 0.45, p.pros, 0.04))
  shapes.push(text(prosX, area.y + 0.08, colW, 0.3, '✓ 优势 Advantages', { fontSize: 12, color: p.white, bold: true, align: 'center' }))

  pros.forEach((item, i) => {
    const iy = area.y + 0.55 + i * 0.35
    shapes.push(circle(prosX + 0.2, iy + 0.08, 0.04, p.pros))
    shapes.push(text(prosX + 0.35, iy, colW - 0.5, 0.15, item.label, { fontSize: 9, color: p.textDark, bold: true }))
    if (item.description) {
      shapes.push(text(prosX + 0.35, iy + 0.15, colW - 0.5, 0.15, item.description, { fontSize: 7, color: p.textMuted }))
    }
  })

  // Cons column (right)
  const consX = area.x + colW + gap
  shapes.push(roundedRect(consX, area.y, colW, area.h, p.consBg, 0.04, { lineColor: p.cons, lineWidth: 2 }))
  shapes.push(roundedRect(consX, area.y, colW, 0.45, p.cons, 0.04))
  shapes.push(text(consX, area.y + 0.08, colW, 0.3, '✗ 劣势 Disadvantages', { fontSize: 12, color: p.white, bold: true, align: 'center' }))

  cons.forEach((item, i) => {
    const iy = area.y + 0.55 + i * 0.35
    shapes.push(circle(consX + 0.2, iy + 0.08, 0.04, p.cons))
    shapes.push(text(consX + 0.35, iy, colW - 0.5, 0.15, item.label, { fontSize: 9, color: p.textDark, bold: true }))
    if (item.description) {
      shapes.push(text(consX + 0.35, iy + 0.15, colW - 0.5, 0.15, item.description, { fontSize: 7, color: p.textMuted }))
    }
  })

  return shapes
}

/** 15. Numbered Steps — horizontal numbered step cards */
function renderNumberedSteps(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.numberedSteps
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const stepW = (area.w - 0.15) / items.length - 0.08
  const circleR = 0.22

  items.forEach((item, i) => {
    const stepX = area.x + 0.08 + i * (stepW + 0.08)
    const stepColor = p.steps[i % p.steps.length]

    // Number circle
    shapes.push(circle(stepX + stepW / 2, area.y + circleR, circleR, stepColor))
    shapes.push(text(stepX + stepW / 2 - circleR, area.y + circleR - 0.1, circleR * 2, 0.2, `${i + 1}`, { fontSize: 12, color: p.white, bold: true, align: 'center' }))

    // Connector line
    if (i < items.length - 1) {
      shapes.push(line(stepX + stepW / 2 + circleR, area.y + circleR, stepX + stepW + 0.08 / 2, area.y + circleR, p.steps[(i + 1) % p.steps.length], { lineWidth: 2, dashType: 'dash' }))
    }

    // Label
    shapes.push(text(stepX, area.y + circleR * 2 + 0.15, stepW, 0.3, item.label, { fontSize: 9, color: stepColor, bold: true, align: 'center' }))

    // Description
    if (item.description) {
      shapes.push(text(stepX, area.y + circleR * 2 + 0.45, stepW, 0.4, item.description, { fontSize: 7, color: p.textDark, align: 'center' }))
    }
  })

  return shapes
}

/** 16. Cycle Diagram — circular arrangement with arrows */
function renderCycleDiagram(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.cycle
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const nodeR = Math.min(area.w, area.h) * 0.1
  const orbitR = Math.min(area.w, area.h) * 0.32

  items.forEach((item, i) => {
    const angle = (2 * Math.PI * i / items.length) - Math.PI / 2
    const nx = cx + Math.cos(angle) * orbitR
    const ny = cy + Math.sin(angle) * orbitR
    const segColor = p.segments[i % p.segments.length]

    // Arrow to next node
    const nextAngle = (2 * Math.PI * (i + 1) / items.length) - Math.PI / 2
    const nextX = cx + Math.cos(nextAngle) * orbitR
    const nextY = cy + Math.sin(nextAngle) * orbitR
    const midX = (nx + nextX) / 2
    const midY = (ny + nextY) / 2
    shapes.push(arrow(midX - 0.06, midY - 0.04, 0.12, 0.08, segColor))

    // Node
    shapes.push(circle(nx, ny, nodeR, segColor))
    shapes.push(text(nx - nodeR, ny - 0.08, nodeR * 2, 0.16, item.label, { fontSize: 8, color: p.white, bold: true, align: 'center', valign: 'middle' }))

    // Value
    if (item.value !== undefined) {
      shapes.push(text(nx - nodeR, ny + 0.08, nodeR * 2, 0.14, String(item.value), { fontSize: 7, color: p.white, align: 'center' }))
    }
  })

  // Center label
  shapes.push(text(cx - 0.5, cy - 0.12, 1.0, 0.24, data.title ?? '', { fontSize: 10, color: p.textDark, bold: true, align: 'center' }))

  return shapes
}

/** 17. Comparison Table — rows & columns with checkmarks */
function renderComparisonTable(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.comparisonTable
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const headerH = 0.45
  const rowH = Math.min(0.4, (area.h - headerH) / items.length)
  const labelW = area.w * 0.25
  const colW = (area.w - labelW) / 3

  // Header
  shapes.push(rect(area.x, area.y, area.w, headerH, p.header))
  shapes.push(text(area.x + 0.1, area.y + 0.1, labelW - 0.2, 0.25, '特性', { fontSize: 10, color: p.white, bold: true }))

  const planNames = ['基础版', '专业版', '企业版']
  planNames.forEach((name, ci) => {
    shapes.push(text(area.x + labelW + ci * colW, area.y + 0.1, colW, 0.25, name, { fontSize: 9, color: p.white, bold: true, align: 'center' }))
  })

  // Rows
  items.forEach((item, i) => {
    const rowY = area.y + headerH + i * rowH
    const bg = i % 2 === 0 ? p.white : 'F8F9FA'

    shapes.push(rect(area.x, rowY, area.w, rowH, bg, { lineColor: p.border, lineWidth: 0.5 }))

    // Feature name
    shapes.push(text(area.x + 0.1, rowY + 0.05, labelW - 0.2, rowH - 0.1, item.label, { fontSize: 8, color: p.textDark }))

    // Values for each plan (parsed from description)
    if (item.description) {
      const vals = item.description.split(/[;；|]/).filter(v => v.trim())
      vals.slice(0, 3).forEach((val, vi) => {
        const isCheck = val.trim() === '✓' || val.trim() === 'yes' || val.trim() === '是'
        shapes.push(text(area.x + labelW + vi * colW, rowY + 0.05, colW, rowH - 0.1, val.trim(), {
          fontSize: 8, color: isCheck ? p.header : p.textDark, bold: isCheck, align: 'center',
        }))
      })
    }
  })

  return shapes
}

/** 18. Concentric Circles — nested rings */
function renderConcentricCircles(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.concentric
  const items = data.items.slice(0, 5)
  if (items.length === 0) return shapes

  const cx = area.x + area.w * 0.4
  const cy = area.y + area.h / 2
  const maxR = Math.min(area.w * 0.35, area.h * 0.45)

  // Draw from outer to inner
  for (let i = items.length - 1; i >= 0; i--) {
    const r = maxR * (i + 1) / items.length
    const ringColor = p.rings[i % p.rings.length]
    shapes.push(circle(cx, cy, r, ringColor, { opacity: 0.8 - i * 0.1 }))
  }

  // Labels on rings
  items.forEach((item, i) => {
    const r = maxR * (i + 1) / items.length
    const labelY = cy - r * 0.3
    shapes.push(text(cx - 0.5, labelY, 1.0, 0.2, item.label, { fontSize: 9, color: p.textDark, bold: true, align: 'center' }))
  })

  // Right side description
  const descX = area.x + area.w * 0.7
  items.forEach((item, i) => {
    const dy = area.y + 0.3 + i * 0.6
    const color = p.rings[i % p.rings.length]
    shapes.push(circle(descX + 0.1, dy + 0.06, 0.06, color))
    shapes.push(text(descX + 0.25, dy, area.w * 0.25, 0.15, item.label, { fontSize: 9, color: p.textDark, bold: true }))
    if (item.description) {
      shapes.push(text(descX + 0.25, dy + 0.17, area.w * 0.25, 0.2, item.description, { fontSize: 7, color: p.textMuted }))
    }
  })

  return shapes
}

/** 19. Fishbone Diagram — spine with angled branches */
function renderFishbone(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.fishbone
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const spineStartX = area.x + 0.3
  const spineEndX = area.x + area.w - 0.3
  const spineY = area.y + area.h / 2

  // Main spine
  shapes.push(line(spineStartX, spineY, spineEndX, spineY, p.spine, { lineWidth: 3 }))

  // Effect label (right end)
  shapes.push(roundedRect(spineEndX - 0.1, spineY - 0.35, 0.8, 0.7, p.spine, 0.08))
  shapes.push(text(spineEndX, spineY - 0.12, 0.7, 0.24, data.title ?? '结果', { fontSize: 10, color: p.white, bold: true, align: 'center' }))

  // Branches (alternating top/bottom)
  const branchLen = area.h * 0.35
  const spacing = (spineEndX - spineStartX - 1.0) / Math.max(items.length, 1)

  items.forEach((item, i) => {
    const bx = spineStartX + 0.5 + i * spacing
    const isTop = i % 2 === 0
    const branchColor = p.branches[i % p.branches.length]
    const endY = isTop ? spineY - branchLen : spineY + branchLen

    // Branch line
    shapes.push(line(bx, spineY, bx + 0.3, endY, branchColor, { lineWidth: 2 }))

    // Branch label box
    const boxW = 0.8
    const boxH = 0.35
    const boxY = isTop ? endY - boxH : endY
    shapes.push(roundedRect(bx + 0.3 - boxW / 2, boxY, boxW, boxH, branchColor, 0.06))
    shapes.push(text(bx + 0.3 - boxW / 2 + 0.05, boxY + 0.05, boxW - 0.1, 0.25, item.label, { fontSize: 8, color: p.white, bold: true, align: 'center' }))

    // Sub-causes
    if (item.description) {
      const causes = item.description.split(/[;；,，]/).filter(c => c.trim())
      causes.slice(0, 3).forEach((cause, ci) => {
        const cy2 = isTop ? endY + 0.08 + ci * 0.2 : endY + boxH + 0.05 + ci * 0.2
        shapes.push(text(bx + 0.5, cy2, 1.0, 0.18, `• ${cause.trim()}`, { fontSize: 7, color: p.textDark }))
      })
    }
  })

  return shapes
}

/** 20. Porter's Five Forces — center + 4 surrounding forces */
function renderPorterFiveForces(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.porter
  const items = data.items.slice(0, 5)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h / 2
  const centerR = Math.min(area.w, area.h) * 0.1
  const forceDist = Math.min(area.w, area.h) * 0.35
  const boxW = area.w * 0.22
  const boxH = 0.65

  // Center: Competitive Rivalry
  shapes.push(circle(cx, cy, centerR, p.center))
  shapes.push(text(cx - centerR, cy - 0.15, centerR * 2, 0.3, items[0]?.label ?? '竞争格局', { fontSize: 9, color: p.white, bold: true, align: 'center', valign: 'middle' }))

  // 4 surrounding forces (top, right, bottom, left)
  const forcePositions = [
    { x: cx, y: cy - forceDist },     // top
    { x: cx + forceDist, y: cy },     // right
    { x: cx, y: cy + forceDist },     // bottom
    { x: cx - forceDist, y: cy },     // left
  ]

  items.slice(1, 5).forEach((item, i) => {
    const fp = forcePositions[i]
    const forceColor = p.forces[i % p.forces.length]

    // Connector line
    shapes.push(line(cx, cy, fp.x, fp.y, 'BDC3C7', { lineWidth: 2, dashType: 'dash' }))

    // Force box
    shapes.push(roundedRect(fp.x - boxW / 2, fp.y - boxH / 2, boxW, boxH, forceColor, 0.06))
    shapes.push(text(fp.x - boxW / 2 + 0.05, fp.y - boxH / 2 + 0.1, boxW - 0.1, 0.25, item.label, { fontSize: 9, color: p.white, bold: true, align: 'center' }))
    if (item.description) {
      shapes.push(text(fp.x - boxW / 2 + 0.05, fp.y - 0.05, boxW - 0.1, 0.3, item.description, { fontSize: 7, color: p.white, align: 'center' }))
    }
  })

  return shapes
}

/** 21. Icon Grid — feature cards in a grid */
function renderIconGrid(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.iconGrid
  const items = data.items.slice(0, 9)
  if (items.length === 0) return shapes

  const cols = items.length <= 4 ? 2 : 3
  const rows = Math.ceil(items.length / cols)
  const gap = 0.12
  const cardW = (area.w - gap * (cols + 1)) / cols
  const cardH = (area.h - gap * (rows + 1)) / rows

  items.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const cardX = area.x + gap + col * (cardW + gap)
    const cardY = area.y + gap + row * (cardH + gap)
    const accent = p.accents[i % p.accents.length]

    // Card
    shapes.push(roundedRect(cardX, cardY, cardW, cardH, p.cardBg, 0.06, { lineColor: 'E8EAED', lineWidth: 0.5 }))

    // Accent circle (icon placeholder)
    shapes.push(circle(cardX + cardW / 2, cardY + cardH * 0.3, cardH * 0.12, accent, { opacity: 0.15 }))
    shapes.push(circle(cardX + cardW / 2, cardY + cardH * 0.3, cardH * 0.08, accent))

    // Label
    shapes.push(text(cardX + 0.05, cardY + cardH * 0.5, cardW - 0.1, 0.2, item.label, { fontSize: 9, color: p.textDark, bold: true, align: 'center' }))

    // Description
    if (item.description) {
      shapes.push(text(cardX + 0.05, cardY + cardH * 0.7, cardW - 0.1, 0.25, item.description, { fontSize: 7, color: p.textMuted, align: 'center' }))
    }
  })

  return shapes
}

/** 22. Vertical Roadmap — vertical timeline with status */
function renderRoadmapVertical(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.roadmap
  const items = data.items.slice(0, 8)
  if (items.length === 0) return shapes

  const lineX = area.x + 0.4
  const startY = area.y + 0.2
  const endY = area.y + area.h - 0.2
  const spacing = (endY - startY) / Math.max(items.length - 1, 1)

  // Vertical line
  shapes.push(line(lineX, startY, lineX, endY, 'E0E0E0', { lineWidth: 3 }))

  items.forEach((item, i) => {
    const nodeY = startY + i * spacing
    const nodeColor = item.status === 'completed' ? p.completed
      : item.status === 'in-progress' ? p.inProgress
      : p.planned

    // Node
    shapes.push(circle(lineX, nodeY, 0.12, nodeColor, { lineColor: p.white, lineWidth: 2 }))

    // Status label (left)
    shapes.push(text(area.x, nodeY - 0.1, 0.35, 0.2, item.label, { fontSize: 8, color: nodeColor, bold: true, align: 'right' }))

    // Detail card (right)
    const cardX = lineX + 0.25
    const cardW = area.w - cardX - 0.1
    shapes.push(roundedRect(cardX, nodeY - 0.15, cardW, 0.3, p.white, 0.04, { lineColor: nodeColor, lineWidth: 1 }))
    if (item.value !== undefined) {
      shapes.push(text(cardX + 0.05, nodeY - 0.1, cardW - 0.1, 0.2, String(item.value), { fontSize: 9, color: nodeColor, bold: true }))
    }
    if (item.description) {
      shapes.push(text(cardX + 0.05, nodeY + 0.05, cardW - 0.1, 0.15, item.description, { fontSize: 7, color: '5D6D7E' }))
    }
  })

  return shapes
}

/** 23. Sector Diagram — semi-circular radial layout */
function renderSectorDiagram(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.sector
  const items = data.items.slice(0, 8)
  if (items.length === 0) return shapes

  const cx = area.x + area.w / 2
  const cy = area.y + area.h * 0.6
  const maxR = Math.min(area.w * 0.4, area.h * 0.4)
  const innerR = maxR * 0.35

  // Center circle
  shapes.push(circle(cx, cy, innerR, '2C3E50'))
  shapes.push(text(cx - innerR, cy - 0.1, innerR * 2, 0.2, data.title ?? '', { fontSize: 10, color: p.white, bold: true, align: 'center', valign: 'middle' }))

  // Sectors
  items.forEach((item, i) => {
    const angle = Math.PI + (Math.PI * i / items.length)
    const nextAngle = Math.PI + (Math.PI * (i + 1) / items.length)
    const midAngle = (angle + nextAngle) / 2
    const segColor = p.segments[i % p.segments.length]

    // Sector node (simplified as circle at midpoint)
    const nodeR = maxR * 0.12
    const nx = cx + Math.cos(midAngle) * ((maxR + innerR) / 2)
    const ny = cy + Math.sin(midAngle) * ((maxR + innerR) / 2)

    // Connector line
    shapes.push(line(cx, cy, nx, ny, segColor, { lineWidth: 2 }))

    // Node
    shapes.push(circle(nx, ny, nodeR, segColor))
    shapes.push(text(nx - nodeR, ny - 0.08, nodeR * 2, 0.16, item.label, { fontSize: 7, color: p.white, bold: true, align: 'center', valign: 'middle' }))
  })

  return shapes
}

/** 24. Snake Flow — S-shaped multi-step process */
function renderSnakeFlow(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.snakeFlow
  const items = data.items.slice(0, 10)
  if (items.length === 0) return shapes

  const cols = Math.min(items.length, 5)
  const rows = Math.ceil(items.length / cols)
  const stepW = (area.w - 0.3) / cols - 0.08
  const stepH = (area.h - 0.3) / rows - 0.1

  items.forEach((item, i) => {
    const row = Math.floor(i / cols)
    const colInRow = i % cols
    // Snake pattern: reverse direction on even rows
    const col = row % 2 === 0 ? colInRow : cols - 1 - colInRow
    const stepColor = p.steps[i % p.steps.length]

    const sx = area.x + 0.15 + col * (stepW + 0.08)
    const sy = area.y + 0.15 + row * (stepH + 0.1)

    // Step card
    shapes.push(roundedRect(sx, sy, stepW, stepH, stepColor, 0.08))

    // Step number
    shapes.push(text(sx, sy + 0.03, stepW, 0.2, `${i + 1}`, { fontSize: 12, color: p.white, bold: true, align: 'center' }))

    // Label
    shapes.push(text(sx + 0.05, sy + stepH * 0.4, stepW - 0.1, 0.25, item.label, { fontSize: 8, color: p.white, align: 'center' }))
  })

  return shapes
}

/** 25. Vertical List — numbered items with accent bars */
function renderVerticalList(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.verticalList
  const items = data.items.slice(0, 6)
  if (items.length === 0) return shapes

  const gap = 0.1
  const itemH = (area.h - gap * (items.length + 1)) / items.length

  items.forEach((item, i) => {
    const iy = area.y + gap + i * (itemH + gap)
    const accent = p.accents[i % p.accents.length]

    // Card
    shapes.push(roundedRect(area.x, iy, area.w, itemH, p.cardBg, 0.04, { lineColor: 'E8EAED', lineWidth: 0.5 }))

    // Left accent bar
    shapes.push(rect(area.x, iy, 0.06, itemH, accent, { rectRadius: 0.03 }))

    // Number circle
    shapes.push(circle(area.x + 0.25, iy + itemH / 2, itemH * 0.25, accent))
    shapes.push(text(area.x + 0.25 - itemH * 0.25, iy + itemH / 2 - 0.08, itemH * 0.5, 0.16, `${i + 1}`, { fontSize: 10, color: p.white, bold: true, align: 'center' }))

    // Label
    shapes.push(text(area.x + 0.5, iy + itemH * 0.15, area.w - 0.6, itemH * 0.35, item.label, { fontSize: 10, color: p.textDark, bold: true }))

    // Description
    if (item.description) {
      shapes.push(text(area.x + 0.5, iy + itemH * 0.5, area.w - 0.6, itemH * 0.4, item.description, { fontSize: 8, color: p.textMuted }))
    }
  })

  return shapes
}

/** 26. Isometric Stairs — 3D-like stacked steps */
function renderIsometricStairs(data: InfoGraphicData, area: RenderArea): PptxShape[] {
  const shapes: PptxShape[] = []
  const p = PALETTES.isometricStairs
  const items = data.items.slice(0, 7)
  if (items.length === 0) return shapes

  const stepH = area.h * 0.1
  const stepW = area.w * 0.12

  items.forEach((item, i) => {
    const stepColor = p.steps[i % p.steps.length]
    // Staircase: each step is offset to the right and up
    const sx = area.x + i * stepW
    const sy = area.y + area.h - (i + 1) * stepH

    // Step block
    shapes.push(roundedRect(sx, sy, stepW * (items.length - i), stepH - 0.03, stepColor, 0.04))

    // Step label
    shapes.push(text(sx + 0.05, sy + 0.02, stepW * 0.8, stepH - 0.07, item.label, { fontSize: 7, color: p.white, bold: true }))
  })

  return shapes
}

/* ================================================================
 * Template registry
 * ================================================================ */

export const INFOGRAPHIC_TEMPLATES: InfoGraphicTemplate[] = [
  {
    id: 'ig-kpi-cards',
    name: 'KPI Cards',
    nameZh: 'KPI指标卡',
    category: 'kpi',
    description: '2×2 card layout showing key numeric metrics with trend indicators',
    maxItems: 4,
    colors: PALETTES.kpi.indicators,
    render: renderKpiCards,
  },
  {
    id: 'ig-timeline',
    name: 'Timeline',
    nameZh: '时间轴',
    category: 'timeline',
    description: 'Horizontal timeline with milestone nodes showing progression over time',
    maxItems: 8,
    colors: [PALETTES.timeline.completed, PALETTES.timeline.inProgress, PALETTES.timeline.planned],
    render: renderTimeline,
  },
  {
    id: 'ig-process-flow',
    name: 'Process Flow',
    nameZh: '流程图',
    category: 'process',
    description: 'Sequential steps connected by arrows showing a business or operational flow',
    maxItems: 6,
    colors: [PALETTES.processFlow.step, PALETTES.processFlow.decision, PALETTES.processFlow.end],
    render: renderProcessFlow,
  },
  {
    id: 'ig-pyramid',
    name: 'Pyramid Chart',
    nameZh: '金字塔图',
    category: 'hierarchy',
    description: 'Stacked trapezoid layers showing hierarchical structure from base to apex',
    maxItems: 5,
    colors: PALETTES.pyramid.layers,
    render: renderPyramid,
  },
  {
    id: 'ig-swot',
    name: 'SWOT Analysis',
    nameZh: 'SWOT分析',
    category: 'matrix',
    description: 'Four-quadrant framework for strengths, weaknesses, opportunities and threats',
    maxItems: 4,
    colors: [PALETTES.swot.strengths, PALETTES.swot.weaknesses, PALETTES.swot.opportunities, PALETTES.swot.threats],
    render: renderSwot,
  },
  {
    id: 'ig-matrix-2x2',
    name: '2x2 Matrix',
    nameZh: '2×2矩阵',
    category: 'matrix',
    description: 'Boston Matrix style quadrant analysis with bubbles for positioning',
    maxItems: 8,
    colors: [PALETTES.matrix.star, PALETTES.matrix.question, PALETTES.matrix.dog, PALETTES.matrix.cashCow],
    render: renderMatrix2x2,
  },
  {
    id: 'ig-comparison-columns',
    name: 'Comparison Columns',
    nameZh: '对比列',
    category: 'comparison',
    description: 'Multi-column pricing or tier comparison with feature lists and highlight',
    maxItems: 4,
    colors: [PALETTES.comparisonColumns.primary, PALETTES.comparisonColumns.highlight],
    render: renderComparisonColumns,
  },
  {
    id: 'ig-gantt',
    name: 'Gantt Chart',
    nameZh: '甘特图',
    category: 'process',
    description: 'Project scheduling with task bars on a time grid showing phases and milestones',
    maxItems: 12,
    colors: [PALETTES.gantt.phase1, PALETTES.gantt.phase2, PALETTES.gantt.phase3, PALETTES.gantt.phase4],
    render: renderGantt,
  },
  {
    id: 'ig-venn',
    name: 'Venn Diagram',
    nameZh: '韦恩图',
    category: 'other',
    description: 'Overlapping circles showing set relationships and intersections',
    maxItems: 3,
    colors: [PALETTES.venn.circle1, PALETTES.venn.circle2, PALETTES.venn.circle3],
    render: renderVenn,
  },
  {
    id: 'ig-hub-spoke',
    name: 'Hub & Spoke',
    nameZh: '中心辐射图',
    category: 'other',
    description: 'Central hub connected to surrounding satellite capability nodes',
    maxItems: 8,
    colors: [PALETTES.hubSpoke.hub, ...PALETTES.hubSpoke.spokes],
    render: renderHubSpoke,
  },
  {
    id: 'ig-chevron-process',
    name: 'Chevron Process',
    nameZh: '箭形流程',
    category: 'process',
    description: 'Arrow-chain linear phase progression with chevron shapes',
    maxItems: 6,
    colors: PALETTES.chevron.steps,
    render: renderChevronProcess,
  },
  {
    id: 'ig-org-chart',
    name: 'Org Chart',
    nameZh: '组织架构图',
    category: 'hierarchy',
    description: 'Hierarchical tree showing organizational structure and reporting relationships',
    maxItems: 7,
    colors: [PALETTES.orgChart.level1, PALETTES.orgChart.level2, PALETTES.orgChart.level3],
    render: renderOrgChart,
  },
  {
    id: 'ig-mind-map',
    name: 'Mind Map',
    nameZh: '思维导图',
    category: 'other',
    description: 'Center-radiating topic decomposition with branch nodes',
    maxItems: 6,
    colors: [PALETTES.mindMap.center, ...PALETTES.mindMap.branches],
    render: renderMindMap,
  },
  {
    id: 'ig-pros-cons',
    name: 'Pros & Cons',
    nameZh: '优劣势对比',
    category: 'comparison',
    description: 'Bilateral advantage vs disadvantage comparison with colored columns',
    maxItems: 10,
    colors: [PALETTES.prosCons.pros, PALETTES.prosCons.cons],
    render: renderProsCons,
  },
  {
    id: 'ig-numbered-steps',
    name: 'Numbered Steps',
    nameZh: '编号步骤',
    category: 'process',
    description: 'Horizontal sequential step-by-step process with numbered circles',
    maxItems: 6,
    colors: PALETTES.numberedSteps.steps,
    render: renderNumberedSteps,
  },
  {
    id: 'ig-cycle-diagram',
    name: 'Cycle Diagram',
    nameZh: '循环图',
    category: 'other',
    description: 'Circular repeating process showing closed-loop flow with arrows',
    maxItems: 6,
    colors: PALETTES.cycle.segments,
    render: renderCycleDiagram,
  },
  {
    id: 'ig-comparison-table',
    name: 'Comparison Table',
    nameZh: '对比表格',
    category: 'comparison',
    description: 'Multi-dimensional feature comparison matrix with checkmarks',
    maxItems: 6,
    colors: [PALETTES.comparisonTable.header],
    render: renderComparisonTable,
  },
  {
    id: 'ig-concentric-circles',
    name: 'Concentric Circles',
    nameZh: '同心圆',
    category: 'hierarchy',
    description: 'Layered priority rings from core to periphery showing nested levels',
    maxItems: 5,
    colors: PALETTES.concentric.rings,
    render: renderConcentricCircles,
  },
  {
    id: 'ig-fishbone',
    name: 'Fishbone Diagram',
    nameZh: '鱼骨图',
    category: 'other',
    description: 'Cause-and-effect root cause analysis with spine and angled branches',
    maxItems: 6,
    colors: PALETTES.fishbone.branches,
    render: renderFishbone,
  },
  {
    id: 'ig-porter-five-forces',
    name: "Porter's Five Forces",
    nameZh: '波特五力模型',
    category: 'matrix',
    description: 'Industry competitive structure strategic framework with center + 4 forces',
    maxItems: 5,
    colors: [PALETTES.porter.center, ...PALETTES.porter.forces],
    render: renderPorterFiveForces,
  },
  {
    id: 'ig-icon-grid',
    name: 'Icon Grid',
    nameZh: '图标网格',
    category: 'other',
    description: 'Feature cards in grid layout with colored icon placeholders',
    maxItems: 9,
    colors: PALETTES.iconGrid.accents,
    render: renderIconGrid,
  },
  {
    id: 'ig-roadmap-vertical',
    name: 'Vertical Roadmap',
    nameZh: '垂直路线图',
    category: 'timeline',
    description: 'Vertical timeline with status tracking for milestones',
    maxItems: 8,
    colors: [PALETTES.roadmap.completed, PALETTES.roadmap.inProgress, PALETTES.roadmap.planned],
    render: renderRoadmapVertical,
  },
  {
    id: 'ig-sector-diagram',
    name: 'Sector Diagram',
    nameZh: '扇形图',
    category: 'other',
    description: 'Semi-circular radial layout around central topic with sector nodes',
    maxItems: 8,
    colors: PALETTES.sector.segments,
    render: renderSectorDiagram,
  },
  {
    id: 'ig-snake-flow',
    name: 'Snake Flow',
    nameZh: '蛇形流程',
    category: 'process',
    description: 'S-shaped winding multi-step process layout',
    maxItems: 10,
    colors: PALETTES.snakeFlow.steps,
    render: renderSnakeFlow,
  },
  {
    id: 'ig-vertical-list',
    name: 'Vertical List',
    nameZh: '垂直列表',
    category: 'other',
    description: 'Numbered vertical list with accent bars and description cards',
    maxItems: 6,
    colors: PALETTES.verticalList.accents,
    render: renderVerticalList,
  },
  {
    id: 'ig-isometric-stairs',
    name: 'Isometric Stairs',
    nameZh: '等距阶梯',
    category: 'hierarchy',
    description: '3D staircase progression showing growth or maturity stages',
    maxItems: 7,
    colors: PALETTES.isometricStairs.steps,
    render: renderIsometricStairs,
  },
]

/* ================================================================
 * Lookup helpers
 * ================================================================ */

/** Get an infographic template by ID */
export function getInfoGraphicTemplate(id: string): InfoGraphicTemplate | undefined {
  return INFOGRAPHIC_TEMPLATES.find(t => t.id === id)
}

/** Get all infographic templates */
export function getInfoGraphicTemplates(): InfoGraphicTemplate[] {
  return [...INFOGRAPHIC_TEMPLATES]
}

/** Get infographic templates by category */
export function getInfoGraphicTemplatesByCategory(category: InfoGraphicTemplate['category']): InfoGraphicTemplate[] {
  return INFOGRAPHIC_TEMPLATES.filter(t => t.category === category)
}

/**
 * C-class unsupported chart types.
 * These require advanced rendering (image embedding) and cannot be
 * reasonably implemented with pptxgenjs shapes/text alone.
 */
export const UNSUPPORTED_CHART_TYPES: ReadonlyArray<{ id: string; name: string; nameZh: string; reason: string }> = [
  { id: 'box_plot_chart', name: 'Box Plot', nameZh: '箱线图', reason: 'Requires statistical whisker rendering not supported by pptxgenjs' },
  { id: 'bullet_chart', name: 'Bullet Chart', nameZh: '子弹图', reason: 'Custom gauge-like chart type not supported by pptxgenjs' },
  { id: 'butterfly_chart', name: 'Butterfly Chart', nameZh: '蝴蝶图', reason: 'Bidirectional mirrored bar layout not supported by pptxgenjs' },
  { id: 'dumbbell_chart', name: 'Dumbbell Chart', nameZh: '哑铃图', reason: 'Dot+line combination chart not supported by pptxgenjs' },
  { id: 'gauge_chart', name: 'Gauge Chart', nameZh: '仪表盘', reason: 'Circular arc gauge rendering not supported by pptxgenjs' },
  { id: 'heatmap_chart', name: 'Heatmap', nameZh: '热力图', reason: 'Color matrix rendering requires pixel-level control' },
  { id: 'sankey_chart', name: 'Sankey Diagram', nameZh: '桑基图', reason: 'Flow path rendering requires advanced path calculation' },
  { id: 'treemap_chart', name: 'Treemap', nameZh: '矩形树图', reason: 'Hierarchical rectangle tiling algorithm not supported' },
  { id: 'word_cloud', name: 'Word Cloud', nameZh: '词云', reason: 'Random text placement and sizing not supported' },
]
