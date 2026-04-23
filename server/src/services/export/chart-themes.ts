/**
 * Chart themes — extracted from ppt-master SVG chart templates.
 *
 * Each theme maps a specific ppt-master chart template to pptxgenjs chart styling.
 * Colors are extracted directly from the SVG gradients and fills.
 */

export interface ChartTheme {
  id: string
  name: string
  nameZh: string
  /** 适用的图表类型 */
  chartTypes: string[]
  /** 数据系列配色序列（HEX，无 # 前缀） */
  colorSequence: string[]
  /** 字体 */
  font: {
    family: string
    titleSize: number
    labelSize: number
    legendSize: number
    color: string
  }
  /** 网格线 */
  gridLine: {
    color: string
    width: number
    style: 'solid' | 'dashed' | 'none'
  }
  /** 图表区域背景 */
  plotBackground: string
  /** 边框 */
  border: {
    color: string
    width: number
  } | null
  /** 图例位置 */
  legendPosition: 'bottom' | 'right' | 'top' | 'none'
}

/* ================================================================
 * Base ppt-master palette (extracted from SVG gradients)
 * ================================================================ */

const BASE_COLORS = {
  blue: '2196F3',
  blueDark: '1976D2',
  blueLight: '42A5F5',
  green: '4CAF50',
  greenDark: '388E3C',
  greenLight: '66BB6A',
  orange: 'FF9800',
  orangeDark: 'F57C00',
  orangeLight: 'FFB74D',
  purple: '9C27B0',
  purpleDark: '7B1FA2',
  gray: '607D8B',
  grayDark: '455A64',
  grayLight: '95A5A6',
  red: 'EF5350',
  redDark: 'D32F2F',
  pink: 'E91E63',
  cyan: '00BCD4',
  lime: '8BC34A',
  // Extended palette extracted from remaining SVG templates
  deepBlue: '1565C0',
  darkNavy: '003A5C',
  teal: '4A90A4',
  tealDark: '3B7A8F',
  gold: 'F5A623',
  goldDark: 'E89207',
  mintGreen: '00B894',
  lilac: 'A29BFE',
  violet: '6C5CE7',
  skyBlue: '74B9FF',
  pastelGreen: '55EFC4',
  pastelYellow: 'FDCB6E',
}

/** Extended color palette for series beyond those explicitly shown in templates */
const EXTENDED_SEQUENCE = [
  BASE_COLORS.blue,
  BASE_COLORS.green,
  BASE_COLORS.orange,
  BASE_COLORS.purple,
  BASE_COLORS.gray,
  BASE_COLORS.pink,
  BASE_COLORS.cyan,
  BASE_COLORS.lime,
  BASE_COLORS.red,
  BASE_COLORS.blueLight,
]

/* ================================================================
 * 10 directly-mapped chart themes
 * ================================================================ */

