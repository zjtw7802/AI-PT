/**
 * MSW handler — Outline generation & refinement
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_OUTLINE_GENERATE, EP_OUTLINE_REFINE } from '@/api/endpoints'
import type {
  OutlineGenerateReq, OutlineGenerateRes,
  OutlineRefineReq, OutlineRefineRes,
  ApiOk,
} from '@/api/types'
import { createMockSections } from '../data/factories'

export const outlineHandlers = [
  http.post(EP_OUTLINE_GENERATE, async ({ request }) => {
    await delay(800 + Math.random() * 700) // simulate LLM latency

    const body = (await request.json()) as OutlineGenerateReq
    const sections = createMockSections(body.summaryData)
    const totalSlides = sections.reduce((acc, s) => acc + s.slides.length, 0)
    const estimatedDuration = sections.reduce(
      (acc, s) => acc + s.slides.reduce((a, sl) => a + sl.duration, 0),
      0,
    )

    return HttpResponse.json<ApiOk<OutlineGenerateRes>>({
      ok: true,
      data: {
        sections,
        metadata: {
          totalSlides,
          estimatedDuration,
          confidenceScore: 82,
        },
      },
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
]
