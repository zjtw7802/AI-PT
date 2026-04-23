import {
  LayoutTemplate, BarChart3, FileText, MessageSquare, ArrowRight, Image,
} from 'lucide-react'

/* ---------- data types ---------- */
export type SlideType = 'title' | 'content' | 'data' | 'summary' | 'transition' | 'image'

/* ---------- Rich Content Configs ---------- */

/** 图表配置 */
export interface ChartConfig {
  type: 'bar' | 'line' | 'pie' | 'radar' | 'funnel'
  title?: string
  data: { name: string; value: number }[]
  xLabel?: string
  yLabel?: string
}

/** 配图描述 */
export interface ImageConfig {
  description: string       // 图片语义描述
  searchKeywords: string[]  // 图片搜索关键词
  position: 'left' | 'right' | 'background' | 'center'
}

/** 幻灯片装饰图标配置 */
export interface SlideIconConfig {
  /** 图标库：chunk(直线几何) / tabler-filled(圆润填充) / tabler-outline(描边线条) */
  library: 'chunk' | 'tabler-filled' | 'tabler-outline'
  /** 图标名称（不含 .svg 后缀），如 "home", "chart-bar" */
  name: string
  /** HEX 颜色值，默认继承主题 primary 色 */
  color?: string
}

export interface SlideItem {
  id: string
  title: string
  type: SlideType
  points: string[]
  notes: string
  duration: number
  /** 图表配置 */
  chart?: ChartConfig
  /** 配图描述 */
  image?: ImageConfig
  /** 表格数据（行×列） */
  tableData?: string[][]
  /** 演讲备注（增强版，notes 保留向后兼容） */
  speakerNote?: string
  /** 内容密度 */
  contentDensity?: 'low' | 'medium' | 'high'
  /** 装饰图标 */
  icon?: SlideIconConfig
}

export interface Section {
  id: string
  title: string
  expanded: boolean
  slides: SlideItem[]
}

/* ---------- story phases ---------- */
export interface StoryPhase {
  label: string
  emoji: string
  colorVar: string
  intensity: number
  tip: string
}

export const STORY_PHASES: StoryPhase[] = [
  { label: '开场破冰', emoji: '🎬', colorVar: '--primary', intensity: 0.45, tip: '用一个引人入胜的开场白或关键数据抓住听众注意力' },
  { label: '铺设背景', emoji: '🔍', colorVar: '--info', intensity: 0.35, tip: '简洁清晰的背景信息，为核心论述铺好台阶' },
  { label: '核心论述', emoji: '⭐', colorVar: '--warning', intensity: 0.95, tip: '这是演讲高潮——用数据和案例构建最有力的论证' },
  { label: '制造张力', emoji: '⚡', colorVar: '--destructive', intensity: 0.65, tip: '坦诚面对挑战，配合解决方案展现你的思考深度' },
  { label: '展望愿景', emoji: '🚀', colorVar: '--success', intensity: 0.55, tip: '用清晰的计划和里程碑给听众信心与方向感' },
  { label: '收束共鸣', emoji: '🎯', colorVar: '--primary', intensity: 0.25, tip: '3 个要点总结，留一句令人印象深刻的结语' },
]

export function getStoryPhase(index: number, total: number): StoryPhase {
  if (total <= 0) return STORY_PHASES[0]
  if (total === 1) return STORY_PHASES[2]
  const r = index / (total - 1)
  if (r <= 0.1) return STORY_PHASES[0]
  if (r <= 0.3) return STORY_PHASES[1]
  if (r <= 0.55) return STORY_PHASES[2]
  if (r <= 0.75) return STORY_PHASES[3]
  if (r <= 0.9) return STORY_PHASES[4]
  return STORY_PHASES[5]
}

/* ---------- slide type metadata ---------- */
export const SLIDE_ICONS: Record<SlideType, typeof FileText> = {
  title: LayoutTemplate,
  content: FileText,
  data: BarChart3,
  summary: MessageSquare,
  transition: ArrowRight,
  image: Image,
}

export const SLIDE_TYPE_LABELS: Record<SlideType, string> = {
  title: '标题页',
  content: '内容页',
  data: '数据页',
  summary: '总结页',
  transition: '过渡页',
  image: '图片页',
}

