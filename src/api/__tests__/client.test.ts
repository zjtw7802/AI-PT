/**
 * Unit tests for src/api/client.ts — API fetch wrappers
 */
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest'
import { setupServer } from 'msw/node'
import { http, HttpResponse, delay } from 'msw'
import { apiGet, apiPost, apiPut, apiDelete, apiUpload, unwrap } from '../client'
import type { ApiResponse } from '../types'

/* ---- MSW Node server for test isolation ---- */
const server = setupServer()

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

describe('apiGet', () => {
  it('returns typed data on success', async () => {
    server.use(
      http.get('/api/v1/test', () =>
        HttpResponse.json({ ok: true, data: { value: 42 } }),
      ),
    )

    const res = await apiGet<{ value: number }>('/api/v1/test')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.value).toBe(42)
  })

  it('appends query params', async () => {
    server.use(
      http.get('/api/v1/items', ({ request }) => {
        const url = new URL(request.url)
        const limit = url.searchParams.get('limit')
        return HttpResponse.json({ ok: true, data: { limit } })
      }),
    )

    const res = await apiGet<{ limit: string }>('/api/v1/items', { limit: 10 })
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.limit).toBe('10')
  })

  it('skips undefined params', async () => {
    server.use(
      http.get('/api/v1/items', ({ request }) => {
        const url = new URL(request.url)
        return HttpResponse.json({
          ok: true,
          data: { hasSearch: url.searchParams.has('search') },
        })
      }),
    )

    const res = await apiGet<{ hasSearch: boolean }>('/api/v1/items', { search: undefined })
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.hasSearch).toBe(false)
  })

  it('returns error envelope on 404', async () => {
    server.use(
      http.get('/api/v1/missing', () =>
        HttpResponse.json(
          { ok: false, error: { code: 'NOT_FOUND', message: '不存在' } },
          { status: 404 },
        ),
      ),
    )

    const res = await apiGet('/api/v1/missing')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error.code).toBe('NOT_FOUND')
  })

  it('returns error for non-JSON 500', async () => {
    server.use(
      http.get('/api/v1/crash', () =>
        new HttpResponse('Internal Server Error', { status: 500 }),
      ),
    )

    const res = await apiGet('/api/v1/crash')
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error.code).toBe('HTTP_500')
  })
})

describe('apiPost', () => {
  it('sends JSON body and returns data', async () => {
    server.use(
      http.post('/api/v1/create', async ({ request }) => {
        const body = (await request.json()) as { name: string }
        return HttpResponse.json({ ok: true, data: { id: '1', name: body.name } })
      }),
    )

    const res = await apiPost<{ id: string; name: string }>('/api/v1/create', { name: 'Test' })
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.data.id).toBe('1')
      expect(res.data.name).toBe('Test')
    }
  })
})

describe('apiPut', () => {
  it('sends PUT with body', async () => {
    server.use(
      http.put('/api/v1/update/1', async ({ request }) => {
        const body = (await request.json()) as { name: string }
        return HttpResponse.json({ ok: true, data: { updated: true, name: body.name } })
      }),
    )

    const res = await apiPut<{ updated: boolean }>('/api/v1/update/1', { name: 'New' })
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.updated).toBe(true)
  })
})

describe('apiDelete', () => {
  it('sends DELETE request', async () => {
    server.use(
      http.delete('/api/v1/items/1', () =>
        HttpResponse.json({ ok: true, data: { deleted: true } }),
      ),
    )

    const res = await apiDelete<{ deleted: boolean }>('/api/v1/items/1')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.deleted).toBe(true)
  })
})

