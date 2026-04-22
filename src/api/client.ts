/**
 * API Client — typed fetch wrappers.
 *
 * Features:
 *  - Automatic JSON serialisation / deserialisation
 *  - Typed request/response via ApiResponse<T> envelope
 *  - Centralised error handling & timeout
 *  - File upload helper (multipart/form-data)
 *  - AbortController support for cancellation
 *
 * All functions return `ApiResponse<T>` — callers must check `.ok`
 * before accessing `.data`.
 */

import type { ApiResponse, ApiErr } from './types'

/* ================================================================
 * Configuration
 * ================================================================ */

const DEFAULT_TIMEOUT = 30_000 // 30 seconds

/** Headers applied to every JSON request (with body) */
function jsonHeaders(): HeadersInit {
  return { 'Content-Type': 'application/json', Accept: 'application/json' }
}

/** Accept header only — for GET/DELETE (no request body) */
function acceptJsonHeaders(): HeadersInit {
  return { Accept: 'application/json' }
}

/* ================================================================
 * Core helpers
 * ================================================================ */

function makeError(code: string, message: string, details?: unknown): ApiErr {
  return { ok: false, error: { code, message, details } }
}

/**
 * Internal fetch wrapper — handles timeout, error normalisation.
 */
async function request<T>(
  url: string,
  init: RequestInit,
  timeoutMs = DEFAULT_TIMEOUT,
): Promise<ApiResponse<T>> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, { ...init, signal: controller.signal })

    // Handle 204 No Content (no body expected)
    if (res.status === 204) {
      return { ok: true, data: undefined as T }
    }

    // Try to parse JSON body (even for errors, the server may return ApiErr)
    let body: unknown
    const ct = res.headers.get('content-type') ?? ''
    if (ct.includes('application/json')) {
      body = await res.json()
    }

    if (!res.ok) {
      // If server already returned our envelope format, forward it
      if (body && typeof body === 'object' && 'ok' in (body as Record<string, unknown>)) {
        return body as ApiErr
      }
      return makeError(
        `HTTP_${res.status}`,
        `请求失败 (${res.status} ${res.statusText})`,
        body,
      )
    }

    // If server wraps in ApiOk, use it directly
    if (body && typeof body === 'object' && 'ok' in (body as Record<string, unknown>)) {
      return body as ApiResponse<T>
    }

    // Otherwise wrap the raw body
    return { ok: true, data: body as T }
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      return makeError('TIMEOUT', `请求超时（${timeoutMs / 1000}s）`)
    }
    return makeError('NETWORK', `网络异常：${(err as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

/* ================================================================
 * Public API methods
 * ================================================================ */

/** GET request with typed response */
export function apiGet<T>(
  url: string,
  params?: Record<string, string | number | boolean | undefined>,
  timeoutMs?: number,
): Promise<ApiResponse<T>> {
  // Append query string
  if (params) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined) qs.set(k, String(v))
    }
    const sep = url.includes('?') ? '&' : '?'
    url = `${url}${sep}${qs.toString()}`
  }
  return request<T>(url, { method: 'GET', headers: acceptJsonHeaders() }, timeoutMs)
}

/** POST request with JSON body */
export function apiPost<T>(
  url: string,
  body?: unknown,
  timeoutMs?: number,
): Promise<ApiResponse<T>> {
  return request<T>(
    url,
    { method: 'POST', headers: jsonHeaders(), body: body ? JSON.stringify(body) : undefined },
    timeoutMs,
  )
}

/** PUT request with JSON body */
export function apiPut<T>(
  url: string,
  body?: unknown,
  timeoutMs?: number,
): Promise<ApiResponse<T>> {
  return request<T>(
    url,
    { method: 'PUT', headers: jsonHeaders(), body: body ? JSON.stringify(body) : undefined },
    timeoutMs,
  )
}

/** DELETE request */
export function apiDelete<T>(
  url: string,
  timeoutMs?: number,
): Promise<ApiResponse<T>> {
  return request<T>(url, { method: 'DELETE', headers: acceptJsonHeaders() }, timeoutMs)
}

/**
 * Upload file(s) via multipart/form-data.
 *
 * @param url     Target endpoint
 * @param file    The File object to upload
 * @param meta    Additional JSON fields to send alongside the file
 * @param fieldName  Form field name for the file (default: "file")
 */
export function apiUpload<T>(
  url: string,
  file: File,
  meta?: Record<string, unknown>,
  fieldName = 'file',
  timeoutMs = 120_000, // 2 minutes default for uploads
): Promise<ApiResponse<T>> {
  const form = new FormData()
  form.append(fieldName, file)
  if (meta) {
    form.append('meta', JSON.stringify(meta))
  }
  // Don't set Content-Type — browser sets it with boundary automatically
  return request<T>(
    url,
    { method: 'POST', body: form },
    timeoutMs,
  )
}

/**
 * Streaming API helper for Server-Sent Events (SSE).
 *
 * Uses fetch + ReadableStream to support POST-based SSE endpoints.
 * The server should push events in the format:
 *   data: {"type":"chunk","content":"..."}\n\n
 *   data: {"type":"progress","message":"..."}\n\n
 *   data: {"type":"done","result":{...}}\n\n
 *
 * @returns The final parsed result from the `done` event.
 * @throws On network errors, timeouts, or server-sent error events.
 */
export async function apiStream<T>(
  url: string,
  body: unknown,
  callbacks: {
    onChunk?: (chunk: string) => void
    onProgress?: (message: string) => void
  },
  timeoutMs = 300_000,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!res.ok) {
      throw new Error(`请求失败 (${res.status} ${res.statusText})`)
    }

    if (!res.body) {
      throw new Error('响应体为空')
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''
    let doneResult: T | undefined

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })

      // SSE messages are separated by double newlines
      const parts = buffer.split('\n\n')
      buffer = parts.pop() || ''

      for (const part of parts) {
        const lines = part.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6).trim()
            if (!data || data === '[DONE]') continue
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'chunk' && callbacks.onChunk) {
                callbacks.onChunk(parsed.content)
              } else if (parsed.type === 'progress' && callbacks.onProgress) {
                callbacks.onProgress(parsed.message)
              } else if (parsed.type === 'done') {
                doneResult = parsed.result as T
              } else if (parsed.type === 'error') {
                throw new Error(parsed.message || 'Stream error')
              }
            } catch (e) {
              if (e instanceof Error && e.message !== 'Stream error') {
                // Ignore JSON parse errors for malformed lines
                continue
              }
              throw e
            }
          }
        }
      }
    }

    if (doneResult === undefined) {
      throw new Error('SSE 流未返回最终结果')
    }

    return doneResult
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      throw new Error(`请求超时（${timeoutMs / 1000}s）`)
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Helper to unwrap ApiResponse or throw.
 * Useful for TanStack Query queryFn where you want to throw on error.
 */
export function unwrap<T>(res: ApiResponse<T>): T {
  if (!res.ok) {
    throw new Error(res.error.message)
  }
  return res.data
}
