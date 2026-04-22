import { describe, it, expect } from 'vitest'
import { parseText } from '../parsers/text-parser.js'
import { parseDocx } from '../parsers/docx-parser.js'
import { parseDocument } from '../parsers/index.js'

describe('text-parser', () => {
  it('parses UTF-8 text buffer', () => {
    const text = '这是一段测试文本\nHello World'
    const buffer = Buffer.from(text, 'utf-8')
    expect(parseText(buffer)).toBe(text)
  })

  it('handles empty buffer', () => {
    expect(parseText(Buffer.from(''))).toBe('')
  })
})

describe('parseDocument dispatcher', () => {
  it('routes .txt to text parser', async () => {
    const text = 'plain text content'
    const result = await parseDocument(Buffer.from(text), 'test.txt')
    expect(result).toBe(text)
  })

  it('routes .md to text parser', async () => {
    const md = '# Heading\n\nParagraph'
    const result = await parseDocument(Buffer.from(md), 'readme.md')
    expect(result).toBe(md)
  })

  it('rejects unsupported extensions', async () => {
    await expect(parseDocument(Buffer.from(''), 'test.xyz')).rejects.toThrow('不支持的文件格式')
  })
})

describe('docx-parser', () => {
  it('handles minimal docx buffer gracefully', async () => {
    // A non-docx buffer should throw
    await expect(parseDocx(Buffer.from('not a docx'))).rejects.toThrow()
  })
})
