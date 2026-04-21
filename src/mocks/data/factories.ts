/**
 * Mock data factories — provide realistic seed data for MSW handlers.
 *
 * Each factory returns fresh copies so handlers can mutate in-memory state
 * without cross-test pollution.
 */

import type { Section } from '@/components/outline/types'
import type { SummaryData, ChatMessage, ThemeConfig } from '@/lib/project-store'
import type {
  DiagnosticItem, ProjectSummary, DocumentAnalyzeRes,
} from '@/api/types'

/* ================================================================
 * ID Generators
 * ================================================================ */
let _seq = 0
export const mockId = (prefix = 'mock') => `${prefix}_${++_seq}_${Math.random().toString(36).slice(2, 6)}`

/** Reset the sequence counter — useful in test teardown */
export function resetMockSeq() { _seq = 0 }

/* ================================================================
 * Guided Creation — step-based AI responses
 * ================================================================ */
export interface GuidedStepResponse {
  content: string
  options?: string[]
  summaryUpdate: Partial<SummaryData>
  canAdvance: boolean
}

const GUIDED_RESPONSES: Record<number, (input: string) => GuidedStepResponse> = {
  0: (input) => ({
    content: `"${input}"——这是一个很好的方向。\n\n为了让 PPT 更有针对性，你希望重点突出哪些方面？可以多选或自己描述。`,
    options: ['业绩达成情况', '问题与挑战分析', '未来计划与展望', '数据分析与洞察', '项目进展汇报', '让我自己描述'],
    summaryUpdate: { theme: input },
    canAdvance: true,
  }),
  1: (input) => ({
    content: `好的，重点聚焦在"${input}"。\n\n接下来确认一下，这个汇报是面向谁的？不同听众的关注点不同，我会据此调整内容策略和语言风格。`,
    options: ['公司高层 / CEO', '部门领导 / 直属上级', '团队成员 / 同事', '外部客户 / 合作伙伴'],
    summaryUpdate: { keyPoints: [input] },
    canAdvance: true,
  }),
  2: (input) => ({
    content: `面向「${input}」的汇报，我会注意用更${input.includes('高层') || input.includes('CEO') ? '凝练、数据导向' : '清晰、详细'}的表达方式。\n\n预计汇报时长是多少？这会影响 PPT 的页数和信息密度。`,
    options: ['5 分钟（精简汇报）', '10 分钟（常规汇报）', '15 分钟（详细汇报）', '30 分钟（深度报告）'],
    summaryUpdate: { audience: input },
    canAdvance: true,
  }),
  3: (input) => ({
    content: `${input}，我会合理控制页数和信息密度。\n\n还有什么需要在 PPT 中体现的关键信息吗？比如：\n• 具体的数据指标\n• 成功案例\n• 需要对比的内容\n\n可以直接输入补充，也可以选择下方选项。`,
    options: ['包含具体数据图表', '展示成功案例', '加入对比分析', '暂时没有，继续下一步'],
    summaryUpdate: { duration: input },
    canAdvance: true,
  }),
  4: (input) => ({
    content: `${input === '暂时没有，继续下一步' ? '没问题！' : `已记录："${input}"。`}\n\n最后一个问题——你希望什么样的演示风格？这将决定整体的视觉调性和文案语气。`,
    options: ['正式商务', '简洁精炼', '数据驱动', '叙事故事型'],
    summaryUpdate: input !== '暂时没有，继续下一步' ? { additionalInfo: [input] } : {},
    canAdvance: true,
  }),
  5: (input) => ({
    content: `太好了！所有信息已收集完毕 ✅\n\n请查看右侧的「信息汇总」面板，确认所有内容无误。\n\n确认后点击下方的「生成大纲」按钮，我就开始为你规划 PPT 结构。`,
    summaryUpdate: { style: input },
    canAdvance: true,
  }),
}

export function getGuidedResponse(step: number, input: string): GuidedStepResponse {
  const handler = GUIDED_RESPONSES[step]
  if (!handler) {
    return { content: '信息已更新。', summaryUpdate: {}, canAdvance: true }
  }
  return handler(input)
}

/* ================================================================
 * Outline — mock section generation
 * ================================================================ */
export function createMockSections(summaryData?: SummaryData): Section[] {
  const theme = summaryData?.theme ?? 'Q1 财务分析汇报'
  return [
    {
      id: mockId('sec'), title: '开篇', expanded: true,
      slides: [
        { id: mockId('sl'), title: theme, type: 'title', points: ['汇报人与日期', '公司/部门标识'], notes: '简短自我介绍', duration: 30 },
        { id: mockId('sl'), title: '目录概览', type: 'content', points: ['主要模块', '时间分配'], notes: '', duration: 20 },
      ],
    },
    {
      id: mockId('sec'), title: '背景分析', expanded: true,
      slides: [
        { id: mockId('sl'), title: '业务背景', type: 'content', points: ['市场环境概述', '战略目标回顾', '本期工作范围'], notes: '', duration: 60 },
        { id: mockId('sl'), title: '关键数据总览', type: 'data', points: ['核心指标仪表盘', '同比/环比变化', '达标情况'], notes: '', duration: 45 },
      ],
    },
    {
      id: mockId('sec'), title: '核心内容', expanded: true,
      slides: [
        { id: mockId('sl'), title: '重点成果展示', type: 'content', points: ['成果一', '成果二', '成果三'], notes: '', duration: 90 },
        { id: mockId('sl'), title: '数据深度分析', type: 'data', points: ['趋势分析', '对比分析', '根因分析'], notes: '', duration: 75 },
        { id: mockId('sl'), title: '典型案例', type: 'image', points: ['案例说明', '实施过程', '效果量化'], notes: '', duration: 60 },
      ],
    },
    {
      id: mockId('sec'), title: '问题与挑战', expanded: false,
      slides: [
        { id: mockId('sl'), title: '面临的挑战', type: 'content', points: ['挑战一', '挑战二', '风险等级'], notes: '', duration: 60 },
        { id: mockId('sl'), title: '应对策略', type: 'content', points: ['短期应对', '长期方案', '资源需求'], notes: '', duration: 45 },
      ],
    },
    {
      id: mockId('sec'), title: '未来展望', expanded: false,
      slides: [
        { id: mockId('sl'), title: '下一阶段计划', type: 'content', points: ['目标设定', '关键里程碑', '时间节点'], notes: '', duration: 60 },
      ],
    },
    {
      id: mockId('sec'), title: '结尾', expanded: false,
      slides: [
        { id: mockId('sl'), title: '要点总结', type: 'summary', points: ['核心成果回顾', '关键数据重述', '行动要点'], notes: '', duration: 30 },
        { id: mockId('sl'), title: '谢谢 & Q&A', type: 'title', points: ['感谢语', 'Q&A'], notes: '', duration: 20 },
      ],
    },
  ]
}

