import type { Skill, UserProfile, UserPreference, PPTTemplate } from './types'
import { generatePPTSkillContent, generateSkillMd, parseSkillMd } from './skill-parser'

/* ========== localStorage Keys ========== */
const KEYS = {
  skills: 'ai-ppt:skills',
  profile: 'ai-ppt:profile',
  preferences: 'ai-ppt:preferences',
  templates: 'ai-ppt:templates',
} as const

/* ========== Generic Helpers ========== */
function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function saveJSON<T>(key: string, data: T): void {
  localStorage.setItem(key, JSON.stringify(data))
}

/* ========== Built-in Skills (SKILL.md standard) ========== */

function makeBuiltinSkill(opts: {
  id: string
  name: string
  displayName: string
  description: string
  category: Skill['category']
  icon: string
  tags: string[]
  sections: { title: string; slideCount: number; description: string }[]
  stylePreset: string
  promptHints: string
  samplePoints: string[]
  suggestedDuration: number
  usageCount: number
}): Skill {
  return {
    id: opts.id,
    name: opts.name,
    displayName: opts.displayName,
    description: opts.description,
    content: generatePPTSkillContent({
      displayName: opts.displayName,
      sections: opts.sections,
      stylePreset: opts.stylePreset,
      promptHints: opts.promptHints,
      samplePoints: opts.samplePoints,
      suggestedDuration: opts.suggestedDuration,
    }),
    attachments: [],
    category: opts.category,
    icon: opts.icon,
    author: 'system',
    tags: opts.tags,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    usageCount: opts.usageCount,
  }
}

