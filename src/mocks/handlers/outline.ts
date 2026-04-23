/**
 * MSW handler — Outline generation & refinement
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_OUTLINE_GENERATE, EP_OUTLINE_GENERATE_STREAM, EP_OUTLINE_REFINE, EP_OUTLINE_EDIT } from '@/api/endpoints'
import type {
  OutlineGenerateReq, OutlineGenerateRes,
  OutlineRefineReq, OutlineRefineRes,
  OutlineEditReq, OutlineEditRes,
  ApiOk,
} from '@/api/types'
import { createMockSections } from '../data/factories'

  /** Shared logic: build mock sections & metadata from the request body */
  async function buildOutlineResponse(request: Request) {
    const body = (await request.json()) as OutlineGenerateReq
    const sections = createMockSections(body.summaryData)
    const totalSlides = sections.reduce((acc, s) => acc + s.slides.length, 0)
    const estimatedDuration = sections.reduce(
      (acc, s) => acc + s.slides.reduce((a, sl) => a + sl.duration, 0),
      0,
    )
    const metadata = { totalSlides, estimatedDuration, confidenceScore: 82 }
    return { sections, metadata }
  }

  /** Encode an SSE data frame */
  function sseFrame(data: unknown): string {
    return `data: ${JSON.stringify(data)}\n\n`
  }

export const outlineHandlers = [
  http.post(EP_OUTLINE_GENERATE, async ({ request }) => {
    await delay(800 + Math.random() * 700) // simulate LLM latency
    const { sections, metadata } = await buildOutlineResponse(request)

    return HttpResponse.json<ApiOk<OutlineGenerateRes>>({
      ok: true,
      data: { sections, metadata },
    })
  }),

  http.post(EP_OUTLINE_GENERATE_STREAM, async ({ request }) => {
    const { sections, metadata } = await buildOutlineResponse(request)
    const result: OutlineGenerateRes = { sections, metadata }

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        // progress events
        await delay(300)
        controller.enqueue(encoder.encode(sseFrame({ type: 'progress', message: '正在规划大纲结构...' })))
        await delay(400)
        controller.enqueue(encoder.encode(sseFrame({ type: 'progress', message: '正在生成大纲内容...' })))
        await delay(300)
        // final result
        controller.enqueue(encoder.encode(sseFrame({ type: 'done', result })))
        controller.close()
      },
    })

    return new HttpResponse(stream, {
      headers: { 'Content-Type': 'text/event-stream' },
    })
  }),

  http.post(EP_OUTLINE_REFINE, async ({ request }) => {
    await delay(600 + Math.random() * 400)

    const body = (await request.json()) as OutlineRefineReq
    // Mock: return sections unchanged with a summary
    return HttpResponse.json<ApiOk<OutlineRefineRes>>({
      ok: true,
      data: {
        sections: body.sections,
        changesSummary: `已根据指令「${body.instruction}」进行调整（Mock 模式，实际不修改）`,
      },
    })
  }),

  http.post(EP_OUTLINE_EDIT, async ({ request }) => {
    await delay(600 + Math.random() * 400)

    const body = (await request.json()) as OutlineEditReq
    return HttpResponse.json<ApiOk<OutlineEditRes>>({
      ok: true,
      data: {
        interpretation: `已理解指令：${body.editInstruction}（Mock 模式）`,
        changes: ['Mock：根据指令进行了模拟修改'],
        sections: body.sections,
      },
    })
  }),
]
