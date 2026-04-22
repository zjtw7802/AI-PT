import { describe, it, expect } from 'vitest'
import {
  guidedNextStepSchema,
  outlineGenerateSchema,
  documentToOutlineSchema,
  outlineRefineSchema,
  exportSchema,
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

describe('outlineRefineSchema', () => {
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

  it('accepts valid request', () => {
    const result = outlineRefineSchema.safeParse({
      sections: validSections,
      instruction: '增加一个总结章节',
    })
    expect(result.success).toBe(true)
  })

  it('rejects empty instruction', () => {
    const result = outlineRefineSchema.safeParse({
      sections: validSections,
      instruction: '',
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty sections', () => {
    const result = outlineRefineSchema.safeParse({
      sections: [],
      instruction: '优化内容',
    })
    expect(result.success).toBe(false)
  })

  it('rejects instruction exceeding max length', () => {
    const result = outlineRefineSchema.safeParse({
      sections: validSections,
      instruction: 'x'.repeat(501),
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing fields', () => {
    const result = outlineRefineSchema.safeParse({})
    expect(result.success).toBe(false)
  })
})

describe('exportSchema', () => {
  const validTheme = {
    id: 'test',
    name: '测试',
    primary: 'hsl(230, 80%, 56%)',
    bg: 'hsl(0,0%,100%)',
    text: 'hsl(0,0%,10%)',
  }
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

  it('accepts valid HTML export request', () => {
    const result = exportSchema.safeParse({
      format: 'html',
      sections: validSections,
      theme: validTheme,
    })
    expect(result.success).toBe(true)
  })

  it('accepts valid PPTX export request', () => {
    const result = exportSchema.safeParse({
      format: 'pptx',
      sections: validSections,
      theme: validTheme,
      title: '演示标题',
    })
    expect(result.success).toBe(true)
  })

  it('rejects invalid format', () => {
    const result = exportSchema.safeParse({
      format: 'docx',
      sections: validSections,
      theme: validTheme,
    })
    expect(result.success).toBe(false)
  })

  it('rejects empty sections', () => {
    const result = exportSchema.safeParse({
      format: 'html',
      sections: [],
      theme: validTheme,
    })
    expect(result.success).toBe(false)
  })

  it('rejects missing theme', () => {
    const result = exportSchema.safeParse({
      format: 'html',
      sections: validSections,
    })
    expect(result.success).toBe(false)
  })
})
