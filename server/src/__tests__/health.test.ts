import { describe, it, expect } from 'vitest'
import supertest from 'supertest'
import { createApp } from '../app.js'

const app = createApp()

describe('GET /api/v1/health', () => {
  it('returns healthy status', async () => {
    const res = await supertest(app).get('/api/v1/health')

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.status).toBe('healthy')
    expect(res.body.data.timestamp).toBeDefined()
  })
})

describe('404 handling', () => {
  it('returns 404 for unknown routes', async () => {
    const res = await supertest(app).get('/api/v1/nonexistent')

    expect(res.status).toBe(404)
    expect(res.body.ok).toBe(false)
    expect(res.body.error.code).toBe('NOT_FOUND')
  })
})
