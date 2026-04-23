/**
 * Layout system type definitions.
 *
 * Defines the layout variant identifiers, area configuration,
 * and render function types used across all layout modules.
 */

import type { SlideItem } from '../../../shared/types.js'
import type { PptxColors } from '../export-utils.js'
import type { ChartTheme } from '../chart-themes.js'

/* ================================================================
 * Layout variant identifiers
 * ================================================================ */

export type LayoutVariant =
  // content variants
  | 'content-bullets'        // 纯要点列表（默认）
  | 'content-two-column'     // 左文右图
  | 'content-cards'          // 卡片式要点（3-4个要点时）
  // data variants
  | 'data-chart-full'        // 全页图表（无文字要点）
  | 'data-chart-with-text'   // 图表+说明文字
  | 'data-comparison'        // 左右对比数据
  // title variants
  | 'title-centered'         // 居中标题（默认）
  | 'title-bottom'           // 底部标题+大面积背景
  // summary variants
  | 'summary-numbered'       // 数字编号列表（默认）
  | 'summary-cards'          // 卡片式总结
  // transition variants
  | 'transition-fullscreen'  // 全屏色块（默认）
  // image variants
  | 'image-full'             // 全屏图片+叠加文字
  | 'image-side'             // 左右分栏

/* ================================================================
 * Layout area configuration
 * ================================================================ */

export interface LayoutArea {
  x: number
  y: number
  w: number
  h: number
}

export interface LayoutConfig {
  variant: LayoutVariant
  /** 标题区域位置/大小/字号 */
  titleArea?: LayoutArea & { fontSize: number }
  /** 内容区域位置/大小/字号/行距 */
  contentArea?: LayoutArea & { fontSize: number; lineSpacing: number }
  /** 图表区域位置/大小 */
  chartArea?: LayoutArea
  /** 图片区域位置/大小 */
  imageArea?: LayoutArea
}

/* ================================================================
 * Dynamic layout parameters
 * ================================================================ */

export interface DynamicLayoutParams {
  titleFontSize: number
  bodyFontSize: number
  lineSpacing: number
  contentArea: LayoutArea & { fontSize: number; lineSpacing: number }
  chartArea?: LayoutArea & { fontSize: number; lineSpacing: number }
  /** Dynamically computed image area based on slide.image.position */
  imageArea?: LayoutArea
  splitIntoPages: boolean
  splitPoints?: [string[], string[]]
  pageRhythm?: 'anchor' | 'dense' | 'breathing'
}

/* ================================================================
 * Layout render context — optional extra data passed to renderers
 * ================================================================ */

export interface LayoutRenderContext {
  /** Map of slideId → downloaded image Buffer */
  imageCache?: Map<string, Buffer>
  /** Dynamic layout parameters computed by the layout engine */
  dynamicParams?: DynamicLayoutParams
  /** Optional chart theme for styling exported charts */
  chartTheme?: ChartTheme
  /** Optional ppt-master template ID to auto-select a matching chart theme */
  pptMasterTemplateId?: string
}

/* ================================================================
 * Layout render function type
 * ================================================================ */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type LayoutRenderFn = (slide: SlideItem, pptxSlide: any, colors: PptxColors, layout: LayoutConfig, context?: LayoutRenderContext) => void

/* ================================================================
 * Layout registry entry
 * ================================================================ */

export interface LayoutEntry {
  config: LayoutConfig
  render: LayoutRenderFn
}
