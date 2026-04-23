/**
 * Data-type layout definitions.
 *
 * data-chart-full      — Full-page chart (no text points)
 * data-chart-with-text — Chart + explanatory text side by side
 * data-comparison      — Two-column data card comparison
 */

import type { SlideItem } from '../../../shared/types.js'
import type { LayoutConfig, LayoutEntry, LayoutRenderFn, LayoutRenderContext } from './types.js'
import type { PptxColors } from '../export-utils.js'
import { renderChartInArea } from '../export-utils.js'

/* ================================================================
 * data-chart-full: 全页图表
 * - 标题区：顶部小区域
 * - 图表区：占据页面主要空间
 * ================================================================ */

const dataChartFullConfig: LayoutConfig = {
  variant: 'data-chart-full',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  chartArea: { x: 0.8, y: 1.8, w: 8.4, h: 4.5 },
}

const renderDataChartFull: LayoutRenderFn = (slide, s, c, layout, context) => {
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

  // Full-page chart (matches original renderChart default position)
  if (slide.chart) {
    const ca = dp?.chartArea ?? layout.chartArea!
    renderChartInArea(s, slide.chart, c, ca, {
      titleFontSize: 14,
      catAxisLabelFontSize: 10,
      valAxisLabelFontSize: 10,
      legendPos: 'b',
      legendFontSize: 9,
      pptMasterTemplateId: context?.pptMasterTemplateId,
    })
  }
}

/* ================================================================
 * data-chart-with-text: 图表+说明文字
 * - 标题区：顶部
 * - 左栏(35%)：文字说明
 * - 右栏(60%)：图表
 * ================================================================ */

const dataChartWithTextConfig: LayoutConfig = {
  variant: 'data-chart-with-text',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 3.0, h: 4.5, fontSize: 12, lineSpacing: 1.4 },
  chartArea: { x: 3.9, y: 1.3, w: 5.8, h: 4.0 },
}

const renderDataChartWithText: LayoutRenderFn = (slide, s, c, layout, context) => {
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

  // Left column: text bullets
  const ca = dp?.contentArea ?? layout.contentArea!
  const bodyFontSize = dp?.bodyFontSize ?? ca.fontSize
  const lineSpacing = dp?.lineSpacing ?? ca.lineSpacing
  const bullets = slide.points
    .filter(p => p.trim())
    .map(p => ({
      text: p.length > 120 ? p.slice(0, 117) + '...' : p,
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

  // Right column: chart
  if (slide.chart) {
    const cha = dp?.chartArea ?? layout.chartArea!
    renderChartInArea(s, slide.chart, c, cha, {
      titleFontSize: 12,
      catAxisLabelFontSize: 9,
      valAxisLabelFontSize: 9,
      legendPos: 'b',
      legendFontSize: 8,
      pptMasterTemplateId: context?.pptMasterTemplateId,
    })
  }
}

/* ================================================================
 * data-comparison: 对比数据（卡片网格）
 * - 标题区：顶部
 * - 两栏等分，各含数据卡片
 * ================================================================ */

const dataComparisonConfig: LayoutConfig = {
  variant: 'data-comparison',
  titleArea: { x: 0.6, y: 0.3, w: 8.5, h: 0.7, fontSize: 24 },
  contentArea: { x: 0.6, y: 1.3, w: 8.5, h: 4.0, fontSize: 13, lineSpacing: 1.4 },
}

const renderDataComparison: LayoutRenderFn = (slide, s, c, layout, context) => {
  s.background = { color: c.bg }
  const dp = (context as LayoutRenderContext | undefined)?.dynamicParams

  const titleFontSize = dp?.titleFontSize ?? layout.titleArea?.fontSize ?? 24
  s.addText(slide.title, {
    x: 0.6, y: 0.3, w: 8.5, h: 0.7,
    fontSize: titleFontSize, fontFace: c.headingFont,
    color: c.text, bold: true,
  })
  s.addShape('rect', {
    x: 0.6, y: 1.0, w: 0.6, h: 0.04,
    fill: { color: c.primary },
  })

  // Data card grid (matches original addDataSlide card layout)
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
      const bodyFontSize = dp?.bodyFontSize ?? layout.contentArea?.fontSize ?? 13
      s.addText(item.length > 200 ? item.slice(0, 197) + '...' : item, {
        x: x + 0.2, y: y + 0.1, w: cardW - 0.4, h: cardH - 0.2,
        fontSize: bodyFontSize, fontFace: c.bodyFont,
        color: c.text, valign: 'middle',
      })
    }
  })
}

/* ================================================================
 * Export all data layouts
 * ================================================================ */

export const DATA_LAYOUTS: LayoutEntry[] = [
  { config: dataChartFullConfig, render: renderDataChartFull },
  { config: dataChartWithTextConfig, render: renderDataChartWithText },
  { config: dataComparisonConfig, render: renderDataComparison },
]
