/**
 * PPTX export service — generate .pptx files using pptxgenjs.
 *
 * Converts Section[] + ThemeConfig into a PowerPoint Buffer.
 */

import PptxGenJS from 'pptxgenjs'
import type { Section, SlideItem, ThemeConfig, ChartConfig } from '../../shared/types.js'
import { AppError } from '../../middleware/error-handler.js'

// pptxgenjs type declarations use `export as namespace` which conflicts with ESM.
// Runtime works fine — only the type system needs this workaround.
/* eslint-disable @typescript-eslint/no-explicit-any */
const CreatePres: new () => any = PptxGenJS as any

/* ================================================================
 * Color conversion helpers
 * ================================================================ */

function parseHsl(hsl: string): { h: number; s: number; l: number } | null {
  const m = hsl.match(/hsla?\(\s*([\d.]+)\s*[,/]\s*([\d.]+)%\s*[,/]\s*([\d.]+)%/)
  if (!m) return null
  return { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) }
}

function hslValuesToHex(h: number, s: number, l: number): string {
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

export function colorToHex(color: string, fallback = '333333'): string {
  const c = color.trim()
  const hsl = parseHsl(c)
  if (hsl) return hslValuesToHex(hsl.h, hsl.s, hsl.l)
  if (c.startsWith('#')) {
    const raw = c.slice(1)
    if (raw.length === 3) return raw[0] + raw[0] + raw[1] + raw[1] + raw[2] + raw[2]
    if (raw.length >= 6) return raw.slice(0, 6)
  }
  return fallback
}

function lightenHex(hex: string, amount: number): string {
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const nr = Math.round(r + (255 - r) * amount)
  const ng = Math.round(g + (255 - g) * amount)
  const nb = Math.round(b + (255 - b) * amount)
  return (
    nr.toString(16).padStart(2, '0') +
    ng.toString(16).padStart(2, '0') +
    nb.toString(16).padStart(2, '0')
  )
}

/* ================================================================
 * Smart Color Derivation — server-side (mirrors frontend algorithm)
 * ================================================================ */

/** Derived color scheme for export rendering */
export interface DerivedColorScheme {
  primary: string
  accent: string
  complement: string
  neutral: string
  chartColors: string[]
  lightBg: string
  darkText: string
}

/** Parse bare HSL values like "220 80% 45%" or "hsl(220, 80%, 45%)" */
function parseHSLValues(hsl: string): { h: number; s: number; l: number } | null {
  // Try standard hsl() format first
  const m1 = hsl.match(/hsla?\(\s*([\d.]+)\s*[,/]\s*([\d.]+)%\s*[,/]\s*([\d.]+)%/)
  if (m1) return { h: parseFloat(m1[1]), s: parseFloat(m1[2]), l: parseFloat(m1[3]) }
  // Try bare "H S% L%" format
  const m2 = hsl.trim().match(/^([\d.]+)\s+([\d.]+)%\s+([\d.]+)%$/)
  if (m2) return { h: parseFloat(m2[1]), s: parseFloat(m2[2]), l: parseFloat(m2[3]) }
  return null
}

/** Convert HSL values to sRGB (0–1 range per channel) */
function hslToSRGB(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = s / 100
  const ln = l / 100
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
  }
  return { r: f(0), g: f(8), b: f(4) }
}

/** Convert sRGB channel (0–1) to linear RGB for WCAG luminance */
function sRGBToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

/** Relative luminance per WCAG 2.1 */
function relativeLuminance(h: number, s: number, l: number): number {
  const { r, g, b } = hslToSRGB(h, s, l)
  return 0.2126 * sRGBToLinear(r) + 0.7152 * sRGBToLinear(g) + 0.0722 * sRGBToLinear(b)
}

/** Build an HSL string from numeric values */
function buildHSL(h: number, s: number, l: number): string {
  return `hsl(${h}, ${s}%, ${l}%)`
}

/**
 * Derive a complete color scheme from a primary HSL color.
 * Server-side implementation that mirrors the frontend deriveColorScheme().
 */
export function deriveExportColors(primaryHSL: string): DerivedColorScheme {
  const parsed = parseHSLValues(primaryHSL)
  if (!parsed) {
    // Fallback for unparseable colors
    return {
      primary: primaryHSL,
      accent: 'hsl(260, 70%, 56%)',
      complement: 'hsl(50, 70%, 56%)',
      neutral: 'hsl(230, 12%, 56%)',
      chartColors: [
        'hsl(230, 70%, 56%)', 'hsl(290, 70%, 56%)', 'hsl(350, 70%, 56%)',
        'hsl(50, 70%, 56%)', 'hsl(110, 70%, 56%)', 'hsl(170, 70%, 56%)',
      ],
      lightBg: 'hsl(230, 20%, 96%)',
      darkText: 'hsl(230, 15%, 17%)',
    }
  }

  const { h, s, l } = parsed

  // Accent: analogous color, hue + 30°
  const accentH = (h + 30) % 360
  const accent = buildHSL(accentH, s, l)

  // Complement: hue + 180°
  const complementH = (h + 180) % 360
  const complement = buildHSL(complementH, s, l)

  // Neutral: desaturate to 12%
  const neutral = buildHSL(h, 12, l)

  // Chart colors: 6 colors evenly spaced on hue wheel
  const chartColors: string[] = []
  for (let i = 0; i < 6; i++) {
    const ch = (h + i * 60) % 360
    chartColors.push(buildHSL(ch, Math.max(s, 55), Math.min(l + 5, 60)))
  }

  // Light background: raise L to 96%
  const lightBg = buildHSL(h, Math.min(s, 20), 96)

  // Dark text: lower L to 17%
  const darkText = buildHSL(h, Math.min(s, 15), 17)

  return { primary: primaryHSL, accent, complement, neutral, chartColors, lightBg, darkText }
}

/**
 * Check WCAG contrast ratio between two HSL colors.
 * Returns the ratio and whether it passes AA (≥4.5:1) and AAA (≥7:1).
 */
export function checkExportContrast(
  foregroundHSL: string,
  backgroundHSL: string,
): { ratio: number; passAA: boolean; passAAA: boolean } {
  const fg = parseHSLValues(foregroundHSL)
  const bg = parseHSLValues(backgroundHSL)
  if (!fg || !bg) return { ratio: 1, passAA: false, passAAA: false }

  const l1 = relativeLuminance(fg.h, fg.s, fg.l)
  const l2 = relativeLuminance(bg.h, bg.s, bg.l)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  const ratio = (lighter + 0.05) / (darker + 0.05)
  return {
    ratio: Math.round(ratio * 100) / 100,
    passAA: ratio >= 4.5,
    passAAA: ratio >= 7,
  }
}

/**
 * Ensure text is readable against a background (server-side).
 * If contrast ratio < 4.5:1, adjust text lightness until it passes.
 */
export function ensureExportReadable(textHSL: string, bgHSL: string): string {
  const text = parseHSLValues(textHSL)
  const bg = parseHSLValues(bgHSL)
  if (!text || !bg) return textHSL

  const bgLum = relativeLuminance(bg.h, bg.s, bg.l)
  const isBgLight = bgLum > 0.5
  let currentL = text.l
  let currentHSL = textHSL

  if (checkExportContrast(currentHSL, bgHSL).passAA) return currentHSL

  for (let step = 1; step <= 40; step++) {
    currentL = isBgLight ? Math.max(currentL - 2, 0) : Math.min(currentL + 2, 100)
    currentHSL = buildHSL(text.h, text.s, currentL)
    if (checkExportContrast(currentHSL, bgHSL).passAA) return currentHSL
  }

  return currentHSL
}

/* ================================================================
 * Chart color generation — derive palette from primary theme color
 * ================================================================ */

function hexToHsl(hex: string): { h: number; s: number; l: number } {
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

/**
 * Generate a palette of `count` colors evenly spaced around the HSL hue wheel,
 * starting from the primary color's hue. Returns HEX strings WITHOUT `#` prefix
 * (pptxgenjs requirement).
 */
function generateChartColors(primaryHex: string, count: number): string[] {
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
 * Chart rendering — convert ChartConfig into pptxgenjs chart
 * ================================================================ */

function renderChart(slide: any, chart: ChartConfig, c: PptxColors): void {
  const chartData = [{
    name: chart.title || 'Data',
    labels: chart.data.map(d => d.name),
    values: chart.data.map(d => d.value),
  }]

  // Chart type mapping (funnel simulated with horizontal BAR)
  const chartTypeMap: Record<ChartConfig['type'], string> = {
    'bar': 'bar',
    'line': 'line',
    'pie': 'pie',
    'radar': 'radar',
    'funnel': 'bar',
  }

  const chartType = chartTypeMap[chart.type] || 'bar'

  // Derive chart colors from theme primary
  const chartColors = generateChartColors(c.primary, chart.data.length)

  const chartOptions: Record<string, unknown> = {
    x: 0.8,
    y: 1.8,
    w: 8.4,
    h: 4.5,
    showTitle: !!chart.title,
    title: chart.title || '',
    titleColor: c.primary,
    titleFontSize: 14,
    chartColors,
    showValue: chart.type === 'pie',
    showPercent: chart.type === 'pie',
    catAxisLabelColor: '666666',
    catAxisLabelFontSize: 10,
    valAxisLabelColor: '666666',
    valAxisLabelFontSize: 10,
    showLegend: true,
    legendPos: 'b' as const,
    legendFontSize: 9,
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

  slide.addChart(chartType, chartData, chartOptions)
}

/* ================================================================
 * Theme → pptxgenjs color config
 * ================================================================ */

interface PptxColors {
  primary: string
  bg: string
  text: string
  accent: string
  headingFont: string
  bodyFont: string
  chartColors: string[]
}

function themeToColors(theme: ThemeConfig): PptxColors {
  const primary = colorToHex(theme.primary, '4472C4')
  const bg = colorToHex(theme.bg, 'FFFFFF')
  const text = colorToHex(theme.text, '333333')

  // Use theme accent if provided, otherwise derive from primary
  const derived = deriveExportColors(theme.primary)
  const accent = theme.accent
    ? colorToHex(theme.accent, lightenHex(primary, 0.85))
    : colorToHex(derived.accent, lightenHex(primary, 0.85))

  // Chart colors from derived scheme
  const chartColors = derived.chartColors.map(c => colorToHex(c, primary))

  return {
    primary,
    bg,
    text,
    accent,
    headingFont: theme.fontHeading || 'Microsoft YaHei',
    bodyFont: theme.fontBody || 'Microsoft YaHei',
    chartColors,
  }
}

/* ================================================================
 * Slide renderers — one per SlideType
 * ================================================================ */

function addTitleSlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addShape('rect', {
    x: 0, y: 2.6, w: 10, h: 0.04,
    fill: { color: c.primary },
  })
  s.addText(slide.title, {
    x: 1, y: 1.5, w: 8, h: 1.2,
    fontSize: 36, fontFace: c.headingFont,
    color: c.text, bold: true,
    align: 'center', valign: 'bottom',
  })
  if (slide.points.length > 0) {
    s.addText(slide.points.join('\n'), {
      x: 1.5, y: 2.9, w: 7, h: 1.2,
      fontSize: 16, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'top',
      transparency: 40,
    })
  }
}

function addContentSlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addText(slide.title, {
    x: 0.6, y: 0.3, w: 8.5, h: 0.7,
    fontSize: 24, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })
  const bullets = slide.points
    .filter(p => p.trim())
    .map(p => ({
      text: p.length > 200 ? p.slice(0, 197) + '...' : p,
      options: {
        fontSize: 14,
        fontFace: c.bodyFont,
        color: c.text,
        bullet: { type: 'bullet' as const, color: c.primary },
        lineSpacingMultiple: 1.5,
      },
    }))
  if (bullets.length > 0) {
    // Shrink text area if chart is present to make room below
    const textH = slide.chart ? 2.8 : 3.8
    s.addText(bullets, {
      x: 0.6, y: 1.3, w: 8.5, h: textH,
      valign: 'top',
    })
  }

  // ── Chart in content slide (smaller, at bottom) ───────────
  if (slide.chart) {
    const chart = slide.chart
    const chartData = [{
      name: chart.title || 'Data',
      labels: chart.data.map(d => d.name),
      values: chart.data.map(d => d.value),
    }]
    const chartTypeMap: Record<ChartConfig['type'], string> = {
      'bar': 'bar', 'line': 'line', 'pie': 'pie',
      'radar': 'radar', 'funnel': 'bar',
    }
    const chartType = chartTypeMap[chart.type] || 'bar'
    const chartColors = generateChartColors(c.primary, chart.data.length)
    const chartOpts: Record<string, unknown> = {
      x: 1.5, y: 4.0, w: 7.0, h: 2.3,
      showTitle: !!chart.title,
      title: chart.title || '',
      titleColor: c.primary,
      titleFontSize: 11,
      chartColors,
      showValue: chart.type === 'pie',
      showPercent: chart.type === 'pie',
      catAxisLabelColor: '666666',
      catAxisLabelFontSize: 8,
      valAxisLabelColor: '666666',
      valAxisLabelFontSize: 8,
      showLegend: true,
      legendPos: 'r' as const,
      legendFontSize: 8,
    }
    if (chart.type === 'funnel') {
      chartOpts.barDir = 'bar'
      const sortedData = [...chart.data].sort((a, b) => b.value - a.value)
      chartData[0].labels = sortedData.map(d => d.name)
      chartData[0].values = sortedData.map(d => d.value)
    }
    if (chart.xLabel) chartOpts.catAxisTitle = chart.xLabel
    if (chart.yLabel) chartOpts.valAxisTitle = chart.yLabel
    s.addChart(chartType, chartData, chartOpts)
  }
}

function addDataSlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addText(slide.title, {
    x: 0.6, y: 0.3, w: 8.5, h: 0.7,
    fontSize: 24, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })

  // ── Chart rendering ──────────────────────────────────────────
  if (slide.chart) {
    const hasPoints = slide.points.some(p => p.trim())
    if (hasPoints) {
      // Two-column layout: text bullets on the left (35%), chart on the right (60%)
      const bullets = slide.points
        .filter(p => p.trim())
        .map(p => ({
          text: p.length > 120 ? p.slice(0, 117) + '...' : p,
          options: {
            fontSize: 12,
            fontFace: c.bodyFont,
            color: c.text,
            bullet: { type: 'bullet' as const, color: c.primary },
            lineSpacingMultiple: 1.4,
          },
        }))
      if (bullets.length > 0) {
        s.addText(bullets, {
          x: 0.6, y: 1.3, w: 3.0, h: 4.5,
          valign: 'top',
        })
      }
      // Chart in the right portion (smaller)
      const chart = slide.chart
      const chartData = [{
        name: chart.title || 'Data',
        labels: chart.data.map(d => d.name),
        values: chart.data.map(d => d.value),
      }]
      const chartTypeMap: Record<ChartConfig['type'], string> = {
        'bar': 'bar', 'line': 'line', 'pie': 'pie',
        'radar': 'radar', 'funnel': 'bar',
      }
      const chartType = chartTypeMap[chart.type] || 'bar'
      const chartColors = generateChartColors(c.primary, chart.data.length)
      const chartOpts: Record<string, unknown> = {
        x: 3.9, y: 1.3, w: 5.8, h: 4.0,
        showTitle: !!chart.title,
        title: chart.title || '',
        titleColor: c.primary,
        titleFontSize: 12,
        chartColors,
        showValue: chart.type === 'pie',
        showPercent: chart.type === 'pie',
        catAxisLabelColor: '666666',
        catAxisLabelFontSize: 9,
        valAxisLabelColor: '666666',
        valAxisLabelFontSize: 9,
        showLegend: true,
        legendPos: 'b' as const,
        legendFontSize: 8,
      }
      if (chart.type === 'funnel') {
        chartOpts.barDir = 'bar'
        const sortedData = [...chart.data].sort((a, b) => b.value - a.value)
        chartData[0].labels = sortedData.map(d => d.name)
        chartData[0].values = sortedData.map(d => d.value)
      }
      if (chart.xLabel) chartOpts.catAxisTitle = chart.xLabel
      if (chart.yLabel) chartOpts.valAxisTitle = chart.yLabel
      s.addChart(chartType, chartData, chartOpts)
    } else {
      // No text points — chart takes full width
      renderChart(s, slide.chart, c)
    }
  } else {
    // ── Original data-card layout (no chart) ─────────────────
    const items = slide.points.filter(p => p.trim())
    const cols = 2
    const cardW = 4.0
    const cardH = 1.2
    const startX = 0.6
    const startY = 1.3
    const gapX = 0.4
    const gapY = 0.3

    items.forEach((item, i) => {
      const col = i % cols
      const row = Math.floor(i / cols)
      const x = startX + col * (cardW + gapX)
      const y = startY + row * (cardH + gapY)
      if (y + cardH > 5.2) return

      s.addShape('roundRect', {
        x, y, w: cardW, h: cardH,
        fill: { color: c.accent },
        rectRadius: 0.1,
      })
      const parts = item.split('\uff1a')
      if (parts.length > 1) {
        s.addText(parts[0], {
          x: x + 0.2, y, w: cardW - 0.4, h: 0.45,
          fontSize: 11, fontFace: c.bodyFont,
          color: c.primary, valign: 'bottom',
        })
        s.addText(parts.slice(1).join('\uff1a'), {
          x: x + 0.2, y: y + 0.45, w: cardW - 0.4, h: 0.55,
          fontSize: 14, fontFace: c.bodyFont,
          color: c.text, bold: true, valign: 'top',
        })
      } else {
        s.addText(item.length > 200 ? item.slice(0, 197) + '...' : item, {
          x: x + 0.2, y: y + 0.1, w: cardW - 0.4, h: cardH - 0.2,
          fontSize: 13, fontFace: c.bodyFont,
          color: c.text, valign: 'middle',
        })
      }
    })
  }
}

function addSummarySlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addText(slide.title, {
    x: 0.6, y: 0.3, w: 8.5, h: 0.7,
    fontSize: 24, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })
  const items = slide.points.filter(p => p.trim())
  const itemH = 0.55
  const gap = 0.12
  const startY = 1.3

  items.forEach((item, i) => {
    const y = startY + i * (itemH + gap)
    if (y + itemH > 5.2) return
    s.addShape('roundRect', {
      x: 0.6, y, w: 8.5, h: itemH,
      fill: { color: c.accent },
      rectRadius: 0.08,
    })
    s.addText(String(i + 1), {
      x: 0.8, y, w: 0.4, h: itemH,
      fontSize: 12, fontFace: c.bodyFont,
      color: c.primary, bold: true, valign: 'middle', align: 'center',
    })
    const txt = item.length > 200 ? item.slice(0, 197) + '...' : item
    s.addText(txt, {
      x: 1.4, y, w: 7.5, h: itemH,
      fontSize: 13, fontFace: c.bodyFont,
      color: c.text, valign: 'middle',
    })
  })
}

function addTransitionSlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addShape('rect', {
    x: 4.3, y: 2.0, w: 1.4, h: 0.04,
    fill: { color: c.primary },
  })
  s.addText(slide.title, {
    x: 1, y: 2.2, w: 8, h: 1.2,
    fontSize: 28, fontFace: c.headingFont,
    color: c.text, bold: true, italic: true,
    align: 'center', valign: 'top',
  })
  if (slide.points.length > 0 && slide.points[0].trim()) {
    s.addText(slide.points[0], {
      x: 2, y: 3.5, w: 6, h: 0.6,
      fontSize: 14, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'top',
      transparency: 50,
    })
  }
}

function addImageSlide(pres: any, slide: SlideItem, c: PptxColors): void {
  const s = pres.addSlide()
  s.background = { color: c.bg }
  s.addText(slide.title, {
    x: 0.6, y: 0.3, w: 8.5, h: 0.7,
    fontSize: 24, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })
  s.addShape('roundRect', {
    x: 1.5, y: 1.4, w: 7, h: 3.2,
    fill: { color: c.accent },
    line: { color: c.primary, width: 1, dashType: 'dash' },
    rectRadius: 0.15,
  })
  s.addText('Image Placeholder', {
    x: 1.5, y: 1.4, w: 7, h: 3.2,
    fontSize: 16, fontFace: c.bodyFont,
    color: c.text, align: 'center', valign: 'middle',
    transparency: 60,
  })
  if (slide.points.length > 0 && slide.points[0].trim()) {
    s.addText(slide.points.join(' '), {
      x: 1.5, y: 4.7, w: 7, h: 0.5,
      fontSize: 11, fontFace: c.bodyFont,
      color: c.text, align: 'center',
      transparency: 40,
    })
  }
}

