/**
 * Shared utilities for PPTX export and layout rendering.
 *
 * Contains color conversion, chart color generation, and chart rendering
 * functions used by both pptx-export.ts and layout definition files.
 * Extracted here to avoid circular dependencies between modules.
 */

import type { ChartConfig } from '../../shared/types.js'
import type { ChartTheme } from './chart-themes.js'
import { getChartTheme } from './chart-themes.js'

// Re-export infographic renderer utilities
export {
  renderInfoGraphic,
  renderInfoGraphicByCategory,
  isUnsupportedChartType,
  getUnsupportedChartTypes,
} from './infographic-renderer.js'
export type { InfoGraphicTemplate, InfoGraphicData, InfoGraphicItem, PptxShape, RenderArea } from './infographic-templates.js'
export { getInfoGraphicTemplate, getInfoGraphicTemplates, getInfoGraphicTemplatesByCategory, INFOGRAPHIC_TEMPLATES, UNSUPPORTED_CHART_TYPES } from './infographic-templates.js'

/* ================================================================
 * Color conversion helpers
 * ================================================================ */

/** Convert numeric HSL values to 6-char hex string (no `#` prefix). */
export function hslValuesToHex(h: number, s: number, l: number): string {
  const sn = s / 100
  const ln = l / 100
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return f(0) + f(8) + f(4)
}

/** Convert a 6-char hex color (no `#` prefix) to HSL values. */
export function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const r = parseInt(hex.slice(0, 2), 16) / 255
  const g = parseInt(hex.slice(2, 4), 16) / 255
  const b = parseInt(hex.slice(4, 6), 16) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) }
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6
  else if (max === g) h = ((b - r) / d + 2) / 6
  else h = ((r - g) / d + 4) / 6
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) }
}

/* ================================================================
 * PptxColors — theme → pptxgenjs color config
 * ================================================================ */

export interface PptxColors {
  primary: string
  bg: string
  text: string
  accent: string
  headingFont: string
  bodyFont: string
  chartColors: string[]
}

/* ================================================================
 * Chart color generation — derive palette from primary theme color
 * ================================================================ */

/**
 * Generate a palette of `count` colors evenly spaced around the HSL hue wheel,
 * starting from the primary color's hue. Returns HEX strings WITHOUT `#` prefix
 * (pptxgenjs requirement).
 */
export function generateChartColors(primaryHex: string, count: number): string[] {
  if (count <= 0) return []
  const { h, s, l } = hexToHsl(primaryHex)
  const colors: string[] = []
  const hueStep = 360 / count
  for (let i = 0; i < count; i++) {
    const hue = (h + i * hueStep) % 360
    // Keep saturation moderate (60-80) and lightness around 55 for readability
    const sat = Math.min(s + 10, 85)
    const lit = Math.max(Math.min(l, 55), 40)
    colors.push(hslValuesToHex(hue, sat, lit))
  }
  return colors
}

/* ================================================================
 * Chart rendering — flexible chart renderer for layout system
 * ================================================================ */

export interface ChartRenderOptions {
  titleFontSize?: number
  catAxisLabelFontSize?: number
  valAxisLabelFontSize?: number
  legendPos?: 'b' | 'r' | 'l' | 't'
  legendFontSize?: number
  /** Optional chart theme to override default colors and styling */
  chartTheme?: ChartTheme
  /** Optional ppt-master template ID to auto-select a matching chart theme */
  pptMasterTemplateId?: string
}

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Render a chart into a pptxgenjs slide at the specified area.
 * This is the flexible version used by layout renderers.
 */
