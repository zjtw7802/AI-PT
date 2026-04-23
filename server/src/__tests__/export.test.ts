import { describe, it, expect, vi, beforeEach } from 'vitest'
import supertest from 'supertest'
import { createApp } from '../app.js'
import { colorToHex } from '../services/export/pptx-export.js'
import { handleExport } from '../services/export/index.js'
import type { Section, ThemeConfig } from '../shared/types.js'

// Mock the LLM provider to avoid real API calls
const mockChatJSON = vi.fn()

vi.mock('../services/llm/openai.js', () => ({
  getLLMProvider: () => ({
    chat: vi.fn().mockResolvedValue('mock response'),
    chatJSON: mockChatJSON,
  }),
}))

// Mock PDF export (requires Puppeteer which is unavailable in test env)
const mockGeneratePDF = vi.fn().mockResolvedValue(Buffer.from('%PDF-1.4 mock-pdf-content'))

vi.mock('../services/export/pdf-export.js', () => ({
  generatePDF: (...args: unknown[]) => mockGeneratePDF(...args),
}))

const app = createApp()

/* ================================================================
 * Test fixtures
 * ================================================================ */

const testSections: Section[] = [
  {
    id: 's1',
    title: '开篇',
    expanded: true,
    slides: [
      { id: 'sl1', title: '封面', type: 'title', points: ['测试演示'], notes: '', duration: 30 },
      { id: 'sl2', title: '概述', type: 'content', points: ['要点A', '要点B'], notes: '', duration: 60 },
    ],
  },
  {
    id: 's2',
    title: '数据',
    expanded: true,
    slides: [
      { id: 'sl3', title: '分析', type: 'data', points: ['数据1', '数据2'], notes: '', duration: 45 },
    ],
  },
]

const testTheme: ThemeConfig = {
  id: 'test-blue',
  name: '测试蓝',
  primary: 'hsl(230, 80%, 56%)',
  bg: 'hsl(228, 24%, 6%)',
  text: 'hsl(220, 20%, 95%)',
}

/* ================================================================
 * colorToHex — HSL → 6-char hex conversion
 * ================================================================ */

describe('colorToHex', () => {
  it('converts HSL to hex', () => {
    const hex = colorToHex('hsl(0, 100%, 50%)')
    expect(hex).toMatch(/^[0-9a-fA-F]{6}$/)
    // hsl(0,100%,50%) = pure red = FF0000
    expect(hex.toUpperCase()).toBe('FF0000')
  })

  it('converts hsl with no spaces', () => {
    const hex = colorToHex('hsl(120,100%,50%)')
    expect(hex.toUpperCase()).toBe('00FF00')
  })

  it('returns fallback for invalid input', () => {
    expect(colorToHex('not-a-color')).toBe('333333')
    expect(colorToHex('not-a-color', 'ABCDEF')).toBe('ABCDEF')
  })

  it('strips # from hex input', () => {
    const hex = colorToHex('#4472C4')
    expect(hex).toBe('4472C4')
  })

  it('passes through bare hex values or falls back', () => {
    // colorToHex may not recognize bare hex without #; verify it doesn't crash
    const hex = colorToHex('4472C4')
    expect(hex).toMatch(/^[0-9a-fA-F]{6}$/)
  })
})

/* ================================================================
 * handleExport — format dispatcher
 * ================================================================ */

describe('handleExport', () => {
  it('generates HTML export', async () => {
    const result = await handleExport({
      format: 'html',
      sections: testSections,
      theme: testTheme,
      title: '测试演示',
    })

    expect(result.mimeType).toBe('text/html; charset=utf-8')
    expect(result.filename).toBe('测试演示.html')
    expect(result.buffer).toBeInstanceOf(Buffer)
    // HTML should contain Reveal.js markers
    const html = result.buffer.toString('utf-8')
    expect(html).toContain('reveal')
    expect(html).toContain('封面')
  })

  it('generates PPTX export', async () => {
    const result = await handleExport({
      format: 'pptx',
      sections: testSections,
      theme: testTheme,
      title: '测试演示',
    })

    expect(result.mimeType).toBe('application/vnd.openxmlformats-officedocument.presentationml.presentation')
    expect(result.filename).toBe('测试演示.pptx')
    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.buffer.length).toBeGreaterThan(0)
  })

  it('generates PDF export', async () => {
    const result = await handleExport({
      format: 'pdf',
      sections: testSections,
      theme: testTheme,
      title: '测试演示',
    })

    expect(result.mimeType).toBe('application/pdf')
    expect(result.filename).toBe('测试演示.pdf')
    expect(result.buffer).toBeInstanceOf(Buffer)
    expect(result.buffer.length).toBeGreaterThan(0)
    expect(mockGeneratePDF).toHaveBeenCalledWith(
      expect.objectContaining({
        sections: testSections,
        theme: testTheme,
        title: '测试演示',
        orientation: 'landscape',
      }),
    )
  })

  it('throws for unsupported PNG format', async () => {
    await expect(handleExport({
      format: 'png',
      sections: testSections,
      theme: testTheme,
    })).rejects.toThrow()
  })

  it('sanitizes title for filename', async () => {
    const result = await handleExport({
      format: 'html',
      sections: testSections,
      theme: testTheme,
      title: '文件名/含有<特殊>字符',
    })
    // Should not contain illegal filename characters
    expect(result.filename).not.toMatch(/[<>:"\/\\|?*]/)
    expect(result.filename.endsWith('.html')).toBe(true)
  })

  it('uses default filename when no title', async () => {
    const result = await handleExport({
      format: 'html',
      sections: testSections,
      theme: testTheme,
    })
    expect(result.filename).toBe('presentation.html')
  })
})

/* ================================================================
 * POST /api/v1/export — route integration tests
 * ================================================================ */

describe('POST /api/v1/export', () => {
  it('returns 400 for empty body', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({})

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns 400 for invalid format', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({
        format: 'docx',
        sections: testSections,
        theme: testTheme,
      })

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns 400 for empty sections', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({
        format: 'html',
        sections: [],
        theme: testTheme,
      })

    expect(res.status).toBe(400)
    expect(res.body.ok).toBe(false)
  })

  it('returns HTML binary for format=html', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({
        format: 'html',
        sections: testSections,
        theme: testTheme,
        title: '测试',
      })

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('text/html')
    expect(res.headers['content-disposition']).toContain('attachment')
    expect(res.text).toContain('reveal')
  })

  it('returns PPTX binary for format=pptx', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({
        format: 'pptx',
        sections: testSections,
        theme: testTheme,
        title: '测试',
      })

    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toContain('presentationml')
    expect(res.headers['content-disposition']).toContain('attachment')
    expect(res.body).toBeTruthy()
  })

  it('returns 400 for unsupported png format', async () => {
    const res = await supertest(app)
      .post('/api/v1/export')
      .send({
        format: 'png',
        sections: testSections,
        theme: testTheme,
      })

    expect(res.status).toBe(400)
  })
})