export const BUILTIN_SKILLS: Skill[] = [
  makeBuiltinSkill({
    id: 'builtin-financial-report',
    name: 'financial-report',
    displayName: '财务分析汇报',
    description: 'Generate monthly/quarterly financial reports with KPI dashboards, revenue analysis, cost breakdowns, and cash flow summaries. Use when creating financial presentations, earnings reports, or budget reviews.',
    category: 'scenario',
    icon: 'BarChart3',
    tags: ['财务', '数据分析', '汇报'],
    sections: [
      { title: '业绩总览', slideCount: 2, description: '核心指标与达标情况' },
      { title: '收入分析', slideCount: 2, description: '收入结构与趋势' },
      { title: '成本控制', slideCount: 2, description: '各项成本变化与优化' },
      { title: '现金流', slideCount: 1, description: '经营/投资/筹资现金流' },
      { title: '风险预警', slideCount: 1, description: '主要风险因素与应对' },
      { title: '展望', slideCount: 2, description: '下期目标与计划' },
    ],
    stylePreset: 'business',
    promptHints: '使用数据驱动的表达方式，多用图表和关键指标，结论先行',
    samplePoints: ['营收同比增长', '毛利率变化', '费用率优化', '现金流健康度'],
    suggestedDuration: 15,
    usageCount: 128,
  }),
  makeBuiltinSkill({
    id: 'builtin-product-launch',
    name: 'product-launch',
    displayName: '产品发布演示',
    description: 'Create product launch presentations covering market insights, product positioning, feature highlights, and go-to-market strategy. Use when announcing new products, features, or major updates.',
    category: 'scenario',
    icon: 'Rocket',
    tags: ['产品', '发布', '市场'],
    sections: [
      { title: '市场洞察', slideCount: 2, description: '行业趋势与用户痛点' },
      { title: '产品定位', slideCount: 1, description: '差异化优势与目标用户' },
      { title: '功能亮点', slideCount: 3, description: '核心功能逐一展示' },
      { title: '技术架构', slideCount: 1, description: '底层技术与创新点' },
      { title: '上市计划', slideCount: 2, description: '定价、渠道、推广策略' },
      { title: '愿景', slideCount: 1, description: '未来规划与生态' },
    ],
    stylePreset: 'creative',
    promptHints: '语言简洁有力，突出创新性，使用产品思维的表达方式',
    samplePoints: ['用户痛点洞察', '差异化竞争力', '核心功能演示', '上市里程碑'],
    suggestedDuration: 20,
    usageCount: 96,
  }),
  makeBuiltinSkill({
    id: 'builtin-okr-review',
    name: 'okr-review',
    displayName: 'OKR 复盘汇报',
    description: 'Build quarterly/annual OKR review presentations with objective tracking, KR completion analysis, wins, lessons learned, and next-cycle planning. Use when reviewing OKRs or team performance.',
    category: 'scenario',
    icon: 'Target',
    tags: ['OKR', '复盘', '团队管理'],
    sections: [
      { title: 'OKR 回顾', slideCount: 2, description: '本期 Objectives 与达成率' },
      { title: 'KR 逐项分析', slideCount: 3, description: '每个 KR 的完成情况' },
      { title: '亮点与成果', slideCount: 2, description: '超预期完成的项目' },
      { title: '问题与复盘', slideCount: 2, description: '未达标项的根因分析' },
      { title: '下期 OKR', slideCount: 2, description: '新的目标与关键结果' },
    ],
    stylePreset: 'business',
    promptHints: '使用结构化的复盘框架，数据说话，坦诚面对问题',
    samplePoints: ['O1 达成率', 'KR 完成度', '关键成果', '改进措施'],
    suggestedDuration: 15,
    usageCount: 74,
  }),
  makeBuiltinSkill({
    id: 'builtin-pitch-deck',
    name: 'pitch-deck',
    displayName: '投资人路演 Deck',
    description: 'Create investor pitch decks covering problem statement, solution, market size (TAM/SAM/SOM), business model, traction, team, and funding ask. Use when preparing for fundraising or investor meetings.',
    category: 'scenario',
    icon: 'TrendingUp',
    tags: ['融资', '路演', '创业'],
    sections: [
      { title: '问题/痛点', slideCount: 1, description: '市场上存在什么问题' },
      { title: '解决方案', slideCount: 2, description: '我们如何解决这个问题' },
      { title: '市场规模', slideCount: 1, description: 'TAM/SAM/SOM' },
      { title: '商业模式', slideCount: 1, description: '如何赚钱' },
      { title: '产品/技术', slideCount: 2, description: '产品演示与技术壁垒' },
      { title: '数据验证', slideCount: 1, description: '关键运营数据' },
      { title: '团队', slideCount: 1, description: '核心团队介绍' },
      { title: '融资需求', slideCount: 1, description: '融资额度与用途' },
    ],
    stylePreset: 'minimal',
    promptHints: '用讲故事的方式开场，数据简洁有力，突出团队背景',
    samplePoints: ['市场痛点', '产品差异化', 'PMF 验证', '增长数据'],
    suggestedDuration: 10,
    usageCount: 152,
  }),
  makeBuiltinSkill({
    id: 'builtin-training',
    name: 'training-course',
    displayName: '培训课件',
    description: 'Build training materials with learning objectives, knowledge modules, case studies, hands-on exercises, and quizzes. Use when creating internal training, onboarding, or knowledge-sharing presentations.',
    category: 'scenario',
    icon: 'GraduationCap',
    tags: ['培训', '教育', '知识分享'],
    sections: [
      { title: '课程介绍', slideCount: 1, description: '学习目标与课程大纲' },
      { title: '知识模块', slideCount: 4, description: '核心知识点讲解' },
      { title: '案例分析', slideCount: 2, description: '实际案例与解析' },
      { title: '实操演练', slideCount: 2, description: '动手练习环节' },
      { title: '总结与测验', slideCount: 2, description: '知识总结与小测试' },
    ],
    stylePreset: 'academic',
    promptHints: '语言通俗易懂，知识点分层递进，配合案例和练习',
    samplePoints: ['学习目标', '核心概念', '操作步骤', '注意事项'],
    suggestedDuration: 30,
    usageCount: 63,
  }),
  makeBuiltinSkill({
    id: 'builtin-project-proposal',
    name: 'project-proposal',
    displayName: '项目立项方案',
    description: 'Create project proposals with background analysis, technical design, resource planning, risk assessment, and milestone roadmaps. Use when proposing new projects, initiatives, or system designs.',
    category: 'scenario',
    icon: 'Lightbulb',
    tags: ['项目管理', '方案', '立项'],
    sections: [
      { title: '项目背景', slideCount: 2, description: '业务需求与市场机会' },
      { title: '方案设计', slideCount: 3, description: '技术方案与架构设计' },
      { title: '资源规划', slideCount: 1, description: '人力、预算、时间' },
      { title: '风险评估', slideCount: 1, description: '主要风险与应对策略' },
      { title: '里程碑', slideCount: 1, description: '关键节点与交付物' },
      { title: '预期收益', slideCount: 1, description: 'ROI 分析与商业价值' },
    ],
    stylePreset: 'tech',
    promptHints: '逻辑清晰，方案可行性论证充分，数据支撑',
    samplePoints: ['业务需求', '技术方案', '预算评估', '里程碑规划'],
    suggestedDuration: 20,
    usageCount: 87,
  }),
]

/* ========== Skills Store ========== */
export function loadSkills(): Skill[] {
  const userSkills = loadJSON<Skill[]>(KEYS.skills, [])
  return [...BUILTIN_SKILLS, ...userSkills]
}

export function loadUserSkills(): Skill[] {
  return loadJSON<Skill[]>(KEYS.skills, [])
}

export function saveSkill(skill: Skill): void {
  const skills = loadUserSkills()
  const idx = skills.findIndex(s => s.id === skill.id)
  if (idx >= 0) {
    skills[idx] = skill
  } else {
    skills.push(skill)
  }
  saveJSON(KEYS.skills, skills)
}

export function deleteSkill(skillId: string): void {
  const skills = loadUserSkills().filter(s => s.id !== skillId)
  saveJSON(KEYS.skills, skills)
}

