import { describe, it, expect, vi, beforeEach } from 'vitest'
import supertest from 'supertest'
import { createApp } from '../app.js'

// Mock the LLM provider to avoid real API calls
const mockChatJSON = vi.fn()

vi.mock('../services/llm/openai.js', () => ({
  getLLMProvider: () => ({
    chat: vi.fn().mockResolvedValue('mock response'),
    chatJSON: mockChatJSON,
  }),
}))

const app = createApp()

describe('POST /api/v1/guided-creation/next-step', () => {
  beforeEach(() => {
    mockChatJSON.mockResolvedValue({
      content: 'AI回复内容',
      options: ['选项1', '选项2'],
      summaryUpdate: { theme: '测试主题' },
      canAdvance: true,
    })
  })

  it('returns 400 for invalid body', async () => {
    const res = await supertest(app)
      .post('/api/v1/guided-creation/next-step')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
    expect(res.body.error.code).toBe('VALIDATION_ERROR')
  })

  it('returns 200 with valid body', async () => {
    const res = await supertest(app)
      .post('/api/v1/guided-creation/next-step')
      .send({
        step: 0,
        userInput: '年终汇报',
        summaryData: {},
        conversationHistory: [],
      })

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.content).toBeDefined()
  })
})

describe('POST /api/v1/outline/generate', () => {
  beforeEach(() => {
    mockChatJSON.mockResolvedValue({
      sections: [
        {
          id: 's1',
          title: '开篇',
          expanded: true,
          slides: [
            {
              id: 'sl1',
              title: '封面页',
              type: 'title',
              points: ['要点1'],
              notes: '备注',
              duration: 30,
            },
          ],
        },
      ],
      metadata: { totalSlides: 1, estimatedDuration: 30, confidenceScore: 85 },
    })
  })

  it('returns 400 for empty body', async () => {
    const res = await supertest(app)
      .post('/api/v1/outline/generate')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns 200 with valid summaryData', async () => {
    const res = await supertest(app)
      .post('/api/v1/outline/generate')
      .send({ summaryData: { theme: '产品发布' } })

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
  })
})

describe('POST /api/v1/documents/analyze', () => {
  it('returns 400 when no file uploaded', async () => {
    const res = await supertest(app)
      .post('/api/v1/documents/analyze')

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
    expect(res.body.error.code).toBe('NO_FILE')
  })
})

describe('POST /api/v1/documents/convert-to-outline', () => {
  it('returns 400 for invalid body', async () => {
    const res = await supertest(app)
      .post('/api/v1/documents/convert-to-outline')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })
})

describe('POST /api/v1/outline/refine', () => {
  const validSections = [
    {
      id: 's1',
      title: '开篇',
      expanded: true,
      slides: [
        { id: 'sl1', title: '封面', type: 'title', points: ['测试'], notes: '', duration: 30 },
      ],
    },
  ]

  beforeEach(() => {
    mockChatJSON.mockResolvedValue({
      sections: validSections,
      changesSummary: '已优化大纲',
    })
  })

  it('returns 400 for empty body', async () => {
    const res = await supertest(app)
      .post('/api/v1/outline/refine')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns 400 for missing instruction', async () => {
    const res = await supertest(app)
      .post('/api/v1/outline/refine')
      .send({ sections: validSections })

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns 200 with valid body', async () => {
    const res = await supertest(app)
      .post('/api/v1/outline/refine')
      .send({
        sections: validSections,
        instruction: '增加一个总结章节',
      })

    expect(res.status).toBe(200)
    expect(res.body.ok).toBe(true)
    expect(res.body.data.sections).toBeDefined()
    expect(res.body.data.changesSummary).toBeDefined()
  })
})
