/**
 * Unit tests for src/lib/html-generator.ts
 */
import { describe, it, expect } from 'vitest'
import { generateRevealHtml } from '../html-generator'

const THEME = {
  name: '商务蓝',
  primary: 'hsl(230, 80%, 56%)',
  bg: 'hsl(228, 24%, 6%)',
  text: 'hsl(220, 20%, 95%)',
}

describe('generateRevealHtml', () => {
  it('generates a valid HTML document with doctype', () => {
    const html = generateRevealHtml(
      [{ title: 'Test', content: 'Hello', type: 'title' }],
      THEME,
    )
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('<html lang="zh-CN">')
    expect(html).toContain('</html>')
  })

  it('includes Reveal.js CDN scripts', () => {
    const html = generateRevealHtml(
      [{ title: 'Test', content: 'Hello', type: 'title' }],
      THEME,
    )
    expect(html).toContain('reveal.min.js')
    expect(html).toContain('reveal.min.css')
  })

  it('renders title slides centered', () => {
    const html = generateRevealHtml(
      [{ title: 'My Title', content: 'Subtitle', type: 'title' }],
      THEME,
    )
    expect(html).toContain('My Title')
    expect(html).toContain('Subtitle')
    expect(html).toContain('align-items:center')
  })

  it('renders data slides with grid layout', () => {
    const html = generateRevealHtml(
      [{ title: 'Data', content: '指标一：100\n指标二：200', type: 'data' }],
      THEME,
    )
    expect(html).toContain('grid-template-columns')
    expect(html).toContain('指标一')
    expect(html).toContain('100')
  })

  it('renders content slides with bullet points', () => {
    const html = generateRevealHtml(
      [{ title: 'Content', content: '要点一\n要点二\n要点三', type: 'content' }],
      THEME,
    )
    expect(html).toContain('border-radius:50%') // bullet dot
    expect(html).toContain('要点一')
    expect(html).toContain('要点三')
  })

  it('renders summary slides with card layout', () => {
    const html = generateRevealHtml(
      [{ title: 'Summary', content: '总结一\n总结二', type: 'summary' }],
      THEME,
    )
    expect(html).toContain('Summary')
    expect(html).toContain('总结一')
  })

  it('escapes HTML special characters in content', () => {
    const html = generateRevealHtml(
      [{ title: '<script>alert(1)</script>', content: 'a & b < c', type: 'content' }],
      THEME,
    )
    expect(html).toContain('&lt;script&gt;')
    expect(html).toContain('a &amp; b &lt; c')
    expect(html).not.toContain('<script>alert')
  })

  it('uses custom title for document <title>', () => {
    const html = generateRevealHtml(
      [{ title: 'Slide 1', content: '', type: 'title' }],
      THEME,
      'Custom Title',
    )
    expect(html).toContain('<title>Custom Title</title>')
  })

  it('falls back to first slide title for document <title>', () => {
    const html = generateRevealHtml(
      [{ title: 'First Slide', content: '', type: 'title' }],
      THEME,
    )
    expect(html).toContain('<title>First Slide</title>')
  })

  it('applies theme colors to CSS variables', () => {
    const html = generateRevealHtml(
      [{ title: 'T', content: '', type: 'title' }],
      THEME,
    )
    expect(html).toContain(`--r-background-color: ${THEME.bg}`)
    expect(html).toContain(`--r-main-color: ${THEME.text}`)
    expect(html).toContain(`--r-link-color: ${THEME.primary}`)
  })

  it('includes slide numbers in each slide', () => {
    const html = generateRevealHtml(
      [
        { title: 'Slide 1', content: '', type: 'title' },
        { title: 'Slide 2', content: 'text', type: 'content' },
      ],
      THEME,
    )
    expect(html).toContain('1 / 2')
    expect(html).toContain('2 / 2')
  })

  it('applies custom fonts from template', () => {
    const html = generateRevealHtml(
      [{ title: 'T', content: '', type: 'title' }],
      { ...THEME, fontHeading: 'Arial', fontBody: 'Georgia' },
    )
    expect(html).toContain('Arial')
    expect(html).toContain('Georgia')
  })

  it('shows company branding in footer', () => {
    const html = generateRevealHtml(
      [{ title: 'T', content: '', type: 'title' }],
      { ...THEME, company: 'Acme Corp' },
    )
    expect(html).toContain('Acme Corp')
  })

  it('handles empty slides array', () => {
    const html = generateRevealHtml([], THEME)
    expect(html).toContain('<!DOCTYPE html>')
    expect(html).toContain('<title>AI-PPT Presentation</title>')
  })
})
