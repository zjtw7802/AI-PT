import { getLLMProvider } from './llm/openai.js'
import { loadPrompt } from './llm/load-prompt.js'
import { outlineSkeletonSchema, slideWriteResultSchema, outlineRefineResSchema, outlineEditResSchema } from '../shared/schemas.js'
import type {
  OutlineGenerateReq,
  OutlineGenerateRes,
  OutlineRefineReq,
  OutlineRefineRes,
  OutlineEditReq,
  OutlineEditRes,
  Section,
  SummaryData,
} from '../shared/types.js'
import type { z } from 'zod'
import type { ImageConfig, SlideItem } from '../shared/types.js'

/** 兜底：确保 content/summary 类型的 slide 有 image 字段 */
function ensureImageField(slide: SlideItem): SlideItem {
  if (slide.image) return slide // 已有 image，不处理

  // 只为 content 和 summary 类型添加默认 image
  if (slide.type === 'content' || slide.type === 'summary') {
    // 从标题中提取关键词作为搜索词
    const titleWords = slide.title.replace(/[：:，,。.！!？?]/g, ' ').trim()
    return {
      ...slide,
      image: {
        description: slide.title,
        searchKeywords: [titleWords, 'business', 'professional'],
        position: 'right' as const,
      } satisfies ImageConfig,
    }
  }

  return slide
}

/** 统计 slides 中含 image 字段的数量，用于诊断日志 */
function logImageCoverage(slides: SlideItem[], label: string): void {
  const slidesWithImage = slides.filter(s => s.image).length
  const totalSlides = slides.length
  console.log(`[OutlineGen] ${label}: ${slidesWithImage}/${totalSlides} slides with image field`)
}

// 阶段1：Planner - 生成大纲骨架
async function planOutlineStructure(
  summaryData: OutlineGenerateReq['summaryData'],
  style: string,
  skillContent?: string,
): Promise<z.infer<typeof outlineSkeletonSchema>> {
  const llm = getLLMProvider()

  const systemPrompt = loadPrompt('outline-plan', {
    theme: summaryData.theme ?? '未指定',
    audience: summaryData.audience ?? '未指定',
    duration: summaryData.duration ?? '未指定',
    keyPoints: (summaryData.keyPoints ?? []).join('、'),
    style: style ?? '专业商务',
    additionalInfo: (summaryData.additionalInfo ?? []).join('\n'),
    skillPrompt: skillContent || '',
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    {
      role: 'user' as const,
      content: `请为"${summaryData.theme ?? '未指定主题'}"设计PPT结构。`,
    },
  ]

  const result = await llm.chatJSON(messages, outlineSkeletonSchema, {
    maxTokens: 4000,
    temperature: 0.3,
  })

  return result as z.infer<typeof outlineSkeletonSchema>
}

// 阶段2：Writer - 逐章节生成详细内容
async function writeSlideContent(
  skeleton: z.infer<typeof outlineSkeletonSchema>,
  summaryData: OutlineGenerateReq['summaryData'],
  style: string,
): Promise<Section[]> {
  const llm = getLLMProvider()
  const sections: Section[] = []

  for (let si = 0; si < skeleton.sections.length; si++) {
    const sectionSkeleton = skeleton.sections[si]

    const systemPrompt = loadPrompt('slide-write', {
      sectionData: JSON.stringify(sectionSkeleton, null, 2),
      summaryData: JSON.stringify(summaryData, null, 2),
      style: style ?? '专业商务',
    })

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      {
        role: 'user' as const,
        content: `请撰写"${sectionSkeleton.title}"章节的内容。`,
      },
    ]

    const maxRetries = 2
    let attempt = 0

    while (attempt < maxRetries) {
      try {
        attempt++
        const result = await llm.chatJSON(messages, slideWriteResultSchema, {
          maxTokens: 4000,
          temperature: 0.4,
        })

        const sectionSlides = (result.slides || []).map((slide, sli) => ({
          ...slide,
          id: slide.id || `sl${si + 1}-${sli + 1}`,
        })) as Section['slides']

        // 诊断日志：Writer 返回的 image 字段覆盖率
        logImageCoverage(sectionSlides, `Writer Section ${si + 1}`)

        // 兜底：确保 content/summary 类型 slide 有 image 字段
        const slidesWithImage = sectionSlides.map(ensureImageField)

        sections.push({
          id: `s${si + 1}`,
          title: sectionSkeleton.title,
          expanded: true,
          slides: slidesWithImage,
          arcStage: sectionSkeleton.arc_stage,
        })
        console.log(`[OutlineGen] Section ${si + 1}/${skeleton.sections.length} done, ${slidesWithImage.length} slides`)
        break // success, exit retry loop
      } catch (err) {
        console.warn(`[OutlineGen] Section ${si + 1} attempt ${attempt} failed:`, err instanceof Error ? err.message : err)
        if (attempt >= maxRetries) throw err
        await new Promise(r => setTimeout(r, 1000 * attempt))
      }
    }
  }

  return sections
}

