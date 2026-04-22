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

export const documentToOutlineSchema = z.object({
  analysis: documentAnalyzeResSchema,
  config: z
    .object({
      audience: z.string().optional(),
      duration: z.string().optional(),
      style: z.string().optional(),
      skillId: z.string().optional(),
    })
    .optional(),
})

/* ---------- LLM Response Schemas (for chatJSON validation) ---------- */

const slideItemSchema = z.object({
  id: z.string(),
  title: z.string(),
  type: z.enum(['title', 'content', 'data', 'summary', 'transition', 'image']),
  points: z.array(z.string()),
  notes: z.string(),
  duration: z.number(),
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

export const documentAnalyzeResLLMSchema = documentAnalyzeResSchema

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