/* ================================================================
 * Document Analysis — mock parse result
 * ================================================================ */
export function createMockDocumentAnalysis(): DocumentAnalyzeRes {
  return {
    summary: [
      '文档涉及 Q1 财务数据分析，含营收、利润、成本等核心指标',
      '包含 12 组关键数据表格和 3 个趋势分析图',
      '结论部分提出 5 项改进建议和 Q2 目标',
    ],
    keyPoints: ['营收同比增长 15%', '净利润率提升 2.3pp', '成本控制成效显著'],
    documentSections: [
      { title: '业绩总览', content: '营收总额 ¥2.8 亿...', isNumericData: true, isList: false },
      { title: '收入分析', content: '产品收入占比 65%...', isNumericData: true, isList: false },
      { title: '成本控制', content: '运营成本下降 8%...', isNumericData: false, isList: true },
    ],
    tables: [],
    confidence: 85,
  }
}

/* ================================================================
 * Beautify — mock diagnostics
 * ================================================================ */
export function createMockDiagnostics(): DiagnosticItem[] {
  return [
    { category: 'style', label: '配色方案', score: 45, afterScore: 88, suggestions: ['统一主色调', '减少颜色种类至3-4种', '增加配色对比度'] },
    { category: 'style', label: '字体排版', score: 60, afterScore: 92, suggestions: ['统一标题字体为微软雅黑', '正文行距调整为1.5倍', '减少字体种类'] },
    { category: 'style', label: '视觉一致性', score: 55, afterScore: 90, suggestions: ['统一页面边距', '对齐元素网格', '统一图标风格'] },
    { category: 'logic', label: '逻辑连贯性', score: 70, afterScore: 85, suggestions: ['增加过渡页', '补充章节引导语'] },
    { category: 'logic', label: '信息密度', score: 40, afterScore: 82, suggestions: ['每页不超过6个要点', '数据页增加图表'] },
    { category: 'logic', label: '重点突出度', score: 55, afterScore: 87, suggestions: ['关键数据加大加粗', '使用对比色标注重点'] },
  ]
}

/* ================================================================
 * Project History — mock project summaries
 * ================================================================ */
export function createMockProjectList(): ProjectSummary[] {
  const now = new Date()
  return [
    { id: mockId('proj'), name: 'Q1 财务分析汇报', source: 'guided', status: 'exported', slideCount: 13, createdAt: new Date(now.getTime() - 2 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 86400000).toISOString(), themeId: 'business-blue' },
    { id: mockId('proj'), name: '产品发布会演示', source: 'guided', status: 'preview', slideCount: 18, createdAt: new Date(now.getTime() - 5 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 3 * 86400000).toISOString(), themeId: 'energy-orange' },
    { id: mockId('proj'), name: '技术架构评审', source: 'document', status: 'outline', slideCount: 10, createdAt: new Date(now.getTime() - 7 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 7 * 86400000).toISOString(), themeId: 'tech-gray' },
    { id: mockId('proj'), name: '年度工作总结', source: 'guided', status: 'exported', slideCount: 22, createdAt: new Date(now.getTime() - 14 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 10 * 86400000).toISOString(), themeId: 'minimal-white' },
    { id: mockId('proj'), name: '部门预算规划', source: 'document', status: 'collecting', slideCount: 0, createdAt: new Date(now.getTime() - 1 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 1 * 86400000).toISOString(), themeId: 'business-blue' },
    { id: mockId('proj'), name: '竞品分析报告', source: 'ppt-optimize', status: 'exported', slideCount: 15, createdAt: new Date(now.getTime() - 21 * 86400000).toISOString(), updatedAt: new Date(now.getTime() - 20 * 86400000).toISOString(), themeId: 'tech-gray' },
  ]
}

/* ================================================================
 * Themes
 * ================================================================ */
export const MOCK_THEMES: ThemeConfig[] = [
  { id: 'business-blue', name: '商务蓝', primary: 'hsl(230, 80%, 56%)', bg: 'hsl(228, 24%, 6%)', text: 'hsl(220, 20%, 95%)' },
  { id: 'tech-gray', name: '科技灰', primary: 'hsl(220, 14%, 50%)', bg: 'hsl(220, 20%, 10%)', text: 'hsl(220, 20%, 90%)' },
  { id: 'minimal-white', name: '简约白', primary: 'hsl(230, 80%, 56%)', bg: 'hsl(0, 0%, 100%)', text: 'hsl(224, 40%, 10%)' },
  { id: 'energy-orange', name: '活力橙', primary: 'hsl(24, 90%, 56%)', bg: 'hsl(20, 20%, 8%)', text: 'hsl(30, 20%, 95%)' },
]
