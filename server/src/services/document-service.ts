import { getLLMProvider } from './llm/openai.js'
import { loadPrompt } from './llm/load-prompt.js'
import {
  documentAnalyzeResLLMSchema,
  documentToOutlineResLLMSchema,
} from '../shared/schemas.js'
import type {
  DocumentAnalyzeRes,
  DocumentToOutlineReq,
  DocumentToOutlineRes,
} from '../shared/types.js'
import { parseDocument } from '../parsers/index.js'

/** Rough token estimate: ~1 token per 2 Chinese chars, ~1 token per 4 English chars */
function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length
  const rest = text.length - cjk
  return Math.ceil(cjk / 2 + rest / 4)
}

function truncateToTokenLimit(text: string, maxTokens = 8000): string {
  const estimated = estimateTokens(text)
  if (estimated <= maxTokens) return text
  // Rough truncation — keep proportional amount
  const ratio = maxTokens / estimated
  const cutLen = Math.floor(text.length * ratio)
  console.warn(`[document-service] Truncating document from ~${estimated} to ~${maxTokens} tokens`)
  return text.slice(0, cutLen) + '\n\n[...文档内容已截断...]'
}

export async function handleDocumentAnalyze(
  fileBuffer: Buffer,
  originalName: string,
): Promise<DocumentAnalyzeRes> {
  console.time('[doc-analyze] total')

  console.time('[doc-analyze] parse')
  const text = await parseDocument(fileBuffer, originalName)
  const truncated = truncateToTokenLimit(text)
  console.timeEnd('[doc-analyze] parse')

  console.log(`[document-service] 解析文档: ${originalName}, 原始长度: ${text.length}, 截断后: ${truncated.length}`)

  const llm = getLLMProvider()
  const systemPrompt = loadPrompt('document-analyze', {
    documentText: truncated,
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: '请分析以上文档内容。' },
  ]

  try {
    console.time('[doc-analyze] llm')
    const result = await llm.chatJSON(messages, documentAnalyzeResLLMSchema, {
      maxTokens: 4000,
    })
    console.timeEnd('[doc-analyze] llm')
    // Schema transform/default 保证运行时输出符合 DocumentAnalyzeRes，
    // 但 TypeScript 无法从 .default()/.transform() 推断出精确输出类型，需断言
    console.timeEnd('[doc-analyze] total')
    return result as unknown as DocumentAnalyzeRes
  } catch (err) {
    console.timeEnd('[doc-analyze] llm')
    console.timeEnd('[doc-analyze] total')
    console.error(`[document-service] LLM分析失败, 文件: ${originalName}, prompt长度: ${systemPrompt.length}`, err)
    throw err
  }
}

export async function handleDocumentToOutline(
  req: DocumentToOutlineReq,
): Promise<DocumentToOutlineRes> {
  const llm = getLLMProvider()

  const systemPrompt = loadPrompt('document-to-outline', {
    analysis: JSON.stringify(req.analysis, null, 2),
    audience: req.config?.audience ?? '通用受众',
    duration: req.config?.duration ?? '10分钟',
    style: req.config?.style ?? '专业商务',
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: '请基于文档分析结果生成PPT大纲。' },
  ]

  const result = await llm.chatJSON(messages, documentToOutlineResLLMSchema, {
    maxTokens: 4000,
  }) as unknown as DocumentToOutlineRes

  // Post-process IDs
  let slideCounter = 0
  result.sections = result.sections.map((section, si) => ({
    ...section,
    id: section.id || `s${si + 1}`,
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
