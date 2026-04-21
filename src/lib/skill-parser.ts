/**
 * SKILL.md Parser & Generator
 *
 * Parses and generates files following the Qoder SKILL.md standard:
 *
 * ---
 * name: skill-name
 * description: Brief description of what this skill does and when to use it
 * ---
 *
 * # Skill Name
 *
 * ## Instructions
 * ...
 */

import type { Skill, SkillFrontmatter, SkillParsedMeta } from './types'

/* ========== SKILL.md ↔ String Conversion ========== */

/**
 * Generate a SKILL.md string from a Skill object
 */
export function generateSkillMd(skill: Skill): string {
  const frontmatter = [
    '---',
    `name: ${skill.name}`,
    `description: ${skill.description}`,
    '---',
  ].join('\n')

  return `${frontmatter}\n\n${skill.content}`
}

/**
 * Parse a SKILL.md string into frontmatter + content
 */
export function parseSkillMd(md: string): { frontmatter: SkillFrontmatter; content: string } | null {
  const fmRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/
  const match = md.match(fmRegex)
  if (!match) return null

  const yamlBlock = match[1]
  const content = match[2].trim()

  // Simple YAML key-value parser (handles single-line values only, which is the SKILL.md standard)
  const frontmatter: Record<string, string> = {}
  for (const line of yamlBlock.split('\n')) {
    const colonIdx = line.indexOf(':')
    if (colonIdx > 0) {
      const key = line.slice(0, colonIdx).trim()
      const value = line.slice(colonIdx + 1).trim()
      frontmatter[key] = value
    }
  }

  if (!frontmatter.name || !frontmatter.description) return null

  return {
    frontmatter: {
      name: frontmatter.name,
      description: frontmatter.description,
    },
    content,
  }
}

/* ========== Name Validation ========== */

/**
 * Validate a skill name per Qoder standard:
 * - Max 64 chars
 * - Lowercase letters, numbers, hyphens only
 */
export function validateSkillName(name: string): { valid: boolean; error?: string } {
  if (!name) return { valid: false, error: '名称不能为空' }
  if (name.length > 64) return { valid: false, error: '名称不能超过 64 个字符' }
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(name) && name.length > 1) {
    return { valid: false, error: '只能使用小写字母、数字和连字符，且不能以连字符开头或结尾' }
  }
  if (name.length === 1 && !/^[a-z0-9]$/.test(name)) {
    return { valid: false, error: '只能使用小写字母或数字' }
  }
  return { valid: true }
}

/**
 * Validate description per Qoder standard:
 * - Non-empty
 * - Max 1024 chars
 */
export function validateSkillDescription(desc: string): { valid: boolean; error?: string } {
  if (!desc.trim()) return { valid: false, error: '描述不能为空' }
  if (desc.length > 1024) return { valid: false, error: '描述不能超过 1024 个字符' }
  return { valid: true }
}

/* ========== Content Helpers ========== */

/**
 * Auto-generate a slug name from Chinese display name
 * e.g. "财务分析汇报" → "financial-report" (predefined mapping)
 * For custom: uses timestamp-based fallback
 */
export function generateSlugName(displayName: string): string {
  // Common Chinese → English mapping for PPT scenarios
  const mapping: Record<string, string> = {
    '财务分析汇报': 'financial-report',
    '产品发布演示': 'product-launch',
    'OKR 复盘汇报': 'okr-review',
    '投资人路演': 'pitch-deck',
    '培训课件': 'training-course',
    '项目立项方案': 'project-proposal',
  }

  for (const [cn, en] of Object.entries(mapping)) {
    if (displayName.includes(cn)) return en
  }

  // Fallback: generate from timestamp
  return 'skill-' + Date.now().toString(36)
}

/**
 * Generate a standard SKILL.md content body for PPT generation skills
 */
export function generatePPTSkillContent(opts: {
  displayName: string
  sections: { title: string; slideCount: number; description: string }[]
  stylePreset: string
  promptHints: string
  samplePoints: string[]
  suggestedDuration: number
}): string {
  const lines: string[] = []

  lines.push(`# ${opts.displayName}`)
  lines.push('')
  lines.push('## Instructions')
  lines.push('')
  if (opts.promptHints) {
    lines.push(opts.promptHints)
    lines.push('')
  }

  lines.push('## Template Structure')
  lines.push('')
  const totalSlides = opts.sections.reduce((a, s) => a + s.slideCount, 0)
  lines.push(`Total slides: ${totalSlides} | Duration: ${opts.suggestedDuration} min | Style: ${opts.stylePreset}`)
  lines.push('')
  for (const sec of opts.sections) {
    lines.push(`### ${sec.title} (${sec.slideCount} slides)`)
    if (sec.description) lines.push(sec.description)
    lines.push('')
  }

  if (opts.samplePoints.length > 0) {
    lines.push('## Examples')
    lines.push('')
    lines.push('Key talking points:')
    for (const pt of opts.samplePoints) {
      lines.push(`- ${pt}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

/**
 * Parse structured metadata from SKILL.md content body
 * Extracts sections, style, duration etc. from Markdown headings
 */
export function parseSkillContentMeta(content: string): SkillParsedMeta {
  const sections: SkillParsedMeta['sections'] = []
  let stylePreset = 'business'
  let promptHints = ''
  let suggestedDuration = 15
  const samplePoints: string[] = []

  const lines = content.split('\n')
  let currentSection: 'instructions' | 'template' | 'examples' | null = null

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]

    // Detect ## sections
    if (line.startsWith('## Instructions')) { currentSection = 'instructions'; continue }
    if (line.startsWith('## Template Structure')) { currentSection = 'template'; continue }
    if (line.startsWith('## Examples')) { currentSection = 'examples'; continue }
    if (line.startsWith('## ') && !line.startsWith('### ')) { currentSection = null; continue }

    // Parse instructions → promptHints
    if (currentSection === 'instructions' && line.trim() && !line.startsWith('#')) {
      if (promptHints) promptHints += '\n'
      promptHints += line.trim()
    }

    // Parse template metadata line: "Total slides: X | Duration: Y min | Style: Z"
    if (currentSection === 'template' && line.startsWith('Total slides:')) {
      const durMatch = line.match(/Duration:\s*(\d+)/)
      if (durMatch) suggestedDuration = parseInt(durMatch[1])
      const styleMatch = line.match(/Style:\s*(\w+)/)
      if (styleMatch) stylePreset = styleMatch[1]
    }

    // Parse ### sections under Template Structure
    if (currentSection === 'template' && line.startsWith('### ')) {
      const sectionMatch = line.match(/^###\s+(.+?)\s*\((\d+)\s*slides?\)/)
      if (sectionMatch) {
        const desc = (i + 1 < lines.length && !lines[i + 1].startsWith('#') && lines[i + 1].trim())
          ? lines[i + 1].trim()
          : ''
        sections.push({ title: sectionMatch[1], slideCount: parseInt(sectionMatch[2]), description: desc })
      }
    }

    // Parse examples → samplePoints
    if (currentSection === 'examples' && line.startsWith('- ')) {
      samplePoints.push(line.slice(2).trim())
    }
  }

  const suggestedSlides = sections.reduce((a, s) => a + s.slideCount, 0) || 12

  return { sections, stylePreset, promptHints, samplePoints, suggestedDuration, suggestedSlides }
}
