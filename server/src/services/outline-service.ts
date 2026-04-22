import { getLLMProvider } from './llm/openai.js'
import { loadPrompt } from './llm/load-prompt.js'
import { outlineGenerateResSchema, outlineRefineResSchema } from '../shared/schemas.js'
import type {
  OutlineGenerateReq,
  OutlineGenerateRes,
  OutlineRefineReq,
  OutlineRefineRes,
} from '../shared/types.js'

export async function handleOutlineGenerate(
  req: OutlineGenerateReq,
): Promise<OutlineGenerateRes> {
  const llm = getLLMProvider()

  const systemPrompt = loadPrompt('outline-generate', {
    summaryData: JSON.stringify(req.summaryData, null, 2),
    style: req.style ?? req.summaryData.style ?? '专业商务',
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    {
      role: 'user' as const,
      content: `请根据以上信息生成PPT大纲。演示主题：${req.summaryData.theme ?? '未指定'}`,
    },
  ]

  const result = await llm.chatJSON(messages, outlineGenerateResSchema, {
    maxTokens: 4000,
  })

  // Post-process: ensure IDs are unique and metadata is accurate
  let slideCounter = 0
  let totalDuration = 0
  result.sections = result.sections.map((section, si) => ({
    ...section,
    id: section.id || `s${si + 1}`,
    slides: section.slides.map((slide) => {
      slideCounter++
      totalDuration += slide.duration
      return {
        ...slide,
        id: slide.id || `sl${slideCounter}`,
      }
    }),
  }))

  result.metadata.totalSlides = slideCounter
  result.metadata.estimatedDuration = totalDuration

  return result
}

export async function handleOutlineRefine(
  req: OutlineRefineReq,
): Promise<OutlineRefineRes> {
  const llm = getLLMProvider()

  const systemPrompt = loadPrompt('outline-refine', {
    currentOutline: JSON.stringify(req.sections, null, 2),
    instruction: req.instruction,
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    {
      role: 'user' as const,
      content: '\u8bf7\u6839\u636e\u4ee5\u4e0a\u6307\u4ee4\u4f18\u5316PPT\u5927\u7eb2\u3002',
    },
  ]

  const result = await llm.chatJSON(messages, outlineRefineResSchema, {
    maxTokens: 4000,
    temperature: 0.5,
  })

  // Post-process: ensure IDs are unique
  let slideCounter = 0
  result.sections = result.sections.map((section, si) => ({
    ...section,
    id: section.id || `s${si + 1}`,
    expanded: true,
    slides: section.slides.map((slide) => {
      slideCounter++
      return {
        ...slide,
        id: slide.id || `sl${slideCounter}`,
      }
    }),
  }))

  return result
}
