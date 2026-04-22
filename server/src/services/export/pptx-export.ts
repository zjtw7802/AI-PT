/**
 * PPTX export service — generate .pptx files using pptxgenjs.
 *
 * Converts Section[] + ThemeConfig into a PowerPoint Buffer.
 */

import PptxGenJS from 'pptxgenjs'
import type { Section, SlideItem, ThemeConfig } from '../../shared/types.js'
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
 * Theme → pptxgenjs color config
 * ================================================================ */

interface PptxColors {
  primary: string
  bg: string
  text: string
  accent: string
  headingFont: string
  bodyFont: string
}

function themeToColors(theme: ThemeConfig): PptxColors {
  const primary = colorToHex(theme.primary, '4472C4')
  const bg = colorToHex(theme.bg, 'FFFFFF')
  const text = colorToHex(theme.text, '333333')
  const accent = lightenHex(primary, 0.85)
  return {
    primary,
    bg,
    text,
    accent,
    headingFont: theme.fontHeading || 'Microsoft YaHei',
    bodyFont: theme.fontBody || 'Microsoft YaHei',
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
    s.addText(bullets, {
      x: 0.6, y: 1.3, w: 8.5, h: 3.8,
      valign: 'top',
    })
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
