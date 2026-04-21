/**
 * MSW handler — PPT Analysis & Optimization (Beautify)
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_PPT_ANALYZE, EP_PPT_OPTIMIZE } from '@/api/endpoints'
import type { PptAnalyzeRes, PptOptimizeRes, ApiOk } from '@/api/types'
import { createMockDiagnostics } from '../data/factories'

export const beautifyHandlers = [
  http.post(EP_PPT_ANALYZE, async () => {
    // Simulate heavy server-side analysis
    await delay(2000 + Math.random() * 1500)

    const diagnostics = createMockDiagnostics()
    const overallScore = Math.round(
      diagnostics.reduce((acc, d) => acc + d.score, 0) / diagnostics.length,
    )

    return HttpResponse.json<ApiOk<PptAnalyzeRes>>({
      ok: true,
      data: {
        diagnostics,
        overallScore,
        metadata: {
          colors: [
            { name: 'Primary', hex: '#4472C4', usage: 'primary' },
            { name: 'Accent', hex: '#ED7D31', usage: 'accent' },
          ],
          fonts: [
            { name: '微软雅黑', usage: 'heading' },
            { name: '宋体', usage: 'body' },
          ],
          layouts: [
            { name: '标题幻灯片', type: 'title' },
            { name: '内容', type: 'content' },
          ],
          masterCount: 1,
          slideCount: 12,
          themeName: 'Office 主题',
        },
      },
    })
  }),

  http.post(EP_PPT_OPTIMIZE, async () => {
    await delay(3000 + Math.random() * 2000) // heavy processing

    const before = createMockDiagnostics()
    const after = before.map(d => ({ ...d, score: d.afterScore }))

    return HttpResponse.json<ApiOk<PptOptimizeRes>>({
      ok: true,
      data: {
        downloadUrl: '/mock/optimized.pptx',
        changes: {
          before,
          after,
          improvements: [
            '统一了配色方案，使用3色系',
            '调整了字体层级和行距',
            '优化了信息密度，拆分了过密页面',
          ],
        },
      },
    })
  }),
]
