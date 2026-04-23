/**
 * Content-type layout definitions.
 *
 * content-bullets   — Pure bullet list (default, matches original addContentSlide)
 * content-two-column — Left text + right image area
 * content-cards      — Card-style bullet points (3-4 items)
 */

import type { SlideItem } from '../../../shared/types.js'
import type { LayoutConfig, LayoutEntry, LayoutRenderFn, LayoutRenderContext } from './types.js'
import type { PptxColors } from '../export-utils.js'
import { renderChartInArea } from '../export-utils.js'
import { bufferToDataUrl } from '../../image-service.js'

/* ================================================================
 * content-bullets: 纯要点列表
 * - 标题区：顶部，全宽
 * - 内容区：下方，带项目符号的要点列表
 * - 可选图表：底部区域
 * ================================================================ */

const contentBulletsConfig: LayoutConfig = {
  variant: 'content-bullets',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 8.5, h: 3.8, fontSize: 14, lineSpacing: 1.5 },
  chartArea: { x: 1.5, y: 4.0, w: 7.0, h: 2.3 },
}

const renderContentBullets: LayoutRenderFn = (slide, s, c, layout, context) => {
  s.background = { color: c.bg }
  const dp = (context as LayoutRenderContext | undefined)?.dynamicParams

  const ta = layout.titleArea!
  const titleFontSize = dp?.titleFontSize ?? ta.fontSize
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: titleFontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })

  const contentArea = dp?.contentArea ?? layout.contentArea!
  const bodyFontSize = dp?.bodyFontSize ?? layout.contentArea!.fontSize
  const lineSpacing = dp?.lineSpacing ?? layout.contentArea!.lineSpacing

  const bullets = slide.points
    .filter(p => p.trim())
    .map(p => ({
      text: p.length > 200 ? p.slice(0, 197) + '...' : p,
      options: {
        fontSize: bodyFontSize,
        fontFace: c.bodyFont,
        color: c.text,
        bullet: { type: 'bullet' as const, color: c.primary },
        lineSpacingMultiple: lineSpacing,
      },
    }))
  if (bullets.length > 0) {
    // Use dynamic content area; if a dynamic chartArea exists the layout engine
    // has already shrunk the text zone, so no extra height reduction needed.
    const textH = slide.chart && !dp?.chartArea ? 2.8 : contentArea.h
    s.addText(bullets, {
      x: contentArea.x, y: contentArea.y, w: contentArea.w, h: textH,
      valign: 'top',
    })
  }

  // Chart in content slide
  if (slide.chart) {
    const ca = dp?.chartArea ?? layout.chartArea!
    renderChartInArea(s, slide.chart, c, ca, {
      titleFontSize: 11,
      catAxisLabelFontSize: 8,
      valAxisLabelFontSize: 8,
      legendPos: 'r',
      legendFontSize: 8,
      pptMasterTemplateId: context?.pptMasterTemplateId,
    })
  }

  // Image rendering when imageCache has data for this slide
  const imageBuffer = context?.imageCache?.get(slide.id)
  if (imageBuffer && dp?.imageArea) {
    const ia = dp.imageArea
    s.addImage({
      data: bufferToDataUrl(imageBuffer),
      x: ia.x, y: ia.y, w: ia.w, h: ia.h,
      sizing: { type: 'cover', w: ia.w, h: ia.h },
      rounding: true,
    })
  }
}

/* ================================================================
 * content-two-column: 左文右图
 * - 标题区：顶部，全宽
 * - 左栏(45%)：文字要点
 * - 右栏(50%)：图片区域
 * ================================================================ */

const contentTwoColumnConfig: LayoutConfig = {
  variant: 'content-two-column',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 4.0, h: 4.0, fontSize: 14, lineSpacing: 1.5 },
  imageArea: { x: 5.0, y: 1.3, w: 4.4, h: 4.0 },
}

const renderContentTwoColumn: LayoutRenderFn = (slide, s, c, layout, context) => {
  s.background = { color: c.bg }
  const dp = (context as LayoutRenderContext | undefined)?.dynamicParams

  const ta = layout.titleArea!
  const titleFontSize = dp?.titleFontSize ?? ta.fontSize
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: titleFontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })

  // Left column: bullet points
  const ca = dp?.contentArea ?? layout.contentArea!
  const bodyFontSize = dp?.bodyFontSize ?? ca.fontSize
  const lineSpacing = dp?.lineSpacing ?? ca.lineSpacing
  const bullets = slide.points
    .filter(p => p.trim())
    .map(p => ({
      text: p.length > 200 ? p.slice(0, 197) + '...' : p,
      options: {
        fontSize: bodyFontSize,
        fontFace: c.bodyFont,
        color: c.text,
        bullet: { type: 'bullet' as const, color: c.primary },
        lineSpacingMultiple: lineSpacing,
      },
    }))
  if (bullets.length > 0) {
    s.addText(bullets, {
      x: ca.x, y: ca.y, w: ca.w, h: ca.h,
      valign: 'top',
    })
  }

  // Right column: real image or placeholder
  const ia = dp?.imageArea ?? layout.imageArea!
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
}

/* ================================================================
 * content-cards: 卡片式要点
 * - 标题区：顶部，全宽
 * - 卡片网格：2列排布，每个要点一张卡片，带背景色
 * ================================================================ */

const contentCardsConfig: LayoutConfig = {
  variant: 'content-cards',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 8.5, h: 4.0, fontSize: 13, lineSpacing: 1.4 },
}

const renderContentCards: LayoutRenderFn = (slide, s, c, layout, context) => {
  s.background = { color: c.bg }
  const dp = (context as LayoutRenderContext | undefined)?.dynamicParams

  const ta = layout.titleArea!
  const titleFontSize = dp?.titleFontSize ?? ta.fontSize
  s.addText(slide.title, {
    x: ta.x, y: ta.y, w: ta.w, h: ta.h,
    fontSize: titleFontSize, fontFace: c.headingFont,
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
      const bodyFontSize = dp?.bodyFontSize ?? layout.contentArea!.fontSize
      s.addText(item.length > 200 ? item.slice(0, 197) + '...' : item, {
        x: x + 0.2, y: y + 0.1, w: cardW - 0.4, h: cardH - 0.2,
        fontSize: bodyFontSize, fontFace: c.bodyFont,
        color: c.text, valign: 'middle',
      })
    }
  })
}

/* ================================================================
 * Export all content layouts
 * ================================================================ */

export const CONTENT_LAYOUTS: LayoutEntry[] = [
  { config: contentBulletsConfig, render: renderContentBullets },
  { config: contentTwoColumnConfig, render: renderContentTwoColumn },
  { config: contentCardsConfig, render: renderContentCards },
]
