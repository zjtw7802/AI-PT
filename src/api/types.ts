/**
 * AI-PPT Gen — Unified API Contract Types
 *
 * All request/response interfaces for the v1.0 backend API.
 * Frontend code should import from this file exclusively when
 * calling API endpoints or defining MSW mock handlers.
 *
 * Convention:
 *   - Request types end with `Req`
 *   - Response types end with `Res`
 *   - Shared entity types have no suffix
 *   - All timestamps are ISO 8601 strings
 *   - All IDs are opaque strings
 */

import type { Section, SlideType, ChartConfig, ImageConfig } from '@/components/outline/types'
import type {
  Skill, PPTTemplate, PPTTemplateAnalysis,
  UserProfile, UserPreference,
} from '@/lib/types'
import type {
  SummaryData, ChatMessage, ProjectSource, ProjectStatus, ThemeConfig,
} from '@/lib/project-store'

/* ================================================================
 * 0.1 Rich Content Types
 * ================================================================ */

/** Re-export ChartConfig & ImageConfig for API consumers */
export type { ChartConfig, ImageConfig }

/* ================================================================
 * 0. Generic wrappers
 * ================================================================ */

/** Standard success envelope */
export interface ApiOk<T> {
  ok: true
  data: T
}

/** Standard error envelope */
export interface ApiErr {
  ok: false
  error: {
    code: string          // machine-readable, e.g. "VALIDATION_ERROR"
    message: string       // human-readable (Chinese)
    details?: unknown     // optional structured details
  }
}

/** Every API response is wrapped */
export type ApiResponse<T> = ApiOk<T> | ApiErr

/** Paginated list wrapper */
export interface Paginated<T> {
  items: T[]
  total: number
  hasMore: boolean
}

/** Common query parameters for list endpoints */
export interface PaginationParams {
  limit?: number    // default 20
  offset?: number   // default 0
}

/* ================================================================
 * 1. Guided Creation (AI Chat)
 * ================================================================ */

export interface GuidedNextStepReq {
  /** Current step index (0-6) */
  step: number
  /** User's text input for this step */
  userInput: string
  /** Accumulated summary data so far */
  summaryData: SummaryData
  /** Full conversation history (for LLM context) */
  conversationHistory: ChatMessage[]
}

export interface GuidedNextStepRes {
  /** AI-generated response text (supports Markdown) */
  content: string
  /** Suggested quick-reply options */
  options?: string[]
  /** Fields to merge into SummaryData */
  summaryUpdate: Partial<SummaryData>
  /** Whether the user can advance to the next step */
  canAdvance: boolean
}

/* ================================================================
 * 2. Outline Generation
 * ================================================================ */

export interface OutlineGenerateReq {
  /** Collected info from guided creation */
  summaryData: SummaryData
  /** Optional skill ID to apply prompt template */
  skillId?: string
  /** Desired presentation style */
  style?: string
}

export interface OutlineGenerateRes {
  sections: Section[]
  metadata: {
    totalSlides: number
    estimatedDuration: number // seconds
    confidenceScore: number  // 0-100
  }
}

/** Refine an existing outline with a natural-language instruction */
export interface OutlineRefineReq {
  sections: Section[]
  instruction: string  // e.g. "第三章节多加数据分析"
}

export interface OutlineRefineRes {
  sections: Section[]
  changesSummary: string  // human-readable changelog
}

export interface OutlineEditReq {
  sections: Section[]
  editInstruction: string
}

export interface OutlineEditRes {
  interpretation: string
  changes: string[]
  sections: Section[]
}

/* ================================================================
 * 3. Document Upload & Parsing
 * ================================================================ */

/** Upload accepts multipart/form-data; this describes the JSON fields */
export interface DocumentAnalyzeReq {
  /** Additional options */
  options?: {
    extractTables?: boolean
    extractImages?: boolean
    language?: string  // e.g. "zh-CN"
  }
  // File is sent as FormData "file" field
}

export interface DocumentSection {
  title: string
  content: string
  isNumericData: boolean
  isList: boolean
}

export interface DocumentAnalyzeRes {
  /** One-line summary bullets */
  summary: string[]
  /** Auto-extracted key points */
  keyPoints: string[]
  /** Structured content blocks */
  documentSections: DocumentSection[]
  /** Detected tables (rows × cols) */
  tables: string[][][]
  /** Confidence 0-100 */
  confidence: number
}

/** Convert a parsed document into an outline */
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

/* ================================================================
 * 4. PPT Analysis & Optimization (Beautify)
 * ================================================================ */