export async function handleOutlineGenerate(
  req: OutlineGenerateReq,
): Promise<OutlineGenerateRes> {
  const startTime = Date.now()
  const style = req.style ?? req.summaryData.style ?? '专业商务'

  try {
    console.log(`[OutlineGen] Started — theme: "${req.summaryData.theme ?? '未指定'}"`)

    const plannerStart = Date.now()
    const skeleton = await planOutlineStructure(req.summaryData, style, req.skillContent)
    console.log(`[OutlineGen] Planner done — ${Date.now() - plannerStart}ms, ${skeleton.sections.length} sections`)

    const writerStart = Date.now()
    const sections = await writeSlideContent(skeleton, req.summaryData, style)
    const totalSlides = sections.reduce((acc, s) => acc + s.slides.length, 0)
    console.log(`[OutlineGen] Writer done — ${Date.now() - writerStart}ms, ${totalSlides} slides total`)

    // Post-process: ensure IDs are unique and metadata is accurate
    let slideCounter = 0
    let totalDuration = 0
    const processedSections = sections.map((section, si) => ({
      ...section,
      id: section.id || `s${si + 1}`,
      slides: section.slides.map((slide) => {
        slideCounter++
        totalDuration += slide.duration
        return ensureImageField({
          ...slide,
          id: slide.id || `sl${slideCounter}`,
        })
      }),
    }))

    // 诊断日志：最终输出的 image 字段覆盖率
    const allSlides = processedSections.flatMap(s => s.slides)
    logImageCoverage(allSlides, 'Final output')
    
    console.log(`[OutlineGen] Completed — ${Date.now() - startTime}ms total, ${slideCounter} slides`)

    return {
      sections: processedSections,
      metadata: {
        totalSlides: slideCounter,
        estimatedDuration: totalDuration,
        confidenceScore: 85,
      },
    }
  } catch (err) {
    console.error(`[OutlineGen] Failed — ${Date.now() - startTime}ms, error:`, err instanceof Error ? err.message : err)
    throw err
  }
}

/* ========== Speaker Notes Generation ========== */

const SPEAKER_NOTE_BATCH_SIZE = 5
const NOTE_START_MARKER = '---NOTE_START---'
const NOTE_END_MARKER = '---NOTE_END---'

interface FlatSlide {
  sectionIndex: number
  slideIndexInSection: number
  globalIndex: number
  sectionTitle: string
  slide: Section['slides'][number]
  arcStage?: string
}

/**
 * 将 sections 扁平化为 slide 列表，保留定位信息
 */
function flattenSlides(sections: Section[]): FlatSlide[] {
  const result: FlatSlide[] = []
  let globalIndex = 0
  for (let si = 0; si < sections.length; si++) {
    for (let sli = 0; sli < sections[si].slides.length; sli++) {
      globalIndex++
      result.push({
        sectionIndex: si,
        slideIndexInSection: sli,
        globalIndex,
        sectionTitle: sections[si].title,
        slide: sections[si].slides[sli],
        arcStage: sections[si].arcStage,
      })
    }
  }
  return result
}

/**
 * 为一批 slide 构建 LLM 输入的页面信息文本
 */
