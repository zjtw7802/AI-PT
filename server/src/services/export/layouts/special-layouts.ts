/**
 * Special-type layout definitions (title, summary, transition, image).
 *
 * title-centered       — Centered title with decorative line (default)
 * title-bottom         — Title at bottom with large background area
 * summary-numbered     — Numbered list with accent bars (default)
 * summary-cards        — Card-style summary items
 * transition-fullscreen — Full-screen centered transition (default)
 * image-full           — Full-width image placeholder with overlay text (default)
 * image-side           — Left-right split: image + text
 */

import type { SlideItem } from '../../../shared/types.js'
import type { LayoutConfig, LayoutEntry, LayoutRenderFn, LayoutRenderContext } from './types.js'
import type { PptxColors } from '../export-utils.js'
import { bufferToDataUrl } from '../../image-service.js'

/* ================================================================
 * title-centered: 居中标题（匹配原始 addTitleSlide）
 * - 装饰线居中
 * - 标题居中，大字号
 * - 副标题（points）在下方，半透明
 * ================================================================ */

const titleCenteredConfig: LayoutConfig = {
  variant: 'title-centered',
  titleArea: { x: 1, y: 1.5, w: 8, h: 1.2, fontSize: 36 },
  contentArea: { x: 1.5, y: 2.9, w: 7, h: 1.2, fontSize: 16, lineSpacing: 1.5 },
}

const renderTitleCentered: LayoutRenderFn = (slide, s, c, layout) => {
  s.background = { color: c.bg }
  s.addShape('rect', {
    x: 0, y: 2.6, w: 10, h: 0.04,
    fill: { color: c.primary },
  })
  const ta = layout.titleArea!
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: ta.fontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
    align: 'center', valign: 'bottom',
  })
  if (slide.points.length > 0) {
    const ca = layout.contentArea!
    s.addText(slide.points.join('\n'), {
      x: ca.x, y: ca.y, w: ca.w, h: ca.h,
      fontSize: ca.fontSize, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'top',
      transparency: 40,
    })
  }
}

/* ================================================================
 * title-bottom: 底部标题+大面积背景
 * - 大面积背景区域
 * - 底部标题带装饰线
 * ================================================================ */

const titleBottomConfig: LayoutConfig = {
  variant: 'title-bottom',
  titleArea: { x: 1, y: 4.5, w: 8, h: 1.0, fontSize: 32 },
  contentArea: { x: 1.5, y: 5.5, w: 7, h: 0.8, fontSize: 14, lineSpacing: 1.4 },
  imageArea: { x: 0.5, y: 0.3, w: 9, h: 4.0 },
}

const renderTitleBottom: LayoutRenderFn = (slide, s, c, layout) => {
  s.background = { color: c.bg }

  // Background area (accent color block)
  s.addShape('rect', {
    x: 0, y: 0, w: 10, h: 4.2,
    fill: { color: c.accent },
  })

  // Decorative line
  s.addShape('rect', {
    x: 1, y: 4.4, w: 1.4, h: 0.04,
    fill: { color: c.primary },
  })

  // Title at bottom
  const ta = layout.titleArea!
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: ta.fontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
  })

  // Subtitle
  if (slide.points.length > 0) {
    const ca = layout.contentArea!
    s.addText(slide.points.join('\n'), {
      x: ca.x, y: ca.y, w: ca.w, h: ca.h,
      fontSize: ca.fontSize, fontFace: c.bodyFont,
      color: c.text, transparency: 40,
    })
  }
}

/* ================================================================
 * summary-numbered: 数字编号列表（匹配原始 addSummarySlide）
 * - 标题+装饰线
 * - 编号列表，每项带accent背景条
 * ================================================================ */

const summaryNumberedConfig: LayoutConfig = {
  variant: 'summary-numbered',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 8.5, h: 4.0, fontSize: 13, lineSpacing: 1.4 },
}

const renderSummaryNumbered: LayoutRenderFn = (slide, s, c, _layout) => {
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

/* ================================================================
 * summary-cards: 卡片式总结
 * - 标题+装饰线
 * - 卡片网格排布，每项一张卡片
 * ================================================================ */

const summaryCardsConfig: LayoutConfig = {
  variant: 'summary-cards',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 8.5, h: 4.0, fontSize: 13, lineSpacing: 1.4 },
}

