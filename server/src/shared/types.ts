/**
 * Shared types — manually re-declared from frontend types.
 *
 * Source files (keep in sync):
 *   - src/components/outline/types.ts (SlideType, SlideItem, Section)
 *   - src/lib/project-store.ts (SummaryData, ChatMessage, ProjectSource, ProjectStatus, ThemeConfig)
 *   - src/api/types.ts (ApiOk, ApiErr, all *Req/*Res)
 */

/* ========== Data Entities ========== */

export type SlideType = 'title' | 'content' | 'data' | 'summary' | 'transition' | 'image'

/* ========== Rich Content Configs ========== */

/** 图表配置 */
export interface ChartConfig {
  type: 'bar' | 'line' | 'pie' | 'radar' | 'funnel'
  title?: string
  data: { name: string; value: number }[]
  xLabel?: string
  yLabel?: string
}

/** 配图描述 */
export interface ImageConfig {
  description: string       // 图片语义描述
  searchKeywords: string[]  // 图片搜索关键词
  position: 'left' | 'right' | 'background' | 'center'
}

/** 幻灯片装饰图标配置 */
export interface SlideIconConfig {
  /** 图标库：chunk(直线几何) / tabler-filled(圆润填充) / tabler-outline(描边线条) */
  library: 'chunk' | 'tabler-filled' | 'tabler-outline'
  /** 图标名称（不含 .svg 后缀），如 "home", "chart-bar" */
  name: string
  /** HEX 颜色值，默认继承主题 primary 色 */
  color?: string
}

export interface SlideItem {
  id: string
  title: string
  type: SlideType
  points: string[]
  notes: string
  duration: number
  /** 图表配置 */
  chart?: ChartConfig
  /** 配图描述 */
  image?: ImageConfig
  /** 表格数据（行×列） */
  tableData?: string[][]
  /** 演讲备注（增强版，notes 保留向后兼容） */
  speakerNote?: string
  /** 内容密度 */
  contentDensity?: 'low' | 'medium' | 'high'
  /** 版面节奏 */
  pageRhythm?: 'anchor' | 'dense' | 'breathing'
  /** 装饰图标 */
  icon?: SlideIconConfig
}

export interface Section {
  id: string
  title: string
  expanded: boolean
  slides: SlideItem[]
  arcStage?: string   // 叙事弧线阶段
}

export interface SummaryData {
  theme?: string
  audience?: string
  duration?: string
  keyPoints?: string[]
  style?: string
  additionalInfo?: string[]
  /** 行业标签：金融/科技/教育/医疗/制造/零售/政务/法律/其他 */
  industry?: string
}

export interface ChatMessage {
  id: string
  role: 'ai' | 'user'
  content: string
  options?: string[]
  isTyping?: boolean
}

export type ProjectSource = 'guided' | 'document' | 'ppt-optimize' | 'template' | 'blank'
export type ProjectStatus = 'collecting' | 'outline' | 'preview' | 'exported'

export interface ThemeConfig {
  id: string
  name: string
  primary: string
  bg: string
  text: string
  fontHeading?: string
  fontBody?: string
  accent?: string
}

/* ========== API Envelope ========== */

export interface ApiOk<T> {
  ok: true
  data: T
}

export interface ApiErr {
  ok: false
  error: {
    code: string
    message: string
    details?: unknown
  }
}

export type ApiResponse<T> = ApiOk<T> | ApiErr

export function wrapOk<T>(data: T): ApiOk<T> {
  return { ok: true, data }
}

export function wrapErr(code: string, message: string, details?: unknown): ApiErr {
  return { ok: false, error: { code, message, details } }
}

/* ========== Request / Response Types ========== */

// --- Guided Creation ---
export interface GuidedNextStepReq {
  step: number
  userInput: string
  summaryData: SummaryData
  conversationHistory: ChatMessage[]
}

export interface GuidedNextStepRes {
  content: string
  options?: string[]
  summaryUpdate: Partial<SummaryData>
  canAdvance: boolean
}

// --- Outline ---
export interface OutlineGenerateReq {
  summaryData: SummaryData
  skillId?: string
  skillContent?: string
  style?: string
}

export interface OutlineGenerateRes {
  sections: Section[]
  metadata: {
    totalSlides: number
    estimatedDuration: number
    confidenceScore: number
  }
}

