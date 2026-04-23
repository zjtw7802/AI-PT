/* ========== Rich Content Types ========== */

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

/** 内容密度 */
export type ContentDensity = 'low' | 'medium' | 'high'

/* ========== Skill Types (aligned with Qoder SKILL.md standard) ========== */

/**
 * SKILL.md Frontmatter — YAML 头信息
 * 对齐 Qoder 标准：name (小写连字符, max 64 chars) + description (第三人称, max 1024 chars)
 */
export interface SkillFrontmatter {
  /** 唯一标识，小写字母+数字+连字符，max 64 chars，如 "quarterly-okr-review" */
  name: string
  /** 简要描述：第三人称，包含 WHAT（做什么）+ WHEN（何时使用），max 1024 chars */
  description: string
}

/**
 * Skill 文件结构中可选的附件引用
 */
export interface SkillAttachment {
  /** 文件名，如 reference.md, examples.md */
  filename: string
  /** 文件内容 (Markdown) */
  content: string
}

/**
 * 完整的 Skill 数据模型
 *
 * 存储格式对齐 SKILL.md 标准:
 * ---
 * name: skill-name
 * description: Brief description...
 * ---
 * # Skill Name
 * ## Instructions
 * ...
 *
 * 同时兼容 PPT 生成场景的扩展字段
 */
export interface Skill {
  /** 内部存储 ID */
  id: string
  /* ===== SKILL.md Frontmatter ===== */
  /** name: 小写连字符格式，如 "financial-report" */
  name: string
  /** description: 第三人称描述 WHAT + WHEN */
  description: string
  /* ===== SKILL.md Body ===== */
  /** Markdown 正文内容 (## Instructions, ## Examples 等) */
  content: string
  /* ===== 附件（对应 SKILL.md 目录下的额外文件） ===== */
  attachments: SkillAttachment[]
  /* ===== PPT 场景扩展元数据 ===== */
  /** 显示名称（中文友好名，用于 UI 展示） */
  displayName: string
  /** 分类 */
  category: 'structure' | 'style' | 'industry' | 'scenario'
  /** 图标 (lucide icon name) */
  icon: string
  /** 来源 */
  author: 'system' | 'user'
  /** 标签 */
  tags: string[]
  /** 创建时间 */
  createdAt: string
  /** 更新时间 */
  updatedAt: string
  /** 使用计数 */
  usageCount: number
}

/** 旧版兼容：从 Skill.content 中解析出的结构化信息（用于 UI 展示） */
export interface SkillParsedMeta {
  sections: { title: string; slideCount: number; description: string }[]
  stylePreset: string
  promptHints: string
  samplePoints: string[]
  suggestedDuration: number
  suggestedSlides: number
}

/* ========== User Profile Types ========== */
export interface UserProfile {
  name: string
  company: string
  department: string
  role: string
  industry: string
  bio: string
  commonAudiences: string[]
  preferredStyle: string
  preferredTheme: string
  defaultDuration: string
  language: string
}

/* ========== Preference Learning Types ========== */
export interface UserPreference {
  key: string
  value: string
  category: 'style' | 'content' | 'audience' | 'theme' | 'duration' | 'general'
  count: number // how many times this preference was observed
  lastUsed: string
}

/* ========== PPT Template Types ========== */
export interface PPTTemplateColor {
  name: string
  hex: string
  usage: 'primary' | 'accent' | 'background' | 'text' | 'other'
}

export interface PPTTemplateFont {
  name: string
  usage: 'heading' | 'body'
}

export interface PPTTemplateLayoutPlaceholder {
  type: string           // 'title' | 'body' | 'subtitle' | 'picture' | 'chart' | 'table' | 'footer' | 'date' | 'slideNum' | 'other'
  x: number              // 位置x（英寸）
  y: number              // 位置y（英寸）
  w: number              // 宽度（英寸）
  h: number              // 高度（英寸）
  fontSize?: number
  fontColor?: string     // HEX
  bold?: boolean
  align?: string         // 'left' | 'center' | 'right'
  text?: string          // 占位符中的默认文本
}

export interface PPTTemplateLayout {
  name: string
  type: string
  /** 版式中的占位符详细信息 */
  placeholders?: PPTTemplateLayoutPlaceholder[]
  /** 背景信息 */
  background?: {
    color?: string        // HEX
    imageData?: string    // base64 data URL
  }
}

/* ========== PPT Template Fixed Elements Types ========== */

/** 模板幻灯片元素 */
export interface PPTTemplateSlideElement {
  type: 'text' | 'image' | 'shape'
  x: number
  y: number
  w: number
  h: number
  text?: string
  fontSize?: number
  fontColor?: string
  bold?: boolean
  align?: string
  imageData?: string  // base64 for image type
  fillColor?: string  // for shape type
}

/** 模板幻灯片快照 */
export interface PPTTemplateSlideSnapshot {
  backgroundImage?: string   // base64 data URL
  backgroundColor?: string   // HEX
  elements: PPTTemplateSlideElement[]
}

/** 模板固定元素（Logo、页眉页脚、开头/结束页） */
export interface PPTTemplateFixedElements {
  logo?: {
    imageData: string       // base64 data URL
    width: number           // 英寸
    height: number          // 英寸
    x: number               // 位置x（英寸）
    y: number               // 位置y（英寸）
  }
  headerFooter?: {
    headerText?: string
    footerText?: string
    dateText?: string
    showSlideNumber?: boolean
  }
  coverSlide?: PPTTemplateSlideSnapshot
  closingSlide?: PPTTemplateSlideSnapshot
}

export interface PPTTemplateAnalysis {
  /** 提取的配色方案 */
  colors: PPTTemplateColor[]
  /** 字体方案 */
  fonts: PPTTemplateFont[]
  /** 版式列表 */
  layouts: PPTTemplateLayout[]
  /** 幻灯片母版数量 */
  masterCount: number
  /** 幻灯片总页数 */
  slideCount: number
  /** 主题名称 */
  themeName: string
  /** 模板固定元素 */
  fixedElements?: PPTTemplateFixedElements
}

export interface PPTTemplate {
  id: string
  /** 用户自定义名称 */
  name: string
  /** 描述 */
  description: string
  /** 来源公司/团队 */
  company: string
  /** 原始文件名 */
  originalFileName: string
  /** 文件大小 (字节) */
  fileSize: number
  /** AI 解析结果 */
  analysis: PPTTemplateAnalysis
  /** 标签 */
  tags: string[]
  /** 是否为默认模板 */
  isDefault: boolean
  createdAt: string
  updatedAt: string
  usageCount: number
}

/* ========== Category labels ========== */
export const SKILL_CATEGORIES: Record<Skill['category'], { label: string; color: string }> = {
  structure: { label: '结构模板', color: 'hsl(230, 80%, 56%)' },
  style: { label: '风格预设', color: 'hsl(280, 70%, 56%)' },
  industry: { label: '行业方案', color: 'hsl(150, 60%, 40%)' },
  scenario: { label: '场景技能', color: 'hsl(24, 90%, 56%)' },
}

export const STYLE_PRESETS: Record<string, string> = {
  business: '正式商务',
  tech: '科技现代',
  creative: '创意设计',
  minimal: '简约清晰',
  academic: '学术严谨',
}
