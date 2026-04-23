import JSZip from 'jszip'
import type { Skill, SkillAttachment, UserProfile, UserPreference, PPTTemplate } from './types'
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
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (e) {
    if (e instanceof DOMException && (e.code === 22 || e.name === 'QuotaExceededError')) {
      throw new Error('存储空间不足，请删除一些不需要的技能或模板后重试')
    }
    throw e
  }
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
  makeBuiltinSkill({
    id: 'builtin-ppt-master',
    name: 'ppt-master-consulting',
    displayName: 'PPT Master 咨询级演示',
    description: 'Generate consulting-grade presentations using the PPT-Master methodology: Eight Confirmations framework (template, format, pages, color, font, style, density, images), narrative arc structure, and page rhythm control. Use when creating high-quality business presentations that need professional consulting aesthetics.',
    category: 'style',
    icon: 'Presentation',
    tags: ['咨询', '专业', 'PPT-Master', '版式控制'],
    sections: [
      { title: '战略开场', slideCount: 2, description: '封面+议程，锚定节奏（anchor风格）' },
      { title: '背景铺设', slideCount: 3, description: '行业/市场分析，信息密集（dense风格）' },
      { title: '核心论述', slideCount: 4, description: '核心观点与数据支撑，混合版式' },
      { title: '张力制造', slideCount: 2, description: '问题/挑战/对比，留白呼吸（breathing风格）' },
      { title: '愿景展望', slideCount: 2, description: '解决方案与未来规划' },
      { title: '收束共鸣', slideCount: 2, description: '总结+行动号召+Q&A' },
    ],
    stylePreset: 'consulting',
    promptHints: '使用咨询级PPT方法论：八项确认框架确保风格统一，page_rhythm控制版面节奏（anchor=严格对齐/dense=信息密集/breathing=开放留白），叙事弧线6段结构。每页先确认：模板/版式/页数/配色/字体/风格/密度/配图。数据页必须有图表，内容页配图优先右侧布局。',
    samplePoints: ['八项确认', '版面节奏控制', '叙事弧线', '咨询级数据可视化'],
    suggestedDuration: 20,
    usageCount: 0,
  }),

  // ===== Style Series: Consulting Presentation (ppt-master Eight Confirmations) =====
  makeBuiltinSkill({
    id: 'builtin-consulting-presentation',
    name: 'consulting-presentation',
    displayName: 'Top Consulting 顶级咨询演示',
    description: 'Create McKinsey/BCG-level strategic presentations using Top Consulting style: SCQA narrative framework, pyramid principle conclusion-first titles, data contextualization with benchmarks, and strategic color-for-information usage. Use for board reports, strategic decision decks, executive briefings, and MBB-level consulting deliverables.',
    category: 'style',
    icon: 'Zap',
    tags: ['顶级咨询', 'McKinsey', 'BCG', '金字塔原则', 'SCQA', '董事会汇报'],
    sections: [
      { title: '开场结论', slideCount: 2, description: '封面+核心结论页，标题=观点非话题，60-72px大字，Pyramid原则结论先行' },
      { title: '背景与挑战', slideCount: 3, description: 'SCQA框架：Situation情境+Complication复杂化+Question核心问题，每页不超过5个信息点' },
      { title: '核心论点', slideCount: 5, description: 'Answer层：Insight Title标题即结论，数据必须有对比基准，如增长63%而行业均值仅12%' },
      { title: '证据支撑', slideCount: 3, description: '趋势用折线柱图，精确值用表格，MECE分解树和驱动因素树和瀑布图' },
      { title: '战略建议', slideCount: 2, description: '3到5条可执行建议，优先级矩阵排序，颜色编码紧迫度，深蓝表示高优先' },
      { title: '行动计划', slideCount: 1, description: '清晰Next Steps含责任人和Deadline和成功指标，深色渐变封底' },
    ],
    stylePreset: 'consulting',
    promptHints: '顶级咨询三原则：1.金字塔原则每页标题=结论（如Q3收入增长17%而非Q3收入分析）；2.数据语境化每数据必须有对比基准（如增长63%，行业均值仅12%）；3.战略配色颜色服务信息（状态色：正向#2E7D32/警告#F57C00/负向#C62828）。推荐配色：深海蓝#003366+金色#E8A13D，或麦肯锡蓝#005587+浅灰#F5F5F5。chunk库直线几何图标。信息密度：6+点用18px，3-5点用24px基准字体。',
    samplePoints: ['SCQA叙事框架', '金字塔结论先行标题', '数据基准对比', 'MECE逻辑分解', '战略建议优先级矩阵'],
    suggestedDuration: 25,
    usageCount: 0,
  }),
  makeBuiltinSkill({
    id: 'builtin-data-driven-report',
    name: 'data-driven-report',
    displayName: '数据驱动汇报',
    description: 'Build data-intensive reporting presentations with KPI dashboards, multi-chart combinations, trend storytelling, and benchmarked analysis. Use for financial analysis, market research, KPI reviews, quarterly business reviews QBR, and any presentation where data visualization is the primary communication tool.',
    category: 'style',
    icon: 'BarChart3',
    tags: ['数据可视化', 'KPI看板', '财务分析', '市场调研', '季度复盘', 'QBR'],
    sections: [
      { title: '核心KPI看板', slideCount: 2, description: '4卡片仪表盘：大数字+趋势箭头+环比/同比，配色正向#2E7D32/负向#C62828' },
      { title: '趋势分析', slideCount: 3, description: '折线+柱状组合图，时间轴对比，关键转折点文字注解，数据标注完整' },
      { title: '结构分解', slideCount: 2, description: '漏斗/饼/矩形树图，MECE分类，每类标注占比，颜色区分层级' },
      { title: '对标分析', slideCount: 2, description: '竞品行业横向对比，雷达图或分组柱状图，自身vs行业颜色双轨' },
      { title: '归因分析', slideCount: 2, description: '驱动因素树/瀑布图，正负贡献分离，归因到具体业务动作' },
      { title: '下期目标', slideCount: 1, description: '目标数据+达成路径Gap分析，颜色编码里程碑时间轴' },
    ],
    stylePreset: 'business',
    promptHints: '数据驱动三原则：1.图表选型（趋势→折线/柱图，占比→饼/环形，对比→雷达/分组柱，流程→漏斗，分解→瀑布/矩形树图）；2.数据必须有对比维度（时间/竞品/目标三选一）；3.颜色状态编码（正向#4CAF50/预警#FFA726/负向#EF5350，数值高亮#E8A13D）。主色科技蓝#1565C0，背景浅灰#F5F5F5。字体18px基准（信息密集），大KPI数字60-72px。每页图表数不超过2个，避免数据堆砌。',
    samplePoints: ['KPI四卡片仪表盘', '趋势折线转折点注解', '竞品对标雷达图', '驱动因素瀑布图', '状态颜色编码'],
    suggestedDuration: 20,
    usageCount: 0,
  }),
  makeBuiltinSkill({
    id: 'builtin-creative-showcase',
    name: 'creative-showcase',
    displayName: '创意展示',
    description: 'Design visually bold creative presentations with full-bleed imagery, gradient overlays, generous whitespace, expressive typography, and high-saturation color palettes. Use for brand campaigns, product visual launches, creative proposals, cultural events, and scenarios where visual storytelling takes priority over data density.',
    category: 'style',
    icon: 'Sparkles',
    tags: ['创意设计', '品牌宣传', '视觉冲击', '留白艺术', '全图版式', '产品发布'],
    sections: [
      { title: '视觉封面', slideCount: 1, description: '全幅图片+渐变叠加，极简文字1-2行，主色大胆（紫#9C27B0/橙#FF9800），标题72px+' },
      { title: '核心理念', slideCount: 2, description: '大字排版+留白呼吸：每页仅1句核心语，留白50%+，图文各半布局，无数据堆砌' },
      { title: '视觉叙事', slideCount: 4, description: '交替左右图文布局，图片3:2比例，文字不超过3点，渐变色块营造层次感' },
      { title: '细节展示', slideCount: 3, description: '3列卡片或网格瓷砖布局，图片主导，简短标签，tabler-filled圆润图标点缀' },
      { title: '情感共鸣', slideCount: 2, description: '人物/场景大图，故事化文案，大引号装饰引用语，情感配色饱和度+20%' },
      { title: '行动号召', slideCount: 1, description: '品牌色满屏背景，白色大字CTA，极简联系方式，无多余装饰元素' },
    ],
    stylePreset: 'creative',
    promptHints: '创意展示四原则：1.视觉冲击优先（全幅图>局部图>无图）；2.大胆留白（每页有效内容区<=60%，留40%呼吸空间）；3.色彩大胆（允许双主色对冲，推荐：科技蓝#2196F3+活力橙#FF9800，创意紫#9C27B0+明黄#FFE600，品牌红#F44336+纯白#FFFFFF）；4.图标选tabler-filled圆润填充库（有机感>几何感）。字体：标题Impact/微软雅黑Bold，正文24px基准（内容舒展型），每页信息不超过5点。',
    samplePoints: ['全幅图片渐变叠加封面', '大字留白核心语排版', '交替图文叙事节奏', '品牌色满屏CTA', 'tabler-filled圆润图标'],
    suggestedDuration: 15,
    usageCount: 0,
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

/* ========== ZIP Skill Import ========== */

/**
 * Import a skill from a .zip skill package.
 *
 * Expected ZIP structure:
 *   SKILL.md                  (required, at root or one-level deep)
 *   references/               (optional, text attachments)
 *   templates/                (optional, text attachments)
 *   assets/                   (optional, text attachments)
 *   *.md / *.txt / *.json …   (optional, other text files)
 */
export async function importSkillFromZip(file: File): Promise<Skill> {
  // 1. Size guard — 10 MB
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('ZIP 包大小不能超过 10 MB')
  }

  const zip = new JSZip()
  const contents = await zip.loadAsync(file)

  // 2. Locate SKILL.md (root or one-level sub-directory)
  let skillMdFile: JSZip.JSZipObject | null = null
  let basePath = ''

  skillMdFile = contents.file('SKILL.md') ?? null
  if (!skillMdFile) {
    for (const path of Object.keys(contents.files)) {
      if (path.endsWith('/SKILL.md') && path.split('/').length === 2) {
        skillMdFile = contents.file(path) ?? null
        basePath = path.replace('SKILL.md', '')
        break
      }
    }
  }

  if (!skillMdFile) {
    throw new Error('ZIP 包中未找到 SKILL.md 文件')
  }

  // 3. Parse SKILL.md
  const mdContent = await skillMdFile.async('string')
  const parsed = parseSkillMd(mdContent)
  if (!parsed) {
    throw new Error('SKILL.md 格式无效，缺少有效的 frontmatter（name / description）')
  }

  // 4. Collect text attachments with priority and size limits
  const MAX_ATTACHMENTS_SIZE = 500 * 1024   // 附件总计最大 500KB
  const MAX_ATTACHMENT_COUNT = 20            // 最多收集 20 个附件
  const MAX_SINGLE_ATTACHMENT_SIZE = 500 * 1024  // 单个附件最大 500KB
  const attachmentDirs = ['references/', 'templates/', 'assets/']

  // Priority function: lower number = higher priority
  function getAttachmentPriority(relativePath: string): number {
    if (relativePath.startsWith('references/') && /\.md$/i.test(relativePath)) return 1
    if (relativePath.startsWith('templates/') && /(index|readme)\.(md|txt|json)$/i.test(relativePath)) return 2
    if (relativePath.startsWith('references/')) return 3
    if (relativePath.startsWith('templates/')) return 4
    if (relativePath.startsWith('assets/')) return 5
    return 6  // other text files
  }

  // First pass: collect candidate paths with priority (without reading content)
  interface CandidateFile {
    path: string
    relativePath: string
    zipEntry: JSZip.JSZipObject
    priority: number
  }

  const candidates: CandidateFile[] = []

  for (const [path, zipEntry] of Object.entries(contents.files)) {
    if (zipEntry.dir) continue

    const relativePath = basePath ? path.replace(basePath, '') : path
    if (relativePath === 'SKILL.md') continue

    const isInAttachDir = attachmentDirs.some(d => relativePath.startsWith(d))
    const isTextFile = /\.(md|txt|json|yaml|yml|csv)$/i.test(relativePath)

    if (isInAttachDir || isTextFile) {
      candidates.push({
        path,
        relativePath,
        zipEntry,
        priority: getAttachmentPriority(relativePath),
      })
    }
  }

  // Sort by priority (ascending = most important first)
  candidates.sort((a, b) => a.priority - b.priority)

  // Second pass: read content in priority order, respecting size/count limits
  const attachments: SkillAttachment[] = []
  let totalAttachmentSize = 0

  for (const candidate of candidates) {
    if (attachments.length >= MAX_ATTACHMENT_COUNT) break
    try {
      const content = await candidate.zipEntry.async('string')
      if (content.length > MAX_SINGLE_ATTACHMENT_SIZE) continue
      if (totalAttachmentSize + content.length > MAX_ATTACHMENTS_SIZE) {
        console.warn(`跳过附件 ${candidate.relativePath}：累计大小超过限制`)
        continue
      }
      totalAttachmentSize += content.length
      attachments.push({ filename: candidate.relativePath, content })
    } catch {
      // skip binary / unreadable files
    }
  }

  // 5. Build Skill object
  const displayName = extractDisplayName(parsed.content) || parsed.frontmatter.name
  const now = new Date().toISOString().split('T')[0]

  const skill: Skill = {
    id: 'imported_' + Date.now(),
    name: parsed.frontmatter.name,
    displayName,
    description: parsed.frontmatter.description,
    content: parsed.content,
    attachments,
    category: 'scenario',
    icon: 'Package',
    author: 'user',
    tags: ['导入'],
    usageCount: 0,
    createdAt: now,
    updatedAt: now,
  }

  // 6. Pre-save size check: truncate if the serialized skill exceeds 2MB
  const skillJson = JSON.stringify(skill)
  const sizeKB = skillJson.length / 1024
  if (sizeKB > 2048) {
    skill.content = skill.content.substring(0, 50 * 1024) + '\n\n... (内容已截断，原始大小超过限制)'
    skill.attachments = skill.attachments.slice(0, 10)
  }

  return skill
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
