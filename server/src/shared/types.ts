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
}

export interface Section {
  id: string
  title: string
  expanded: boolean
  slides: SlideItem[]
}

export interface SummaryData {
  theme?: string
  audience?: string
  duration?: string
  keyPoints?: string[]
  style?: string
  additionalInfo?: string[]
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

/* ========== Speaker Notes ========== */

export interface SpeakerNotesReq {
  sections: Section[]
  summaryData: SummaryData
}

export interface SpeakerNotesRes {
  sections: Section[]
}

/* ========== Export ========== */

export type ExportFormat = 'html' | 'pdf' | 'pptx' | 'png'

export interface ExportReq {
  format: ExportFormat
  sections: Section[]
  theme: ThemeConfig
  templateId?: string
  title?: string
}