// --- Documents ---
export interface DocumentSection {
  title: string
  content: string
  isNumericData: boolean
  isList: boolean
}

export interface DocumentAnalyzeRes {
  summary: string[]
  keyPoints: string[]
  documentSections: DocumentSection[]
  tables: string[][][]
  confidence: number
}

export interface DocumentToOutlineReq {
  analysis: DocumentAnalyzeRes
  config?: {
    audience?: string
    duration?: string
    style?: string
    skillId?: string
  }
}

export interface DocumentToOutlineRes {
  sections: Section[]
  summaryData: SummaryData
}

/* ========== Outline Refine ========== */

export interface OutlineRefineReq {
  sections: Section[]
  instruction: string
}

export interface OutlineRefineRes {
  sections: Section[]
  changesSummary: string
}

/* ========== Outline Edit ========== */

export interface OutlineEditReq {
  sections: Section[]
  editInstruction: string
}

export interface OutlineEditRes {
  interpretation: string
  changes: string[]
  sections: Section[]
}

/* ========== Speaker Notes ========== */

export interface SpeakerNotesReq {
  sections: Section[]
  summaryData: SummaryData
}

export interface SpeakerNotesRes {
  sections: Section[]
}

/* ========== Template Analysis ========== */

export interface TemplateAnalysisColor {
  name: string
  hex: string
  usage: 'primary' | 'accent' | 'background' | 'text' | 'other'
}

export interface TemplateAnalysisFont {
  name: string
  usage: 'heading' | 'body'
}

export interface TemplateAnalysisLayoutPlaceholder {
  type: string           // 'title' | 'body' | 'subtitle' | 'picture' | 'chart' | 'table' | 'footer' | 'date' | 'slideNum' | 'other'
  x: number              // 位置x（英寸）
  y: number              // 位置y（英寸）
  w: number              // 宽度（英寸）
  h: number              // 高度（英寸）
  fontSize?: number
  fontColor?: string     // HEX
  bold?: boolean
  align?: string         // 'left' | 'center' | 'right'
  text?: string          // 占位符中的默认文本
}

export interface TemplateAnalysisLayout {
  name: string
  type: string
  /** 版式中的占位符详细信息 */
  placeholders?: TemplateAnalysisLayoutPlaceholder[]
  /** 背景信息 */
  background?: {
    color?: string        // HEX
    imageData?: string    // base64 data URL
  }
}

/* ========== Template Analysis Fixed Elements ========== */

/** 模板幻灯片元素 */
export interface TemplateAnalysisSlideElement {
  type: 'text' | 'image' | 'shape'
  x: number
  y: number
  w: number
  h: number
  text?: string
  fontSize?: number
  fontColor?: string
  bold?: boolean
  align?: string
  imageData?: string  // base64 for image type
  fillColor?: string  // for shape type
}

/** 模板幻灯片快照 */
export interface TemplateAnalysisSlideSnapshot {
  backgroundImage?: string   // base64 data URL
  backgroundColor?: string   // HEX
  elements: TemplateAnalysisSlideElement[]
}

/** 模板固定元素（Logo、页眉页脚、开头/结束页） */
export interface TemplateAnalysisFixedElements {
  logo?: {
    imageData: string       // base64 data URL
    width: number           // 英寸
    height: number          // 英寸
    x: number               // 位置x（英寸）
    y: number               // 位置y（英寸）
  }
  headerFooter?: {
    headerText?: string
    footerText?: string
    dateText?: string
    showSlideNumber?: boolean
  }
  coverSlide?: TemplateAnalysisSlideSnapshot
  closingSlide?: TemplateAnalysisSlideSnapshot
}

export interface TemplateAnalysis {
  colors: TemplateAnalysisColor[]
  fonts: TemplateAnalysisFont[]
  layouts: TemplateAnalysisLayout[]
  masterCount: number
  slideCount: number
  themeName: string
  /** 模板固定元素 */
  fixedElements?: TemplateAnalysisFixedElements
}

/* ========== Export ========== */

export type ExportFormat = 'html' | 'pdf' | 'pptx' | 'png'

export interface ExportReq {
  format: ExportFormat
  sections: Section[]
  theme: ThemeConfig
  templateId?: string
  templateAnalysis?: TemplateAnalysis
  /** PPT-Master built-in template ID (e.g. 'exhibit', 'mckinsey') */
  pptMasterTemplateId?: string
  title?: string
}