/* ---------- helpers ---------- */
export function formatDuration(secs: number): string {
  if (secs <= 0) return '0秒'
  const m = Math.floor(secs / 60)
  const s = secs % 60
  if (m === 0) return `${s}秒`
  return s > 0 ? `${m}分${s}秒` : `${m}分钟`
}

/** Collision-safe unique ID generator */
let _nextId = 0
export function uid(prefix = 'id'): string {
  return `${prefix}_${++_nextId}_${Math.random().toString(36).slice(2, 7)}`
}

/** Catmull-Rom to SVG cubic bezier for smooth curves */
export function smoothLine(pts: { x: number; y: number }[]): string {
  if (pts.length < 2) return ''
  if (pts.length === 2) return `M${pts[0].x},${pts[0].y}L${pts[1].x},${pts[1].y}`
  let d = `M${pts[0].x},${pts[0].y}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    d += `C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6},${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6},${p2.x},${p2.y}`
  }
  return d
}

export function createMockOutline(): Section[] {
  return [
    {
      id: 's1', title: '开篇', expanded: true,
      slides: [
        { id: 'sl1', title: '封面页', type: 'title', points: ['汇报主题', '汇报人与日期', '公司/部门标识'], notes: '简短自我介绍，30秒内进入正题', duration: 30 },
        { id: 'sl2', title: '目录概览', type: 'content', points: ['本次汇报的主要模块', '预计各模块时间分配'], notes: '让听众提前了解结构', duration: 20 },
      ],
    },
    {
      id: 's2', title: '背景分析', expanded: true,
      slides: [
        { id: 'sl3', title: '项目/业务背景', type: 'content', points: ['市场环境概述', '战略目标回顾', '本期工作范围'], notes: '用数据开场，建立专业感', duration: 60 },
        { id: 'sl4', title: '关键数据总览', type: 'data', points: ['核心指标仪表盘', '同比/环比变化', '达标情况一览'], notes: '用图表让数据说话', duration: 45 },
      ],
    },
    {
      id: 's3', title: '核心内容', expanded: true,
      slides: [
        { id: 'sl5', title: '重点成果展示', type: 'content', points: ['成果一：描述与数据', '成果二：描述与数据', '成果三：描述与数据'], notes: '每个成果配一个具体数据点', duration: 90 },
        { id: 'sl6', title: '数据深度分析', type: 'data', points: ['趋势分析图', '对比分析', '根因分析'], notes: '展示洞察力，不只是罗列数据', duration: 75 },
        { id: 'sl7', title: '案例/亮点详情', type: 'image', points: ['典型案例说明', '实施过程回顾', '效果量化'], notes: '用故事增强说服力', duration: 60 },
      ],
    },
    {
      id: 's4', title: '问题与挑战', expanded: false,
      slides: [
        { id: 'sl8', title: '当前面临的挑战', type: 'content', points: ['挑战一及影响评估', '挑战二及影响评估', '风险等级说明'], notes: '坦诚面对问题，展现专业判断', duration: 60 },
        { id: 'sl9', title: '应对策略', type: 'content', points: ['短期应对措施', '中长期解决方案', '资源需求说明'], notes: '每个问题配一个解决方案', duration: 45 },
      ],
    },
    {
      id: 's5', title: '未来展望', expanded: false,
      slides: [
        { id: 'sl10', title: '下一阶段计划', type: 'content', points: ['目标设定', '关键里程碑', '时间节点'], notes: '用时间线展示清晰的行动计划', duration: 60 },
        { id: 'sl11', title: '资源与支持需求', type: 'content', points: ['人力需求', '预算需求', '决策支持需求'], notes: '向上级争取资源的关键页', duration: 30 },
      ],
    },
    {
      id: 's6', title: '结尾', expanded: false,
      slides: [
        { id: 'sl12', title: '要点总结', type: 'summary', points: ['核心成果回顾', '关键数据重述', '下一步行动要点'], notes: '3个要点以内，简洁有力', duration: 30 },
        { id: 'sl13', title: '谢谢 & Q&A', type: 'title', points: ['感谢语', '联系方式', 'Q&A 环节'], notes: '准备几个可能的提问', duration: 20 },
      ],
    },
  ]
}
