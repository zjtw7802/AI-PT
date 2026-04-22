import { z } from 'zod'

/* ---------- Guided Creation ---------- */

const summaryDataSchema = z.object({
  theme: z.string().optional(),
  audience: z.string().optional(),
  duration: z.string().optional(),
  keyPoints: z.array(z.string()).optional(),
  style: z.string().optional(),
  additionalInfo: z.array(z.string()).optional(),
})

const chatMessageSchema = z.object({
  id: z.string(),
  role: z.enum(['ai', 'user']),
  content: z.string(),
  options: z.array(z.string()).optional(),
  isTyping: z.boolean().optional(),
})

export const guidedNextStepSchema = z.object({
  step: z.number().int().min(0).max(6),
  userInput: z.string().min(1, '用户输入不能为空'),
  summaryData: summaryDataSchema,
  conversationHistory: z.array(chatMessageSchema),
})

/* ---------- Outline ---------- */

export const outlineGenerateSchema = z.object({
  summaryData: summaryDataSchema,
  skillId: z.string().optional(),
  style: z.string().optional(),
})

/* ---------- Documents ---------- */

const documentSectionSchema = z.object({
  title: z.string(),
  content: z.string(),
  isNumericData: z.boolean(),
  isList: z.boolean(),
})

const documentAnalyzeResSchema = z.object({
  summary: z.array(z.string()),
  keyPoints: z.array(z.string()),
  documentSections: z.array(documentSectionSchema),
  tables: z.array(z.array(z.array(z.string()))),
  confidence: z.number(),
})

// documentToOutline 请求中 analysis 字段的宽松 schema
// （前端传来的 analysis 数据来自 LLM 解析结果，需兼容 transform 后的格式）
const documentSectionRelaxedSchema = z.object({
  title: z.string(),
  content: z.string(),
  isNumericData: z.boolean(),
  isList: z.boolean(),
})

const documentAnalyzeResRelaxedSchema = z.object({
  summary: z.array(z.string()),
  keyPoints: z.array(z.string()),
  documentSections: z.array(documentSectionRelaxedSchema),
  tables: z.array(z.array(z.array(z.string()))),
  confidence: z.number(),
})

export const documentToOutlineSchema = z.object({
  analysis: documentAnalyzeResRelaxedSchema,
  config: z
    .object({
      audience: z.string().optional(),
      duration: z.string().optional(),
      style: z.string().optional(),
      skillId: z.string().optional(),
    })
    .optional(),
})

/* ---------- Rich Content Config Schemas ---------- */

export const chartConfigSchema = z.object({
  type: z.enum(['bar', 'line', 'pie', 'radar', 'funnel']),
  title: z.string().optional(),
  data: z.array(z.object({
    name: z.string(),
    value: z.number(),
  })),
  xLabel: z.string().optional(),
  yLabel: z.string().optional(),
})

export const imageConfigSchema = z.object({
  description: z.string(),
  searchKeywords: z.array(z.string()),
  position: z.enum(['left', 'right', 'background', 'center']),
})

/* ---------- LLM Response Schemas (for chatJSON validation) ---------- */

// LLM 响应 schema（宽松版，处理 LLM 输出不确定性）
const documentSectionLLMSchema = z.object({
  title: z.string().default(''),
  content: z.string().default(''),
  isNumericData: z.union([z.boolean(), z.string(), z.null(), z.undefined()]).optional().transform(v => v === true || v === 'true').default(false),
  isList: z.union([z.boolean(), z.string(), z.null(), z.undefined()]).optional().transform(v => v === true || v === 'true').default(false),
})

export const documentAnalyzeResLLMSchema = z.object({
  summary: z.array(z.string()).default([]),
  keyPoints: z.array(z.string()).default([]),
  documentSections: z.array(documentSectionLLMSchema).default([]),
  tables: z.array(z.array(z.array(z.union([z.string(), z.number(), z.null(), z.undefined()]).transform(v => v == null ? '' : String(v))))).default([]),
  confidence: z.union([z.number(), z.string(), z.null(), z.undefined()]).transform(v => {
    if (v == null) return 80
    if (typeof v === 'string') return Number(v) || 80
    return v
  }).default(80),
})

// 宽松版 slideItem，兼容 LLM 返回的不规范数据
const slideItemLLMSchema = z.object({
  id: z.string().default(''),
  title: z.string().default(''),
  type: z.union([z.enum(['title', 'content', 'data', 'summary', 'transition', 'image']), z.string()])
    .default('content')
    .transform(v => {
      const valid = ['title', 'content', 'data', 'summary', 'transition', 'image']
      return valid.includes(v) ? v as 'title' | 'content' | 'data' | 'summary' | 'transition' | 'image' : 'content'
    }),
  points: z.union([z.array(z.string()), z.string()])
    .default([])
    .transform(v => typeof v === 'string' ? v.split(/[,，、\n]/).map(s => s.trim()).filter(Boolean) : v),
  notes: z.string().default(''),
  duration: z.union([z.number(), z.string()])
    .default(60)
    .transform(v => typeof v === 'string' ? parseInt(v) || 60 : v),
  chart: z.union([chartConfigSchema, z.null()]).optional().transform(v => v === null ? undefined : v),
  image: z.union([imageConfigSchema, z.null()]).optional().transform(v => v === null ? undefined : v),
  tableData: z.array(z.array(z.string())).optional(),
  speakerNote: z.string().optional(),
  contentDensity: z.enum(['low', 'medium', 'high']).optional(),
})

const sectionLLMSchema = z.object({
  id: z.string().default(''),
  title: z.string().default(''),
  expanded: z.union([z.boolean(), z.string()])
    .transform(v => v === true || v === 'true')
    .default(true),
  slides: z.array(slideItemLLMSchema).default([]),
})