function buildSlidesInfo(batch: FlatSlide[]): string {
  return batch
    .map((item) => {
      const hasChart = item.slide.chart ? '（含图表）' : ''
      const hasTable = item.slide.tableData ? '（含表格）' : ''
      return [
        `[第${item.globalIndex}页]`,
        `- 标题：${item.slide.title}`,
        `- 类型：${item.slide.type}${hasChart}${hasTable}`,
        `- 要点：${item.slide.points.join('、')}`,
        `- 所属章节：${item.sectionTitle}`,
        `- 叙事阶段：${item.arcStage || '未标注'}`,
      ].join('\n')
    })
    .join('\n\n')
}

/**
 * 从 LLM 响应中解析出每页的演讲备注
 */
function parseNotesFromResponse(raw: string, expectedCount: number): string[] {
  const notes: string[] = []
  const regex = /---NOTE_START---\s*([\s\S]*?)\s*---NOTE_END---/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(raw)) !== null) {
    notes.push(match[1].trim())
  }

  // 如果解析数量不匹配，回退到按分隔符切割
  if (notes.length !== expectedCount) {
    console.warn(
      `[SpeakerNotes] 解析到 ${notes.length} 条备注，期望 ${expectedCount} 条，尝试回退解析`,
    )
    const fallbackNotes: string[] = []
    // 按 ---NOTE_START--- 分割，取每段到 ---NOTE_END--- 之间的内容
    const parts = raw.split(NOTE_START_MARKER).slice(1)
    for (const part of parts) {
      const endIdx = part.indexOf(NOTE_END_MARKER)
      const content = endIdx >= 0 ? part.slice(0, endIdx).trim() : part.trim()
      if (content) fallbackNotes.push(content)
    }
    if (fallbackNotes.length === expectedCount) {
      return fallbackNotes
    }

    // 最终回退：如果仍不匹配，将整段响应分配给第一个 slide
    console.warn(
      `[SpeakerNotes] 回退解析仍不匹配（${fallbackNotes.length} 条），将整段响应分配给各 slide`,
    )
    if (fallbackNotes.length > 0 && fallbackNotes.length <= expectedCount) {
      // 补齐不足的
      while (fallbackNotes.length < expectedCount) {
        fallbackNotes.push('')
      }
      return fallbackNotes.slice(0, expectedCount)
    }

    // 完全无法解析时，整段文本作为每个slide的备注（降级策略）
    const lines = raw.split('\n').filter((l) => l.trim())
    const perNote = Math.ceil(lines.length / expectedCount)
    for (let i = 0; i < expectedCount; i++) {
      const chunk = lines.slice(i * perNote, (i + 1) * perNote).join('\n').trim()
      fallbackNotes.push(chunk || '')
    }
    return fallbackNotes
  }

  return notes
}

/**
 * 为已有大纲的所有 slide 生成演讲备注
 * 可在大纲生成后独立调用
 *
 * 批量策略：每 SPEAKER_NOTE_BATCH_SIZE 页 slide 合并为一次 LLM 调用，
 * 减少大幻灯片数（>15页）时的 API 调用次数
 */