export interface PptAnalyzeRes {
  diagnostics: DiagnosticItem[]
  overallScore: number   // 0-100
  metadata: PPTTemplateAnalysis
}

export interface DiagnosticItem {
  category: 'style' | 'logic'
  label: string
  score: number       // 0-100, current
  afterScore: number  // 0-100, predicted after optimization
  suggestions: string[]
}

export interface PptOptimizeReq {
  mode: 'all' | 'style' | 'logic' | 'custom'
  customOptions?: Record<string, unknown>
  // File is sent as FormData "file" field
}

export interface PptOptimizeRes {
  downloadUrl: string
  changes: {
    before: DiagnosticItem[]
    after: DiagnosticItem[]
    improvements: string[]
  }
}

/* ================================================================
 * 5. Projects CRUD
 * ================================================================ */

export interface ProjectSummary {
  id: string
  name: string
  source: ProjectSource
  status: ProjectStatus
  slideCount: number
  createdAt: string
  updatedAt: string
  /** Preview theme color for the history card */
  themeId: string
}

export interface ProjectListReq extends PaginationParams {
  sortBy?: 'date-desc' | 'date-asc' | 'name' | 'slides'
  filter?: ProjectSource | 'all'
  search?: string
}

export interface ProjectListRes extends Paginated<ProjectSummary> {}

export interface ProjectDetailRes {
  id: string
  name: string
  source: ProjectSource
  status: ProjectStatus
  createdAt: string
  updatedAt: string
  summaryData: SummaryData
  chatMessages: ChatMessage[]
  chatStep: number
  sections: Section[]
  theme: ThemeConfig
}

export interface ProjectCreateReq {
  name?: string
  source: ProjectSource
}

export interface ProjectCreateRes {
  id: string
}

export interface ProjectUpdateReq {
  name?: string
  status?: ProjectStatus
  summaryData?: SummaryData
  chatMessages?: ChatMessage[]
  chatStep?: number
  sections?: Section[]
  theme?: ThemeConfig
}

/* ================================================================
 * 6. Export
 * ================================================================ */

export type ExportFormat = 'html' | 'pdf' | 'pptx' | 'png'

export interface ExportReq {
  format: ExportFormat
  sections: Section[]
  theme: ThemeConfig
  /** Apply a user-uploaded template */
  templateId?: string
  /** Template analysis data (colors, fonts, layouts) for server-side rendering */
  templateAnalysis?: PPTTemplateAnalysis
  /** PPT-Master built-in template ID (e.g. 'exhibit', 'mckinsey') */
  pptMasterTemplateId?: string
  /** Project title for the filename */
  title?: string
}

export interface ExportRes {
  /** Pre-signed download URL (valid for N minutes) */
  downloadUrl: string
  /** Human-readable filename */
  filename: string
  /** MIME type */
  mimeType: string
  /** Size in bytes */
  size: number
}

/* ================================================================
 * 7. Skills CRUD
 * ================================================================ */

export interface SkillListReq extends PaginationParams {
  category?: Skill['category']
  author?: 'system' | 'user'
  search?: string
}

export interface SkillListRes extends Paginated<Skill> {}

export interface SkillCreateReq {
  name: string
  displayName: string
  description: string
  content: string
  category: Skill['category']
  icon?: string
  tags?: string[]
  attachments?: { filename: string; content: string }[]
}

export interface SkillUpdateReq extends Partial<SkillCreateReq> {}

export interface SkillImportReq {
  /** Raw SKILL.md content */
  skillMd: string
}

export interface SkillExportRes {
  skillMd: string
}

/* ================================================================
 * 8. Templates CRUD
 * ================================================================ */

export interface TemplateListReq extends PaginationParams {
  search?: string
  isDefault?: boolean
}

export interface TemplateListRes extends Paginated<PPTTemplate> {
  /** The current default template, if any */
  defaultId: string | null
}

/** Upload: multipart/form-data with JSON fields */
export interface TemplateCreateMeta {
  name: string
  description?: string
  company?: string
  tags?: string[]
}

export interface TemplateCreateRes {
  template: PPTTemplate
}

/* ================================================================
 * 9. Themes
 * ================================================================ */

export interface ThemeListRes {
  themes: ThemeConfig[]
}

/* ================================================================
 * 10. User Profile & Preferences
 * ================================================================ */

export interface ProfileUpdateReq extends Partial<UserProfile> {}

export interface PreferenceListRes {
  preferences: UserPreference[]
}

export interface PreferenceSetReq {
  key: string
  value: string
  category: UserPreference['category']
}