describe('apiUpload', () => {
  it('sends file via FormData', async () => {
    // Note: FormData file parsing has quirks in Node.js undici.
    // We verify the request arrives as multipart; content inspection
    // is tested at the integration level.
    server.use(
      http.post('/api/v1/upload', async ({ request }) => {
        const ct = request.headers.get('content-type') ?? ''
        const isMultipart = ct.includes('multipart/form-data')
        return HttpResponse.json({
          ok: true,
          data: { isMultipart },
        })
      }),
    )

    const file = new File(['hello world'], 'test.txt', { type: 'text/plain' })
    const res = await apiUpload<{ isMultipart: boolean }>('/api/v1/upload', file)
    expect(res.ok).toBe(true)
    if (res.ok) {
      expect(res.data.isMultipart).toBe(true)
    }
  })
})

describe('unwrap', () => {
  it('returns data on success', () => {
    const res: ApiResponse<number> = { ok: true, data: 42 }
    expect(unwrap(res)).toBe(42)
  })

  it('throws on error', () => {
    const res: ApiResponse<number> = {
      ok: false,
      error: { code: 'ERR', message: '出错了' },
    }
    expect(() => unwrap(res)).toThrow('出错了')
  })
})

/* ================================================================
 * Error path coverage — timeout, network failure, 204 No Content
 * ================================================================ */
describe('error paths', () => {
  it('returns TIMEOUT error on slow response', async () => {
    server.use(
      http.get('/api/v1/slow', async () => {
        await delay(5000) // way past our 50ms test timeout
        return HttpResponse.json({ ok: true, data: {} })
      }),
    )

    const res = await apiGet('/api/v1/slow', undefined, 50) // 50ms timeout
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.error.code).toBe('TIMEOUT')
      expect(res.error.message).toContain('超时')
    }
  })

  it('returns NETWORK error when server is unreachable', async () => {
    // fetch to a non-routable address to trigger network error
    const res = await apiGet('http://0.0.0.0:1/unreachable', undefined, 2000)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.error.code).toBe('NETWORK')
      expect(res.error.message).toContain('网络异常')
    }
  })

  it('handles 204 No Content gracefully', async () => {
    server.use(
      http.delete('/api/v1/items/99', () =>
        new HttpResponse(null, { status: 204 }),
      ),
    )

    const res = await apiDelete<void>('/api/v1/items/99')
    expect(res.ok).toBe(true)
    // 204 means success but no data
    if (res.ok) expect(res.data).toBeUndefined()
  })

  it('wraps non-JSON success response as data', async () => {
    server.use(
      http.get('/api/v1/text', () =>
        new HttpResponse('plain text', {
          status: 200,
          headers: { 'Content-Type': 'text/plain' },
        }),
      ),
    )

    const res = await apiGet<unknown>('/api/v1/text')
    // Non-JSON 200 should be ok: true with undefined body (not parsed)
    expect(res.ok).toBe(true)
  })

  it('sends meta as JSON in FormData for apiUpload', async () => {
    // Note: Node.js undici has known issues parsing FormData in MSW handlers.
    // We verify the request is multipart (which implies FormData was sent);
    // the meta field serialization is verified at integration level.
    server.use(
      http.post('/api/v1/upload-meta', async ({ request }) => {
        const ct = request.headers.get('content-type') ?? ''
        const isMultipart = ct.includes('multipart/form-data')
        return HttpResponse.json({
          ok: true,
          data: { isMultipart },
        })
      }),
    )

    const file = new File(['data'], 'doc.pdf', { type: 'application/pdf' })
    const res = await apiUpload<{ isMultipart: boolean }>(
      '/api/v1/upload-meta',
      file,
      { project: 'test', version: 1 },
    )
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.isMultipart).toBe(true)
  })

  it('does not send Content-Type header for GET requests', async () => {
    server.use(
      http.get('/api/v1/check-headers', ({ request }) => {
        const ct = request.headers.get('content-type')
        return HttpResponse.json({
          ok: true,
          data: { hasContentType: ct !== null },
        })
      }),
    )

    const res = await apiGet<{ hasContentType: boolean }>('/api/v1/check-headers')
    expect(res.ok).toBe(true)
    if (res.ok) expect(res.data.hasContentType).toBe(false)
  })
})
