/**
 * MSW handler — Document upload & parsing
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_DOC_ANALYZE, EP_DOC_TO_OUTLINE } from '@/api/endpoints'
import type {
  DocumentAnalyzeRes, DocumentToOutlineReq, DocumentToOutlineRes,
  ApiOk,
} from '@/api/types'
import { createMockDocumentAnalysis, createMockSections } from '../data/factories'

export const documentHandlers = [
  http.post(EP_DOC_ANALYZE, async () => {
    // Simulate multi-phase parsing
    await delay(1500 + Math.random() * 1000)

    return HttpResponse.json<ApiOk<DocumentAnalyzeRes>>({
      ok: true,
      data: createMockDocumentAnalysis(),
    })
  }),

  http.post(EP_DOC_TO_OUTLINE, async ({ request }) => {
    await delay(800 + Math.random() * 600)

    const body = (await request.json()) as DocumentToOutlineReq
    const sections = createMockSections()

    return HttpResponse.json<ApiOk<DocumentToOutlineRes>>({
      ok: true,
      data: {
        sections,
        summaryData: {
          theme: '文档分析生成',
          audience: body.config?.audience,
          duration: body.config?.duration,
          style: body.config?.style,
        },
      },
    })
  }),
]