export function incrementSkillUsage(skillId: string): void {
  // For built-in, we track in a separate counter; for user skills, update in place
  const skills = loadUserSkills()
  const idx = skills.findIndex(s => s.id === skillId)
  if (idx >= 0) {
    skills[idx].usageCount++
    saveJSON(KEYS.skills, skills)
  }
}

export function exportSkill(skill: Skill): string {
  // Export as SKILL.md format
  return generateSkillMd(skill)
}

export function exportSkillFilename(skill: Skill): string {
  return `${skill.name}.skill.md`
}

export function importSkill(text: string): Skill | null {
  // Try SKILL.md format first
  const parsed = parseSkillMd(text)
  if (parsed) {
    return {
      id: 'imported_' + Date.now(),
      name: parsed.frontmatter.name,
      displayName: extractDisplayName(parsed.content) || parsed.frontmatter.name,
      description: parsed.frontmatter.description,
      content: parsed.content,
      attachments: [],
      category: 'scenario',
      icon: 'Sparkles',
      author: 'user' as const,
      tags: [],
      usageCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    }
  }

  // Fallback: try legacy JSON format
  try {
    const data = JSON.parse(text)
    if (!data.name) return null
    return {
      id: 'imported_' + Date.now(),
      name: data.name,
      displayName: data.displayName || data.name,
      description: data.description || '',
      content: data.content || '',
      attachments: data.attachments || [],
      category: data.category || 'scenario',
      icon: data.icon || 'Sparkles',
      author: 'user' as const,
      tags: data.tags || [],
      usageCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0],
    }
  } catch {
    return null
  }
}

/** Extract display name from # heading in markdown content */
function extractDisplayName(content: string): string {
  const match = content.match(/^#\s+(.+)$/m)
  return match ? match[1].trim() : ''
}

/* ========== User Profile Store ========== */
const DEFAULT_PROFILE: UserProfile = {
  name: '',
  company: '',
  department: '',
  role: '',
  industry: '',
  bio: '',
  commonAudiences: [],
  preferredStyle: 'business',
  preferredTheme: 'business-blue',
  defaultDuration: '15',
  language: 'zh',
}

export function loadProfile(): UserProfile {
  return loadJSON<UserProfile>(KEYS.profile, DEFAULT_PROFILE)
}

export function saveProfile(profile: UserProfile): void {
  saveJSON(KEYS.profile, profile)
}

export function isProfileConfigured(): boolean {
  const p = loadProfile()
  return !!(p.name || p.company || p.role)
}

/* ========== Preference Learning Store ========== */
export function loadPreferences(): UserPreference[] {
  return loadJSON<UserPreference[]>(KEYS.preferences, [])
}

export function recordPreference(
  key: string,
  value: string,
  category: UserPreference['category']
): void {
  const prefs = loadPreferences()
  const existing = prefs.find(p => p.key === key && p.value === value)
  if (existing) {
    existing.count++
    existing.lastUsed = new Date().toISOString()
  } else {
    prefs.push({
      key,
      value,
      category,
      count: 1,
      lastUsed: new Date().toISOString(),
    })
  }
  saveJSON(KEYS.preferences, prefs)
}

export function getTopPreferences(category?: UserPreference['category'], limit = 5): UserPreference[] {
  let prefs = loadPreferences()
  if (category) prefs = prefs.filter(p => p.category === category)
  return prefs.sort((a, b) => b.count - a.count).slice(0, limit)
}

export function clearPreferences(): void {
  saveJSON(KEYS.preferences, [])
}

/* ========== PPT Template Store ========== */
export function loadTemplates(): PPTTemplate[] {
  return loadJSON<PPTTemplate[]>(KEYS.templates, [])
}

export function saveTemplate(template: PPTTemplate): void {
  const templates = loadTemplates()
  const idx = templates.findIndex(t => t.id === template.id)
  if (idx >= 0) {
    templates[idx] = template
  } else {
    templates.push(template)
  }
  saveJSON(KEYS.templates, templates)
}

export function deleteTemplate(templateId: string): void {
  const templates = loadTemplates().filter(t => t.id !== templateId)
  saveJSON(KEYS.templates, templates)
}

export function getDefaultTemplate(): PPTTemplate | null {
  const templates = loadTemplates()
  return templates.find(t => t.isDefault) || null
}

export function setDefaultTemplate(templateId: string): void {
  const templates = loadTemplates()
  templates.forEach(t => {
    t.isDefault = t.id === templateId
  })
  saveJSON(KEYS.templates, templates)
}

export function clearDefaultTemplate(): void {
  const templates = loadTemplates()
  templates.forEach(t => {
    t.isDefault = false
  })
  saveJSON(KEYS.templates, templates)
}

export function incrementTemplateUsage(templateId: string): void {
  const templates = loadTemplates()
  const idx = templates.findIndex(t => t.id === templateId)
  if (idx >= 0) {
    templates[idx].usageCount++
    saveJSON(KEYS.templates, templates)
  }
}