/* ---------- Dual-Agent Outline Schemas ---------- */

const outlineSkeletonSlideSchema = z.object({
  title: z.string().default(''),
  type: z.union([z.enum(['title', 'content', 'data', 'summary', 'transition', 'image']), z.string()])
    .default('content')
    .transform(v => {
      const valid = ['title', 'content', 'data', 'summary', 'transition', 'image']
      return valid.includes(v) ? v as 'title' | 'content' | 'data' | 'summary' | 'transition' | 'image' : 'content'
    }),
  brief: z.string().default(''),
})

const outlineSkeletonSectionSchema = z.object({
  title: z.string().default(''),
  arc_stage: z.union([z.enum(['opening', 'background', 'core', 'tension', 'vision', 'closing']), z.string()])
    .default('core')
    .transform(v => {
      const valid = ['opening', 'background', 'core', 'tension', 'vision', 'closing']
      return valid.includes(v) ? v as 'opening' | 'background' | 'core' | 'tension' | 'vision' | 'closing' : 'core'
    }),
  slides: z.array(outlineSkeletonSlideSchema).default([]),
})

export const outlineSkeletonSchema = z.object({
  sections: z.array(outlineSkeletonSectionSchema).default([]),
  metadata: z.object({
    totalSlides: z.union([z.number(), z.string()]).default(0).transform(v => typeof v === 'string' ? parseInt(v) || 0 : v),
    estimatedDuration: z.union([z.number(), z.string()]).default(0).transform(v => typeof v === 'string' ? parseInt(v) || 0 : v),
    narrativeFlow: z.string().default(''),
  }).default({ totalSlides: 0, estimatedDuration: 0, narrativeFlow: '' }),
})

export const slideWriteResultSchema = z.object({
  slides: z.array(slideItemLLMSchema).default([]),
})

// 宽松版大纲生成响应 Schema
export const outlineGenerateResLLMSchema = z.object({
  sections: z.array(sectionLLMSchema).default([]),
  metadata: z.object({
    totalSlides: z.union([z.number(), z.string()]).transform(v => typeof v === 'string' ? parseInt(v) || 0 : v).default(0),
    estimatedDuration: z.union([z.number(), z.string()]).transform(v => typeof v === 'string' ? parseInt(v) || 0 : v).default(0),
    confidenceScore: z.union([z.number(), z.string()]).transform(v => typeof v === 'string' ? Number(v) || 80 : v).default(80),
  }).default({ totalSlides: 0, estimatedDuration: 0, confidenceScore: 80 }),
})

// 宽松版文档转大纲响应 Schema
export const documentToOutlineResLLMSchema = z.object({
  sections: z.array(sectionLLMSchema).default([]),
  summaryData: z.object({
    theme: z.string().default(''),
    audience: z.string().default(''),
    duration: z.string().default(''),
    keyPoints: z.array(z.string()).default([]),
    style: z.string().default(''),
  }).default({ theme: '', audience: '', duration: '', keyPoints: [], style: '' }),
})

const slideItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(['title', 'content', 'data', 'summary', 'transition', 'image']),
  points: z.array(z.string()),
  notes: z.string(),
  duration: z.number(),
  chart: chartConfigSchema.optional(),
  image: imageConfigSchema.optional(),
  tableData: z.array(z.array(z.string())).optional(),
  speakerNote: z.string().optional(),
  contentDensity: z.enum(['low', 'medium', 'high']).optional(),
})

const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  expanded: z.boolean(),
  slides: z.array(slideItemSchema),
})

export const guidedNextStepResSchema = z.object({
  content: z.string(),
  options: z.array(z.string()).optional(),
  summaryUpdate: summaryDataSchema.partial(),
  canAdvance: z.boolean(),
})

export const outlineGenerateResSchema = z.object({
  sections: z.array(sectionSchema),
  metadata: z.object({
    totalSlides: z.number(),
    estimatedDuration: z.number(),
    confidenceScore: z.number(),
  }),
})


export const documentToOutlineResSchema = z.object({
  sections: z.array(sectionSchema),
  summaryData: summaryDataSchema,
})

/* ---------- Outline Refine ---------- */

export const outlineRefineSchema = z.object({
  sections: z.array(sectionSchema).min(1, '\u81f3\u5c11\u9700\u8981\u4e00\u4e2a\u7ae0\u8282'),
  instruction: z.string().min(1, '\u4f18\u5316\u6307\u4ee4\u4e0d\u80fd\u4e3a\u7a7a').max(500, '\u6307\u4ee4\u8fc7\u957f'),
})

export const outlineRefineResSchema = z.object({
  sections: z.array(sectionSchema),
  changesSummary: z.string(),
})

export const speakerNotesSchema = z.object({
  sections: z.array(sectionSchema).min(1, '至少需要一个章节'),
  summaryData: summaryDataSchema,
})

/* ---------- Export ---------- */

const themeConfigSchema = z.object({
  id: z.string(),
  name: z.string(),
  primary: z.string(),
  bg: z.string(),
  text: z.string(),
  fontHeading: z.string().optional(),
  fontBody: z.string().optional(),
  accent: z.string().optional(),
})

export const exportSchema = z.object({
  format: z.enum(['html', 'pdf', 'pptx', 'png']),
  sections: z.array(sectionSchema).min(1, '\u81f3\u5c11\u9700\u8981\u4e00\u4e2a\u7ae0\u8282'),
  theme: themeConfigSchema,
  templateId: z.string().optional(),
  title: z.string().max(200).optional(),
})