const renderSummaryCards: LayoutRenderFn = (slide, s, c, _layout) => {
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
  const cardH = 1.0
  const startX = 0.6
  const startY = 1.3
  const gapX = 0.4
  const gapY = 0.25

  items.forEach((item, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    const x = startX + col * (cardW + gapX)
    const y = startY + row * (cardH + gapY)
    if (y + cardH > 5.2) return

    // Number badge
    s.addShape('ellipse', {
      x: x + 0.15, y: y + 0.15, w: 0.45, h: 0.45,
      fill: { color: c.primary },
    })
    s.addText(String(i + 1), {
      x: x + 0.15, y: y + 0.15, w: 0.45, h: 0.45,
      fontSize: 11, fontFace: c.bodyFont,
      color: 'FFFFFF', bold: true, align: 'center', valign: 'middle',
    })

    // Card background
    s.addShape('roundRect', {
      x, y, w: cardW, h: cardH,
      fill: { color: c.accent },
      rectRadius: 0.08,
    })

    // Card text
    const txt = item.length > 120 ? item.slice(0, 117) + '...' : item
    s.addText(txt, {
      x: x + 0.7, y, w: cardW - 0.9, h: cardH,
      fontSize: 12, fontFace: c.bodyFont,
      color: c.text, valign: 'middle',
    })
  })
}

/* ================================================================
 * transition-fullscreen: 全屏色块（匹配原始 addTransitionSlide）
 * - 装饰线居中偏上
 * - 标题居中，斜体
 * - 可选副标题半透明
 * ================================================================ */

const transitionFullscreenConfig: LayoutConfig = {
  variant: 'transition-fullscreen',
  titleArea: { x: 1, y: 2.2, w: 8, h: 1.2, fontSize: 28 },
  contentArea: { x: 2, y: 3.5, w: 6, h: 0.6, fontSize: 14, lineSpacing: 1.4 },
}

const renderTransitionFullscreen: LayoutRenderFn = (slide, s, c, layout) => {
  s.background = { color: c.bg }
  s.addShape('rect', {
    x: 4.3, y: 2.0, w: 1.4, h: 0.04,
    fill: { color: c.primary },
  })
  const ta = layout.titleArea!
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: ta.fontSize, fontFace: c.headingFont,
    color: c.text, bold: true, italic: true,
    align: 'center', valign: 'top',
  })
  if (slide.points.length > 0 && slide.points[0].trim()) {
    const ca = layout.contentArea!
    s.addText(slide.points[0], {
      x: ca.x, y: ca.y, w: ca.w, h: ca.h,
      fontSize: ca.fontSize, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'top',
      transparency: 50,
    })
  }
}

/* ================================================================
 * image-full: 全屏图片+叠加文字（匹配原始 addImageSlide）
 * - 标题+装饰线
 * - 大面积图片占位区域
 * - 底部说明文字
 * ================================================================ */

const imageFullConfig: LayoutConfig = {
  variant: 'image-full',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  imageArea: { x: 1.5, y: 1.4, w: 7, h: 3.2 },
  contentArea: { x: 1.5, y: 4.7, w: 7, h: 0.5, fontSize: 11, lineSpacing: 1.4 },
}

