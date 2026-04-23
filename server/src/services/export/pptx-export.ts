/**
 * PPTX export service — generate .pptx files using pptxgenjs.
 *
 * Converts Section[] + ThemeConfig into a PowerPoint Buffer.
 * Now driven by the layout system for content-type → layout matching.
 */

import PptxGenJS from 'pptxgenjs'
import type { Section, SlideItem, ThemeConfig, ChartConfig, TemplateAnalysis, TemplateAnalysisSlideSnapshot, TemplateAnalysisLayout } from '../../shared/types.js'
import { AppError } from '../../middleware/error-handler.js'

// Shared utilities (re-exported for backward compatibility)
import {
  hslValuesToHex,
  hexToHsl,
  generateChartColors,
  renderChartInArea,
} from './export-utils.js'
import type { PptxColors } from './export-utils.js'

// Layout system
import { selectLayout, renderSlideWithLayout, computeDynamicLayout, getLayout } from './layouts/index.js'
import type { LayoutRenderContext } from './layouts/types.js'

// PPT-Master template system
import {
  getPptMasterTemplate,
  definePptMasterMasters,
  pptMasterNameForSlide,
  pptMasterToColors,
} from './ppt-master-templates.js'

// Image service
import { prefetchImages } from '../image-service.js'

// Re-export shared utilities for backward compatibility
export {
  hslValuesToHex,
  hexToHsl,
  generateChartColors,
  renderChartInArea,
}
export type { PptxColors } from './export-utils.js'
export type { LayoutVariant, LayoutConfig, LayoutEntry } from './layouts/index.js'
export { selectLayout, renderSlideWithLayout, getLayout, registerLayout } from './layouts/index.js'
export type { LayoutRenderContext } from './layouts/types.js'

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
 * Legacy chart rendering — kept for backward compatibility.
 * Delegates to renderChartInArea from export-utils.ts.
 * ================================================================ */

function renderChart(slide: any, chart: ChartConfig, c: PptxColors): void {
  renderChartInArea(slide, chart, c, { x: 0.8, y: 1.8, w: 8.4, h: 4.5 })
}

/* ================================================================
 * Theme → pptxgenjs color config
 * ================================================================ */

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
 * Template-aware master definitions
 * ================================================================ */

/** Master names used when a company template is applied */
const TEMPLATE_MASTER_TITLE = 'TPL_TITLE'
const TEMPLATE_MASTER_CONTENT = 'TPL_CONTENT'
const TEMPLATE_MASTER_DATA = 'TPL_DATA'
const TEMPLATE_MASTER_SUMMARY = 'TPL_SUMMARY'
const TEMPLATE_MASTER_COVER = 'TPL_COVER'
const TEMPLATE_MASTER_CLOSING = 'TPL_CLOSING'

/* ================================================================
 * Fixed-element helpers
 * ================================================================ */

/** Strip '#' prefix from hex color if present (pptxgenjs uses hex without '#') */
function stripHexPrefix(hex: string): string {
  return hex.startsWith('#') ? hex.slice(1) : hex
}

/**
 * Look up a placeholder position from template layout analysis.
 * Supports both Chinese and English layout type names.
 * Falls back to defaultPos if layout/placeholder not found.
 */
function getPlaceholderPosition(
  layouts: TemplateAnalysisLayout[] | undefined,
  layoutType: string,
  phType: string,
  defaultPos: { x: number; y: number; w: number; h: number },
): { x: number; y: number; w: number; h: number } {
  if (!layouts) return defaultPos
  // Support both Chinese and English layout type names
  const typeKeywords: Record<string, string[]> = {
    '标题': ['标题', 'title'],
    '内容': ['内容', 'content'],
    '数据': ['数据', 'data'],
    '总结': ['总结', 'summary'],
  }
  const keywords = typeKeywords[layoutType] || [layoutType]
  const lower = (s: string) => s.toLowerCase()
  const layout = layouts.find(l => keywords.some(k => lower(l.type).includes(lower(k))))
  if (!layout?.placeholders) return defaultPos
  const ph = layout.placeholders.find(p => p.type === phType)
  if (!ph) return defaultPos
  return { x: ph.x, y: ph.y, w: ph.w, h: ph.h }
}