export function renderChartInArea(
  pptxSlide: any,
  chart: ChartConfig,
  colors: PptxColors,
  area: { x: number; y: number; w: number; h: number },
  opts: ChartRenderOptions = {},
): void {
  const chartData = [{
    name: chart.title || 'Data',
    labels: chart.data.map(d => d.name),
    values: chart.data.map(d => d.value),
  }]

  // Chart type mapping (funnel simulated with horizontal BAR)
  const chartTypeMap: Record<string, string> = {
    'bar': 'bar',
    'line': 'line',
    'pie': 'pie',
    'radar': 'radar',
    'funnel': 'bar',
    'doughnut': 'doughnut',
    'area': 'area',
    'scatter': 'scatter',
    'bubble': 'bubble',
  }

  const chartType = chartTypeMap[chart.type] || 'bar'

  // Determine chart colors: use explicit theme, or auto-select by template+type, or derive from primary
  const theme = opts.chartTheme
    ?? (opts.pptMasterTemplateId ? getChartTheme(chart.type, opts.pptMasterTemplateId) : undefined)
  const chartColors = theme
    ? theme.colorSequence.slice(0, Math.max(chart.data.length, 1))
    : generateChartColors(colors.primary, chart.data.length)

  // Map theme legend position to pptxgenjs shorthand
  const themeLegendPos = theme?.legendPosition
  const themeLegendMap: Record<string, 'b' | 'r' | 't' | 'l'> = {
    bottom: 'b',
    right: 'r',
    top: 't',
    none: 'b', // 'none' handled via showLegend
  }

  const chartOptions: Record<string, unknown> = {
    x: area.x,
    y: area.y,
    w: area.w,
    h: area.h,
    showTitle: !!chart.title,
    title: chart.title || '',
    titleColor: theme ? theme.font.color : colors.primary,
    titleFontSize: opts.titleFontSize ?? theme?.font.titleSize ?? 14,
    titleFontFace: theme ? theme.font.family : colors.bodyFont,
    chartColors,
    showValue: chart.type === 'pie',
    showPercent: chart.type === 'pie',
    catAxisLabelColor: theme ? theme.font.color : '666666',
    catAxisLabelFontSize: opts.catAxisLabelFontSize ?? theme?.font.labelSize ?? 10,
    valAxisLabelColor: theme ? theme.font.color : '666666',
    valAxisLabelFontSize: opts.valAxisLabelFontSize ?? theme?.font.labelSize ?? 10,
    showLegend: theme ? theme.legendPosition !== 'none' : true,
    legendPos: opts.legendPos ?? (themeLegendPos ? themeLegendMap[themeLegendPos] : 'b'),
    legendFontSize: opts.legendFontSize ?? theme?.font.legendSize ?? 9,
    legendColor: theme ? theme.font.color : '666666',
  }

  // Apply plot area background from theme
  if (theme?.plotBackground) {
    chartOptions.plotAreaFill = { color: theme.plotBackground }
  }

  // Apply grid line settings from theme
  if (theme) {
    if (theme.gridLine.style === 'none') {
      chartOptions.showGridLines = false
    } else {
      chartOptions.showGridLines = true
    }
  }

  // Funnel chart: horizontal BAR with data sorted descending by value
  if (chart.type === 'funnel') {
    chartOptions.barDir = 'bar'
    const sortedData = [...chart.data].sort((a, b) => b.value - a.value)
    chartData[0].labels = sortedData.map(d => d.name)
    chartData[0].values = sortedData.map(d => d.value)
  }

  // Axis labels
  if (chart.xLabel) chartOptions.catAxisTitle = chart.xLabel
  if (chart.yLabel) chartOptions.valAxisTitle = chart.yLabel

  pptxSlide.addChart(chartType, chartData, chartOptions)
}

/* ================================================================
 * Infographic chart type detection
 * ================================================================ */

/** Chart types that map to infographic templates instead of native charts */
const INFOGRAPHIC_CHART_TYPES = new Set([
  'kpi_cards', 'timeline', 'process_flow', 'pyramid_chart', 'swot_analysis',
  'matrix_2x2', 'comparison_columns', 'gantt_chart', 'venn_diagram',
  'hub_spoke', 'chevron_process', 'org_chart', 'mind_map', 'pros_cons_chart',
  'cycle_diagram', 'numbered_steps', 'comparison_table', 'concentric_circles',
  'fishbone_diagram', 'porter_five_forces', 'icon_grid', 'roadmap_vertical',
  'sector_diagram', 'snake_flow', 'vertical_list', 'isometric_stairs',
])

/** Mapping from ppt-master chart key to infographic template ID */
const CHART_KEY_TO_INFOGRAPHIC: Record<string, string> = {
  'kpi_cards': 'ig-kpi-cards',
  'timeline': 'ig-timeline',
  'process_flow': 'ig-process-flow',
  'pyramid_chart': 'ig-pyramid',
  'swot_analysis': 'ig-swot',
  'matrix_2x2': 'ig-matrix-2x2',
  'comparison_columns': 'ig-comparison-columns',
  'gantt_chart': 'ig-gantt',
  'venn_diagram': 'ig-venn',
  'hub_spoke': 'ig-hub-spoke',
  'chevron_process': 'ig-chevron-process',
  'org_chart': 'ig-org-chart',
  'mind_map': 'ig-mind-map',
  'pros_cons_chart': 'ig-pros-cons',
  'cycle_diagram': 'ig-cycle-diagram',
  'numbered_steps': 'ig-numbered-steps',
  'comparison_table': 'ig-comparison-table',
  'concentric_circles': 'ig-concentric-circles',
  'fishbone_diagram': 'ig-fishbone',
  'porter_five_forces': 'ig-porter-five-forces',
  'icon_grid': 'ig-icon-grid',
  'roadmap_vertical': 'ig-roadmap-vertical',
  'sector_diagram': 'ig-sector-diagram',
  'snake_flow': 'ig-snake-flow',
  'vertical_list': 'ig-vertical-list',
  'isometric_stairs': 'ig-isometric-stairs',
}

/** Check if a chart type should be rendered as an infographic */
export function isInfoGraphicChartType(chartType: string): boolean {
  return INFOGRAPHIC_CHART_TYPES.has(chartType)
}

/** Get the infographic template ID for a ppt-master chart key */
export function getInfoGraphicIdForChart(chartKey: string): string | undefined {
  return CHART_KEY_TO_INFOGRAPHIC[chartKey]
}

/* eslint-enable @typescript-eslint/no-explicit-any */
