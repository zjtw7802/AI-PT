/**
 * MSW handler — Projects CRUD
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_PROJECTS } from '@/api/endpoints'
import type {
  ProjectListRes, ProjectCreateReq, ProjectCreateRes,
  ProjectDetailRes, ProjectUpdateReq,
  ApiOk,
} from '@/api/types'
import { createMockProjectList, mockId, MOCK_THEMES } from '../data/factories'

// In-memory "database" for the mock layer
const projectDb = createMockProjectList()

export const projectHandlers = [
  // List projects
  http.get(EP_PROJECTS, async ({ request }) => {
    await delay(200)

    const url = new URL(request.url)
    const limit = Number(url.searchParams.get('limit') ?? 20)
    const offset = Number(url.searchParams.get('offset') ?? 0)
    const search = url.searchParams.get('search') ?? ''

    let items = [...projectDb]
    if (search) {
      const q = search.toLowerCase()
      items = items.filter(p => p.name.toLowerCase().includes(q))
    }

    // Sort by updatedAt desc
    items.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())

    const page = items.slice(offset, offset + limit)

    return HttpResponse.json<ApiOk<ProjectListRes>>({
      ok: true,
      data: {
        items: page,
        total: items.length,
        hasMore: offset + limit < items.length,
      },
    })
  }),

  // Get single project
  // Note: MSW requires path-pattern syntax `:id`, so we use `${EP_PROJECTS}/:id`
  // instead of the `EP_PROJECT(id)` function (which resolves to a concrete URL).
  http.get(`${EP_PROJECTS}/:id`, async ({ params }) => {
    await delay(150)
    const proj = projectDb.find(p => p.id === params.id)
    if (!proj) {
      return HttpResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: '项目不存在' } }, { status: 404 })
    }

    const detail: ProjectDetailRes = {
      id: proj.id,
      name: proj.name,
      source: proj.source,
      status: proj.status,
      createdAt: proj.createdAt,
      updatedAt: proj.updatedAt,
      summaryData: {},
      chatMessages: [],
      chatStep: 0,
      sections: [],
      theme: MOCK_THEMES[0],
    }

    return HttpResponse.json<ApiOk<ProjectDetailRes>>({ ok: true, data: detail })
  }),

  // Create project
  http.post(EP_PROJECTS, async ({ request }) => {
    await delay(150)
    const body = (await request.json()) as ProjectCreateReq
    const id = mockId('proj')
    const now = new Date().toISOString()

    projectDb.unshift({
      id,
      name: body.name ?? '未命名项目',
      source: body.source,
      status: 'collecting',
      slideCount: 0,
      createdAt: now,
      updatedAt: now,
      themeId: 'business-blue',
    })

    return HttpResponse.json<ApiOk<ProjectCreateRes>>({
      ok: true,
      data: { id },
    }, { status: 201 })
  }),

  // Update project
  http.put(`${EP_PROJECTS}/:id`, async ({ params, request }) => {
    await delay(150)
    const idx = projectDb.findIndex(p => p.id === params.id)
    if (idx < 0) {
      return HttpResponse.json({ ok: false, error: { code: 'NOT_FOUND', message: '项目不存在' } }, { status: 404 })
    }

    const body = (await request.json()) as ProjectUpdateReq
    if (body.name) projectDb[idx].name = body.name
    if (body.status) projectDb[idx].status = body.status
    projectDb[idx].updatedAt = new Date().toISOString()

    return HttpResponse.json<ApiOk<{ success: boolean }>>({ ok: true, data: { success: true } })
  }),

  // Delete project
  http.delete(`${EP_PROJECTS}/:id`, async ({ params }) => {
    await delay(150)
    const idx = projectDb.findIndex(p => p.id === params.id)
    if (idx >= 0) projectDb.splice(idx, 1)

    return HttpResponse.json<ApiOk<{ success: boolean }>>({ ok: true, data: { success: true } })
  }),
]