/**
 * Build objects array for a slide master, injecting logo and header/footer
 * from template analysis fixed elements.
 *
 * @param baseObjects  - Existing master objects (accent bars, placeholders, etc.)
 * @param ta           - Template analysis (may be undefined)
 * @param includeFooter - Whether to add header/footer/date (skip on title slide)
 * @param c            - Color config
 * @param textHex      - Text color hex (without #)
 */
function buildMasterObjects(
  baseObjects: any[],
  ta: TemplateAnalysis | undefined,
  includeFooter: boolean,
  c: PptxColors,
  textHex: string,
): any[] {
  const masterObjects = [...baseObjects]

  // Logo injection — apply to all masters
  if (ta?.fixedElements?.logo) {
    const logo = ta.fixedElements.logo
    masterObjects.push({
      image: {
        data: logo.imageData,
        x: logo.x,
        y: logo.y,
        w: logo.width,
        h: logo.height,
      },
    })
  }

  // Header / footer / date injection — skip on title slide
  if (includeFooter && ta?.fixedElements?.headerFooter) {
    const hf = ta.fixedElements.headerFooter
    if (hf.headerText) {
      masterObjects.push({
        text: {
          text: hf.headerText,
          options: {
            x: 0.5,
            y: 0.15,
            w: 4,
            h: 0.3,
            fontSize: 8,
            color: textHex,
            fontFace: c.bodyFont,
          },
        },
      })
    }
    if (hf.footerText) {
      masterObjects.push({
        text: {
          text: hf.footerText,
          options: {
            x: 0.5,
            y: 6.9,
            w: 4,
            h: 0.3,
            fontSize: 8,
            color: textHex,
            fontFace: c.bodyFont,
          },
        },
      })
    }
    if (hf.dateText) {
      masterObjects.push({
        text: {
          text: hf.dateText,
          options: {
            x: 7.5,
            y: 6.9,
            w: 2,
            h: 0.3,
            fontSize: 8,
            color: textHex,
            fontFace: c.bodyFont,
            align: 'right',
          },
        },
      })
    }
  }

  return masterObjects
}

/**
 * Build a PptxColors config that merges template analysis with theme config.
 * Template colors/fonts take priority; missing fields fall back to theme.
 */
function themeToColorsWithTemplate(theme: ThemeConfig, ta?: TemplateAnalysis): PptxColors {
  const base = themeToColors(theme)
  if (!ta) return base

  // Override colors from template analysis
  const tplPrimary = ta.colors.find(c => c.usage === 'primary')?.hex
  const tplBg = ta.colors.find(c => c.usage === 'background')?.hex
  const tplText = ta.colors.find(c => c.usage === 'text')?.hex
  const tplAccent = ta.colors.find(c => c.usage === 'accent')?.hex

  if (tplPrimary) base.primary = tplPrimary.replace('#', '')
  if (tplBg) base.bg = tplBg.replace('#', '')
  if (tplText) base.text = tplText.replace('#', '')
  if (tplAccent) base.accent = tplAccent.replace('#', '')

  // Override fonts from template analysis
  const tplHeading = ta.fonts.find(f => f.usage === 'heading')?.name
  const tplBody = ta.fonts.find(f => f.usage === 'body')?.name
  if (tplHeading) base.headingFont = tplHeading
  if (tplBody) base.bodyFont = tplBody

  // Re-derive chart colors from template primary if available
  if (tplPrimary) {
    const derived = deriveExportColors(tplPrimary)
    base.chartColors = derived.chartColors.map(c => colorToHex(c, tplPrimary))
  }

  return base
}

/**
 * Define a slide master for a fixed page (cover or closing).
 * Converts TemplateAnalysisSlideSnapshot elements into pptxgenjs objects.
 */