const renderImageFull: LayoutRenderFn = (slide, s, c, layout, context) => {
  const imageBuffer = context?.imageCache?.get(slide.id)

  if (imageBuffer) {
    // Full-screen image with dark overlay and white text
    s.addImage({
      data: bufferToDataUrl(imageBuffer),
      x: 0, y: 0, w: 10, h: 5.6,
      sizing: { type: 'cover', w: 10, h: 5.6 },
    })
    // Semi-transparent dark overlay for text readability
    s.addShape('rect', {
      x: 0, y: 0, w: 10, h: 5.6,
      fill: { color: '000000' },
      transparency: 45,
    })
    // Title (white on dark overlay)
    const ta = layout.titleArea!
    s.addText(slide.title, {
      x: ta.x, y: ta.y, w: ta.w, h: ta.h,
      fontSize: ta.fontSize, fontFace: c.headingFont,
      color: 'FFFFFF', bold: true,
    })
    s.addShape('rect', {
      x: 0.6, y: 1.0, w: 0.6, h: 0.04,
      fill: { color: 'FFFFFF' },
    })
    // Caption (white on dark overlay)
    if (slide.points.length > 0 && slide.points[0].trim()) {
      const ca = layout.contentArea!
      s.addText(slide.points.join(' '), {
        x: ca.x, y: ca.y, w: ca.w, h: ca.h,
        fontSize: ca.fontSize, fontFace: c.bodyFont,
        color: 'FFFFFF', align: 'center',
        transparency: 20,
      })
    }
  } else {
    // Fallback: placeholder style (no image available)
    s.background = { color: c.bg }
    const ta = layout.titleArea!
    s.addText(slide.title, {
      x: ta.x, y: ta.y, w: ta.w, h: ta.h,
      fontSize: ta.fontSize, fontFace: c.headingFont,
      color: c.text, bold: true,
    })
    s.addShape('rect', {
      x: 0.6, y: 1.0, w: 0.6, h: 0.04,
      fill: { color: c.primary },
    })
    const ia = layout.imageArea!
    s.addShape('roundRect', {
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      fill: { color: c.accent },
      line: { color: c.primary, width: 1, dashType: 'dash' },
      rectRadius: 0.15,
    })
    s.addText('Image Placeholder', {
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      fontSize: 16, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'middle',
      transparency: 60,
    })
    if (slide.points.length > 0 && slide.points[0].trim()) {
      const ca = layout.contentArea!
      s.addText(slide.points.join(' '), {
        x: ca.x, y: ca.y, w: ca.w, h: ca.h,
        fontSize: ca.fontSize, fontFace: c.bodyFont,
        color: c.text, align: 'center',
        transparency: 40,
      })
    }
  }
}

/* ================================================================
 * image-side: 左右分栏
 * - 左栏：图片占位
 * - 右栏：标题+文字
 * ================================================================ */

const imageSideConfig: LayoutConfig = {
  variant: 'image-side',
  titleArea: { x: 5.2, y: 0.3, w: 4.2, h: 0.7, fontSize: 22 },
  imageArea: { x: 0.4, y: 0.3, w: 4.5, h: 5.0 },
  contentArea: { x: 5.2, y: 1.3, w: 4.2, h: 4.0, fontSize: 13, lineSpacing: 1.5 },
}

const renderImageSide: LayoutRenderFn = (slide, s, c, layout, context) => {
  s.background = { color: c.bg }

  // Left: real image or placeholder
  const ia = layout.imageArea!
  const imageBuffer = context?.imageCache?.get(slide.id)
  if (imageBuffer) {
    s.addImage({
      data: bufferToDataUrl(imageBuffer),
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      sizing: { type: 'cover', w: ia.w, h: ia.h },
      rounding: true,
    })
  } else {
    s.addShape('roundRect', {
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      fill: { color: c.accent },
      line: { color: c.primary, width: 1, dashType: 'dash' },
      rectRadius: 0.15,
    })
    s.addText('Image Placeholder', {
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      fontSize: 16, fontFace: c.bodyFont,
      color: c.text, align: 'center', valign: 'middle',
      transparency: 60,
    })
  }

  // Right: title
  const ta = layout.titleArea!
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: ta.fontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
  })

  // Decorative line
  s.addShape('rect', {
    x: 5.2, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })

  // Right: bullet points
  const ca = layout.contentArea!
  const bullets = slide.points
    .filter(p => p.trim())
    .map(p => ({
      text: p.length > 150 ? p.slice(0, 147) + '...' : p,
      options: {
        fontSize: ca.fontSize,
        fontFace: c.bodyFont,
        color: c.text,
        bullet: { type: 'bullet' as const, color: c.primary },
        lineSpacingMultiple: ca.lineSpacing,
      },
    }))
  if (bullets.length > 0) {
    s.addText(bullets, {
      x: ca.x, y: ca.y, w: ca.w, h: ca.h,
      valign: 'top',
    })
  }
}

/* ================================================================
 * Export all special layouts
 * ================================================================ */

export const SPECIAL_LAYOUTS: LayoutEntry[] = [
  { config: titleCenteredConfig, render: renderTitleCentered },
  { config: titleBottomConfig, render: renderTitleBottom },
  { config: summaryNumberedConfig, render: renderSummaryNumbered },
  { config: summaryCardsConfig, render: renderSummaryCards },
  { config: transitionFullscreenConfig, render: renderTransitionFullscreen },
  { config: imageFullConfig, render: renderImageFull },
  { config: imageSideConfig, render: renderImageSide },
]
