import { describe, it, expect } from 'vitest'
import {
  guidedNextStepSchema,
  outlineGenerateSchema,
  documentToOutlineSchema,
} from '../shared/schemas.js'

describe('guidedNextStepSchema', () => {
  it('accepts valid request', () => {
    const valid = {
      step: 0,
      userInput: '我想做一个年终汇报PPT',
      summaryData: { theme: '年终汇报' },
      conversationHistory: [],
    }
    const result = guidedNextStepSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })

  it('rejects empty userInput', () => {
    const invalid = {
      step: 0,
      userInput: '',
      summaryData: {},
      conversationHistory: [],
    }
    const result = guidedNextStepSchema.safeParse(invalid)
    expect(result.success).toBe(false)
  })

  it('rejects step out of range', () => {
    const invalid = {
      step: 7,
      userInput: 'hello',
      summaryData: {},
      conversationHistory: [],
    }
    const result = guidedNextStepSchema.safeParse(invalid)
    expect(result.success).toBe(false)
  })

  it('rejects missing required fields', () => {
    const result = guidedNextStepSchema.safeParse({})
    expect(result.success).toBe(false)
  })
})

describe('outlineGenerateSchema', () => {
  it('accepts minimal valid request', () => {
    const valid = { summaryData: { theme: '产品发布' } }
    const result = outlineGenerateSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })

  it('accepts full request with optional fields', () => {
    const valid = {
      summaryData: {
        theme: '产品发布',
        audience: '投资人',
        duration: '15分钟',
        keyPoints: ['市场分析', '产品亮点'],
        style: '科技感',
      },
      skillId: 'skill-1',
      style: '简约',
    }
    const result = outlineGenerateSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })
})

describe('documentToOutlineSchema', () => {
  it('accepts valid request', () => {
    const valid = {
      analysis: {
        summary: ['总结1'],
        keyPoints: ['要点1'],
        documentSections: [
          { title: '标题', content: '内容', isNumericData: false, isList: false },
        ],
        tables: [],
        confidence: 85,
      },
      config: { audience: '管理层', duration: '10分钟' },
    }
    const result = documentToOutlineSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })

  it('accepts request without config', () => {
    const valid = {
      analysis: {
        summary: [],
        keyPoints: [],
        documentSections: [],
        tables: [],
        confidence: 50,
      },
    }
    const result = documentToOutlineSchema.safeParse(valid)
    expect(result.success).toBe(true)
  })
})