function defineFixedPageMaster(
  pres: any,
  masterName: string,
  snapshot: TemplateAnalysisSlideSnapshot,
  c: PptxColors,
): void {
  const objects: any[] = []

  // Process each element in the snapshot
  for (const el of snapshot.elements) {
    switch (el.type) {
      case 'text':
        objects.push({
          text: {
            text: el.text || '',
            options: {
              x: el.x,
              y: el.y,
              w: el.w,
              h: el.h,
              fontSize: el.fontSize || 12,
              color: el.fontColor ? stripHexPrefix(el.fontColor) : c.text,
              fontFace: c.bodyFont,
              bold: el.bold || false,
              align: (el.align as any) || 'left',
            },
          },
        })
        break
      case 'image':
        if (el.imageData) {
          objects.push({
            image: {
              data: el.imageData,
              x: el.x,
              y: el.y,
              w: el.w,
              h: el.h,
            },
          })
        }
        break
      case 'shape':
        objects.push({
          rect: {
            x: el.x,
            y: el.y,
            w: el.w,
            h: el.h,
            fill: { color: el.fillColor ? stripHexPrefix(el.fillColor) : c.primary },
          },
        })
        break
    }
  }

  const masterDef: any = {
    title: masterName,
    objects,
  }

  // Background: image takes priority, then color, then theme bg
  if (snapshot.backgroundImage) {
    masterDef.background = { data: snapshot.backgroundImage }
  } else if (snapshot.backgroundColor) {
    masterDef.background = { color: stripHexPrefix(snapshot.backgroundColor) }
  } else {
    masterDef.background = { color: c.bg }
  }

  pres.defineSlideMaster(masterDef)
}

/**
 * Define slide masters based on template analysis.
 * Uses pptxgenjs defineSlideMaster() API to set background,
 * title/body placeholders, accent elements, slide number,
 * and template fixed elements (logo, header/footer, cover/closing).
 */