export async function handleGenerateSpeakerNotes(
  sections: Section[],
  summaryData: SummaryData,
): Promise<Section[]> {
  const llm = getLLMProvider()

  const flatSlides = flattenSlides(sections)
  const totalSlides = flatSlides.length

  if (totalSlides === 0) {
    return sections
  }

  // 按 batch 分组
  const batches: FlatSlide[][] = []
  for (let i = 0; i < flatSlides.length; i += SPEAKER_NOTE_BATCH_SIZE) {
    batches.push(flatSlides.slice(i, i + SPEAKER_NOTE_BATCH_SIZE))
  }

  // 存储每个 flatSlide 的 globalIndex -> speakerNote
  const noteMap = new Map<number, string>()

  // 逐批处理（避免并发触发频率限制）
  for (let bi = 0; bi < batches.length; bi++) {
    const batch = batches[bi]
    const slidesInfo = buildSlidesInfo(batch)

    const systemPrompt = loadPrompt('speaker-notes', {
      theme: summaryData.theme ?? '未指定',
      audience: summaryData.audience ?? '通用受众',
      duration: summaryData.duration ?? '未指定',
      style: summaryData.style ?? '专业商务',
      totalSlides: String(totalSlides),
      slidesInfo,
    })

    const messages = [
      { role: 'system' as const, content: systemPrompt },
      {
        role: 'user' as const,
        content: `请为以上 ${batch.length} 个页面生成演讲备注。`,
      },
    ]

    console.log(
      `[SpeakerNotes] 批次 ${bi + 1}/${batches.length}，包含 ${batch.length} 页 slide`,
    )

    const raw = await llm.chat(messages, {
      maxTokens: 2000,
      temperature: 0.7,
    })

    const notes = parseNotesFromResponse(raw, batch.length)

    for (let i = 0; i < batch.length; i++) {
      noteMap.set(batch[i].globalIndex, notes[i] ?? '')
    }
  }

  // 将 speakerNote 回写到 sections
  return sections.map((section, si) => ({
    ...section,
    slides: section.slides.map((slide, sli) => {
      const globalIndex = flatSlides.find(
        (f) => f.sectionIndex === si && f.slideIndexInSection === sli,
      )?.globalIndex
      const speakerNote = globalIndex != null ? noteMap.get(globalIndex) : undefined
      return {
        ...slide,
        speakerNote: speakerNote || undefined,
      }
    }),
  }))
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

  // Post-process: ensure IDs are unique and image fields exist
  let slideCounter = 0
  result.sections = result.sections.map((section, si) => ({
    ...section,
    id: section.id || `s${si + 1}`,
    expanded: true,
    slides: section.slides.map((slide) => {
      slideCounter++
      return ensureImageField({
        ...slide,
        id: slide.id || `sl${slideCounter}`,
      })
    }),
  }))

  // 诊断日志
  const allRefineSlides = result.sections.flatMap(s => s.slides)
  logImageCoverage(allRefineSlides, 'Refine output')

  return result
}

/* ========== Outline Edit ========== */

/**
 * 将 sections 序列化为精简 JSON，去掉 expanded 等 UI 字段以节省 token
 */
function serializeSectionsForEdit(sections: Section[]): string {
  return JSON.stringify(
    sections.map((section) => ({
      id: section.id,
      title: section.title,
      slides: section.slides.map((slide) => ({
        id: slide.id,
        title: slide.title,
        type: slide.type,
        points: slide.points,
        notes: slide.notes,
        duration: slide.duration,
        chart: slide.chart,
        image: slide.image,
        tableData: slide.tableData,
        speakerNote: slide.speakerNote,
        contentDensity: slide.contentDensity,
      })),
    })),
    null,
    2,
  )
}

export async function handleOutlineEdit(
  req: OutlineEditReq,
): Promise<OutlineEditRes> {
  const llm = getLLMProvider()

  const originalSlideIds = new Set(
    req.sections.flatMap((s) => s.slides.map((sl) => sl.id)),
  )

  const systemPrompt = loadPrompt('outline-edit', {
    currentOutline: serializeSectionsForEdit(req.sections),
    editInstruction: req.editInstruction,
  })

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    {
      role: 'user' as const,
      content: '请根据以上指令修改PPT大纲。',
    },
  ]

  const result = await llm.chatJSON(messages, outlineEditResSchema, {
    maxTokens: 4000,
    temperature: 0.3,
  })

  // Post-process: preserve original IDs for unchanged slides, assign new IDs for new slides, ensure image fields
  let slideCounter = 0
  result.sections = result.sections.map((section, si) => ({
    ...section,
    id: section.id || `s${si + 1}`,
    expanded: true,
    slides: section.slides.map((slide) => {
      slideCounter++
      // 如果 LLM 保留了原始 id，则保留；否则如果是新 slide 则生成新 id
      const id = slide.id && originalSlideIds.has(slide.id) ? slide.id : `sl-${Date.now()}-${slideCounter}`
      return ensureImageField({
        ...slide,
        id,
      })
    }),
  }))

  // 诊断日志
  const allEditSlides = result.sections.flatMap(s => s.slides)
  logImageCoverage(allEditSlides, 'Edit output')

  return result
}