/* eslint-enable @typescript-eslint/no-explicit-any */

/* ================================================================
 * Main entry point
 * ================================================================ */

export async function generatePptx(
  sections: Section[],
  theme: ThemeConfig,
  title?: string,
): Promise<Buffer> {
  const allSlides = sections.flatMap(s => s.slides)
  if (allSlides.length === 0) {
    throw new AppError(400, 'EXPORT_EMPTY', '\u6ca1\u6709\u53ef\u5bfc\u51fa\u7684\u5e7b\u706f\u7247')
  }

  const pres = new CreatePres()
  const c = themeToColors(theme)

  pres.title = title || allSlides[0]?.title || 'AI-PPT Presentation'
  pres.author = 'AI-PPT Gen'
  pres.subject = 'Generated Presentation'
  pres.layout = 'LAYOUT_WIDE'

  for (const slide of allSlides) {
    switch (slide.type) {
      case 'title':
        addTitleSlide(pres, slide, c)
        break
      case 'content':
        addContentSlide(pres, slide, c)
        break
      case 'data':
        addDataSlide(pres, slide, c)
        break
      case 'summary':
        addSummarySlide(pres, slide, c)
        break
      case 'transition':
        addTransitionSlide(pres, slide, c)
        break
      case 'image':
        addImageSlide(pres, slide, c)
        break
      default:
        addContentSlide(pres, slide, c)
        break
    }
  }

  const output = await pres.write({ outputType: 'nodebuffer' })
  return output as Buffer
}