function defineTemplateMasters(pres: any, c: PptxColors, ta: TemplateAnalysis): void {
  const bgHex = c.bg
  const textHex = c.text
  const primaryHex = c.primary

  // --- Title slide master ---
  const titlePos = getPlaceholderPosition(ta.layouts, '标题', 'title', { x: 0.8, y: 1.8, w: 8.4, h: 1.5 })
  const titleBodyPos = getPlaceholderPosition(ta.layouts, '标题', 'body', { x: 1.5, y: 3.6, w: 7, h: 2 })
  pres.defineSlideMaster({
    title: TEMPLATE_MASTER_TITLE,
    background: { color: bgHex },
    objects: buildMasterObjects([
      { rect: { x: 0, y: 0, w: '100%', h: 0.06, fill: { color: primaryHex } } },
      { placeholder: {
        options: { name: 'title', type: 'title', x: titlePos.x, y: titlePos.y, w: titlePos.w, h: titlePos.h },
        text: '',
      }},
      { placeholder: {
        options: { name: 'body', type: 'body', x: titleBodyPos.x, y: titleBodyPos.y, w: titleBodyPos.w, h: titleBodyPos.h },
        text: '',
      }},
    ], ta, false, c, textHex),
    slideNumber: { x: 9.0, y: 7.0, color: textHex, fontSize: 9, fontFace: c.bodyFont },
  })

  // --- Content slide master ---
  const contentTitlePos = getPlaceholderPosition(ta.layouts, '内容', 'title', { x: 0.6, y: 0.3, w: 8.8, h: 0.9 })
  const contentBodyPos = getPlaceholderPosition(ta.layouts, '内容', 'body', { x: 0.6, y: 1.5, w: 8.8, h: 5.0 })
  pres.defineSlideMaster({
    title: TEMPLATE_MASTER_CONTENT,
    background: { color: bgHex },
    objects: buildMasterObjects([
      { rect: { x: 0, y: 0, w: '100%', h: 0.06, fill: { color: primaryHex } } },
      { rect: { x: 0, y: 0, w: 0.06, h: '100%', fill: { color: primaryHex, transparency: 80 } } },
      { placeholder: {
        options: { name: 'title', type: 'title', x: contentTitlePos.x, y: contentTitlePos.y, w: contentTitlePos.w, h: contentTitlePos.h },
        text: '',
      }},
      { rect: { x: 0.6, y: 1.2, w: 1.2, h: 0.04, fill: { color: primaryHex } } },
      { placeholder: {
        options: { name: 'body', type: 'body', x: contentBodyPos.x, y: contentBodyPos.y, w: contentBodyPos.w, h: contentBodyPos.h },
        text: '',
      }},
    ], ta, true, c, textHex),
    slideNumber: { x: 9.0, y: 7.0, color: textHex, fontSize: 9, fontFace: c.bodyFont },
  })

  // --- Data slide master (for data/chart slides) ---
  const dataTitlePos = getPlaceholderPosition(ta.layouts, '数据', 'title', { x: 0.6, y: 0.3, w: 8.8, h: 0.9 })
  const dataBodyPos = getPlaceholderPosition(ta.layouts, '数据', 'body', { x: 0.6, y: 1.5, w: 8.8, h: 5.0 })
  pres.defineSlideMaster({
    title: TEMPLATE_MASTER_DATA,
    background: { color: bgHex },
    objects: buildMasterObjects([
      { rect: { x: 0, y: 0, w: '100%', h: 0.06, fill: { color: primaryHex } } },
      { placeholder: {
        options: { name: 'title', type: 'title', x: dataTitlePos.x, y: dataTitlePos.y, w: dataTitlePos.w, h: dataTitlePos.h },
        text: '',
      }},
      { rect: { x: 0.6, y: 1.2, w: 1.2, h: 0.04, fill: { color: primaryHex } } },
      { placeholder: {
        options: { name: 'body', type: 'body', x: dataBodyPos.x, y: dataBodyPos.y, w: dataBodyPos.w, h: dataBodyPos.h },
        text: '',
      }},
    ], ta, true, c, textHex),
    slideNumber: { x: 9.0, y: 7.0, color: textHex, fontSize: 9, fontFace: c.bodyFont },
  })

  // --- Summary slide master ---
  const summaryTitlePos = getPlaceholderPosition(ta.layouts, '总结', 'title', { x: 0.6, y: 0.3, w: 8.8, h: 0.9 })
  const summaryBodyPos = getPlaceholderPosition(ta.layouts, '总结', 'body', { x: 0.6, y: 1.5, w: 8.8, h: 5.0 })
  pres.defineSlideMaster({
    title: TEMPLATE_MASTER_SUMMARY,
    background: { color: bgHex },
    objects: buildMasterObjects([
      { rect: { x: 0, y: 0, w: '100%', h: 0.06, fill: { color: primaryHex } } },
      { rect: { x: 0, y: 0, w: 0.06, h: '100%', fill: { color: primaryHex, transparency: 80 } } },
      { placeholder: {
        options: { name: 'title', type: 'title', x: summaryTitlePos.x, y: summaryTitlePos.y, w: summaryTitlePos.w, h: summaryTitlePos.h },
        text: '',
      }},
      { rect: { x: 0.6, y: 1.2, w: 1.2, h: 0.04, fill: { color: primaryHex } } },
      { placeholder: {
        options: { name: 'body', type: 'body', x: summaryBodyPos.x, y: summaryBodyPos.y, w: summaryBodyPos.w, h: summaryBodyPos.h },
        text: '',
      }},
    ], ta, true, c, textHex),
    slideNumber: { x: 9.0, y: 7.0, color: textHex, fontSize: 9, fontFace: c.bodyFont },
  })

  // --- Cover / Closing fixed-page masters ---
  if (ta?.fixedElements?.coverSlide) {
    defineFixedPageMaster(pres, TEMPLATE_MASTER_COVER, ta.fixedElements.coverSlide, c)
  }
  if (ta?.fixedElements?.closingSlide) {
    defineFixedPageMaster(pres, TEMPLATE_MASTER_CLOSING, ta.fixedElements.closingSlide, c)
  }
}

/**
 * Select the template master name based on slide type.
 * Supports cover/closing types for fixed-page masters.
 */
function templateMasterForSlide(slideType: string): string {
  switch (slideType) {
    case 'title': return TEMPLATE_MASTER_TITLE
    case 'data': return TEMPLATE_MASTER_DATA
    case 'summary': return TEMPLATE_MASTER_SUMMARY
    case 'cover': return TEMPLATE_MASTER_COVER
    case 'closing': return TEMPLATE_MASTER_CLOSING
    default: return TEMPLATE_MASTER_CONTENT
  }
}

/* ================================================================
 * Main entry point — now layout-driven with template support
 * ================================================================ */