export const CHART_THEMES: ChartTheme[] = [
  // 1. Bar Chart — bar_chart.svg
  {
    id: 'pptm-bar',
    name: 'PPT-Master Bar',
    nameZh: '柱状图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 2. Horizontal Bar Chart — horizontal_bar_chart.svg
  {
    id: 'pptm-horizontal-bar',
    name: 'PPT-Master Horizontal Bar',
    nameZh: '水平条形图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 3. Grouped Bar Chart — grouped_bar_chart.svg
  {
    id: 'pptm-grouped-bar',
    name: 'PPT-Master Grouped Bar',
    nameZh: '分组柱状图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 4. Stacked Bar Chart — stacked_bar_chart.svg
  {
    id: 'pptm-stacked-bar',
    name: 'PPT-Master Stacked Bar',
    nameZh: '堆叠柱状图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 5. Line Chart — line_chart.svg
  {
    id: 'pptm-line',
    name: 'PPT-Master Line',
    nameZh: '折线图主题',
    chartTypes: ['line'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 6. Area Chart — area_chart.svg
  {
    id: 'pptm-area',
    name: 'PPT-Master Area',
    nameZh: '面积图主题',
    chartTypes: ['area'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 7. Pie Chart — pie_chart.svg
  {
    id: 'pptm-pie',
    name: 'PPT-Master Pie',
    nameZh: '饼图主题',
    chartTypes: ['pie'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'none' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'right',
  },

  // 8. Doughnut Chart — donut_chart.svg
  {
    id: 'pptm-doughnut',
    name: 'PPT-Master Doughnut',
    nameZh: '环形图主题',
    chartTypes: ['doughnut'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.grayLight,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'none' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'right',
  },

  // 9. Scatter Chart — scatter_chart.svg
  {
    id: 'pptm-scatter',
    name: 'PPT-Master Scatter',
    nameZh: '散点图主题',
    chartTypes: ['scatter'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 10. Radar Chart — radar_chart.svg
  {
    id: 'pptm-radar',
    name: 'PPT-Master Radar',
    nameZh: '雷达图主题',
    chartTypes: ['radar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.gray,
      BASE_COLORS.pink,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  /* ================================================================
   * A-class chart themes — mapped from ppt-master complex chart templates
   * Colors extracted directly from SVG gradients and fills.
   * ================================================================ */

  // 11. Bubble Chart — bubble_chart.svg
  {
    id: 'pptm-bubble',
    name: 'PPT-Master Bubble',
    nameZh: '气泡图主题',
    chartTypes: ['bubble'],
    colorSequence: [
      BASE_COLORS.blueLight,  // #64B5F6 → #42A5F5
      BASE_COLORS.greenLight, // #81C784 → #66BB6A
      BASE_COLORS.orangeLight,// #FFB74D
      BASE_COLORS.purpleDark, // #BA68C8 → #7B1FA2
      BASE_COLORS.red,        // #EF5350
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 12. Stacked Area Chart — stacked_area_chart.svg
  {
    id: 'pptm-stacked-area',
    name: 'PPT-Master Stacked Area',
    nameZh: '堆叠面积图主题',
    chartTypes: ['area'],
    colorSequence: [
      BASE_COLORS.blue,     // #2196F3
      BASE_COLORS.green,    // #4CAF50
      BASE_COLORS.orange,   // #FF9800
      BASE_COLORS.purple,   // #9C27B0
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 13. Dual-Axis Line Chart — dual_axis_line_chart.svg
  // Professional B&W style with colored accents
  {
    id: 'pptm-dual-axis-line',
    name: 'PPT-Master Dual-Axis Line',
    nameZh: '双轴折线图主题',
    chartTypes: ['line'],
    colorSequence: [
      BASE_COLORS.blueDark,  // Left axis series
      BASE_COLORS.red,       // Right axis series
      BASE_COLORS.orange,    // Additional series
      BASE_COLORS.green,     // Additional series
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '333333',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 14. Pareto Chart — pareto_chart.svg
  // Bar + cumulative line combination
  {
    id: 'pptm-pareto',
    name: 'PPT-Master Pareto',
    nameZh: '帕累托图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.gold,       // Key factors (80%)
      BASE_COLORS.blue,       // Remaining factors
      BASE_COLORS.red,        // Cumulative line
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 15. Waterfall Chart — waterfall_chart.svg
  // Green for increase, red for decrease, blue for totals
  {
    id: 'pptm-waterfall',
    name: 'PPT-Master Waterfall',
    nameZh: '瀑布图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.green,     // Increase bars
      BASE_COLORS.red,       // Decrease bars
      BASE_COLORS.blue,      // Total bars
      BASE_COLORS.blueLight, // Additional series
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'dashed' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 16. Progress Bar Chart — progress_bar_chart.svg
  // Horizontal bars with gradient fills for completion
  {
    id: 'pptm-progress-bar',
    name: 'PPT-Master Progress Bar',
    nameZh: '进度条图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.blue,
      BASE_COLORS.green,
      BASE_COLORS.orange,
      BASE_COLORS.purple,
      BASE_COLORS.cyan,
      BASE_COLORS.lime,
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'none' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },

  // 17. Funnel Chart — funnel_chart.svg
  // Deep blue → teal → gold gradient stages
  {
    id: 'pptm-funnel',
    name: 'PPT-Master Funnel',
    nameZh: '漏斗图主题',
    chartTypes: ['bar'],
    colorSequence: [
      BASE_COLORS.darkNavy,  // #003A5C — stage 1
      BASE_COLORS.teal,      // #4A90A4 — stage 2
      BASE_COLORS.tealDark,  // #3B7A8F — stage 3
      BASE_COLORS.gold,      // #F5A623 — final stage
    ],
    font: {
      family: 'Microsoft YaHei',
      titleSize: 14,
      labelSize: 10,
      legendSize: 9,
      color: '2C3E50',
    },
    gridLine: { color: 'E0E0E0', width: 1, style: 'none' },
    plotBackground: 'FFFFFF',
    border: null,
    legendPosition: 'bottom',
  },
]

/* ================================================================
 * Theme lookup helpers
 * ================================================================ */

/** Mapping from ppt-master template IDs to preferred chart theme IDs */
const TEMPLATE_THEME_MAP: Record<string, string> = {
  // Default mapping: all ppt-master templates use the standard palette
  'exhibit': 'pptm-bar',
  'mckinsey': 'pptm-bar',
  'bcg': 'pptm-bar',
  'bain': 'pptm-bar',
}

/** Mapping from chart type to default theme ID */
const CHART_TYPE_DEFAULT_THEME: Record<string, string> = {
  'bar': 'pptm-bar',
  'line': 'pptm-line',
  'pie': 'pptm-pie',
  'doughnut': 'pptm-doughnut',
  'area': 'pptm-area',
  'scatter': 'pptm-scatter',
  'radar': 'pptm-radar',
  'bubble': 'pptm-bubble',
  'stackedArea': 'pptm-stacked-area',
  'dualAxisLine': 'pptm-dual-axis-line',
  'pareto': 'pptm-pareto',
  'waterfall': 'pptm-waterfall',
  'progressBar': 'pptm-progress-bar',
  'funnel': 'pptm-funnel',
}

/** Get a chart theme by chart type and optional template ID */
export function getChartTheme(chartType: string, templateId?: string): ChartTheme {
  // If a ppt-master template is specified, try its preferred theme
  if (templateId) {
    const preferredId = TEMPLATE_THEME_MAP[templateId]
    if (preferredId) {
      const theme = CHART_THEMES.find(t => t.id === preferredId)
      if (theme) return theme
    }
  }

  // Find a theme that explicitly supports this chart type
  const exactMatch = CHART_THEMES.find(t => t.chartTypes.includes(chartType))
  if (exactMatch) return exactMatch

  // Fallback to chart type default
  const defaultId = CHART_TYPE_DEFAULT_THEME[chartType]
  if (defaultId) {
    const theme = CHART_THEMES.find(t => t.id === defaultId)
    if (theme) return theme
  }

  // Ultimate fallback: the first theme
  return CHART_THEMES[0]
}

/** Get all available chart themes */
export function getChartThemes(): ChartTheme[] {
  return [...CHART_THEMES]
}