export async function generatePptx(
  sections: Section[],
  theme: ThemeConfig,
  title?: string,
  templateAnalysis?: TemplateAnalysis,
  pptMasterTemplateId?: string,
): Promise<Buffer> {
  const allSlides = sections.flatMap(s => s.slides)
  if (allSlides.length === 0) {
    throw new AppError(400, 'EXPORT_EMPTY', '\u6ca1\u6709\u53ef\u5bfc\u51fa\u7684\u5e7b\u706f\u7247')
  }

  const pres = new CreatePres()

  // Determine which master system to use
  const pptMasterTemplate = pptMasterTemplateId ? getPptMasterTemplate(pptMasterTemplateId) : undefined

  // If a ppt-master template is specified, derive colors from it
  const c = pptMasterTemplate
    ? pptMasterToColors(pptMasterTemplate)
    : themeToColorsWithTemplate(theme, templateAnalysis)

  // If a ppt-master template is provided, define masters from it
  const useTemplateMaster = !!templateAnalysis
  const usePptMaster = !!pptMasterTemplate
  if (usePptMaster) {
    definePptMasterMasters(pres, pptMasterTemplate!, title)
  } else if (useTemplateMaster) {
    defineTemplateMasters(pres, c, templateAnalysis!)
  }

  pres.title = title || allSlides[0]?.title || 'AI-PPT Presentation'
  pres.author = 'AI-PPT Gen'
  pres.subject = 'Generated Presentation'
  pres.layout = 'LAYOUT_WIDE'

  // Pre-fetch images for all slides with image configs (graceful: falls back to SVG placeholder)
  const imageCache = await prefetchImages(allSlides, theme)
  const renderContext: LayoutRenderContext = {
    imageCache,
    pptMasterTemplateId: pptMasterTemplateId,
  }

  // Determine fixed cover/closing page indices
  let fixedCoverIndex = -1
  let fixedClosingIndex = -1
  if (templateAnalysis?.fixedElements?.coverSlide) {
    fixedCoverIndex = allSlides.findIndex(s => s.type === 'title')
  }
  if (templateAnalysis?.fixedElements?.closingSlide) {
    for (let i = allSlides.length - 1; i >= 0; i--) {
      if (allSlides[i].type === 'summary') {
        fixedClosingIndex = i
        break
      }
    }
  }

  for (let slideIndex = 0; slideIndex < allSlides.length; slideIndex++) {
    const slide = allSlides[slideIndex]

    // Fixed cover page — use dedicated master, skip layout rendering
    if (slideIndex === fixedCoverIndex) {
      pres.addSlide({ masterName: TEMPLATE_MASTER_COVER })
      continue
    }

    // Fixed closing page — use dedicated master, skip layout rendering
    if (slideIndex === fixedClosingIndex) {
      pres.addSlide({ masterName: TEMPLATE_MASTER_CLOSING })
      continue
    }

    let layout = selectLayout(slide)

    // Override layout for background-position images: use image-full for immersive visuals
    if (slide.image?.position === 'background') {
      layout = getLayout('image-full')
    }

    const dynamicParams = computeDynamicLayout(slide, layout)

    if (dynamicParams.splitIntoPages && dynamicParams.splitPoints) {
      // Split into two slides with half the points each
      const firstSlide: SlideItem = { ...slide, points: dynamicParams.splitPoints[0] }
      const pptxSlide1 = (usePptMaster || useTemplateMaster)
        ? pres.addSlide({ masterName: usePptMaster ? pptMasterNameForSlide(firstSlide.type) : templateMasterForSlide(firstSlide.type) })
        : pres.addSlide()
      renderSlideWithLayout(pptxSlide1, firstSlide, layout, c, renderContext)

      const secondSlide: SlideItem = { ...slide, points: dynamicParams.splitPoints[1] }
      const pptxSlide2 = (usePptMaster || useTemplateMaster)
        ? pres.addSlide({ masterName: usePptMaster ? pptMasterNameForSlide(secondSlide.type) : templateMasterForSlide(secondSlide.type) })
        : pres.addSlide()
      renderSlideWithLayout(pptxSlide2, secondSlide, layout, c, renderContext)
    } else {
      const pptxSlide = (usePptMaster || useTemplateMaster)
        ? pres.addSlide({ masterName: usePptMaster ? pptMasterNameForSlide(slide.type) : templateMasterForSlide(slide.type) })
        : pres.addSlide()
      renderSlideWithLayout(pptxSlide, slide, layout, c, { ...renderContext, dynamicParams })
    }
  }

  const output = await pres.write({ outputType: 'nodebuffer' })
  return output as Buffer
}

/* eslint-enable @typescript-eslint/no-explicit-any */
