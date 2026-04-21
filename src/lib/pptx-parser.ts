/**
 * PPTX Template Parser
 *
 * Parses .pptx files (which are ZIP archives) to extract:
 * - Theme colors from ppt/theme/theme1.xml
 * - Font scheme from theme XML
 * - Slide layouts from ppt/slideLayouts/
 * - Slide masters from ppt/slideMasters/
 * - Slide count from ppt/slides/
 *
 * Uses JSZip for archive handling and DOMParser for XML parsing.
 */

import JSZip from 'jszip'
import type { PPTTemplateAnalysis, PPTTemplateColor, PPTTemplateFont, PPTTemplateLayout } from './types'

/* ========== Color Helpers ========== */

/** Convert Office "srgbClr" hex (e.g. "4472C4") to "#4472C4" */
function normalizeHex(hex: string): string {
  hex = hex.replace('#', '').toUpperCase()
  if (hex.length === 6) return '#' + hex
  if (hex.length === 8) return '#' + hex.slice(0, 6)
  return '#' + hex
}

/** Map Office theme color names to usage categories */
const THEME_COLOR_MAP: Record<string, { usage: PPTTemplateColor['usage']; name: string }> = {
  dk1: { usage: 'text', name: '深色文字 1' },
  lt1: { usage: 'background', name: '浅色背景 1' },
  dk2: { usage: 'text', name: '深色文字 2' },
  lt2: { usage: 'background', name: '浅色背景 2' },
  accent1: { usage: 'primary', name: '主题色 1' },
  accent2: { usage: 'accent', name: '强调色 2' },
  accent3: { usage: 'accent', name: '强调色 3' },
  accent4: { usage: 'accent', name: '强调色 4' },
  accent5: { usage: 'accent', name: '强调色 5' },
  accent6: { usage: 'accent', name: '强调色 6' },
  hlink: { usage: 'other', name: '超链接' },
  folHlink: { usage: 'other', name: '已访问链接' },
}

/* ========== XML Parsing Helpers ========== */

function parseXml(xmlStr: string): Document {
  const parser = new DOMParser()
  return parser.parseFromString(xmlStr, 'application/xml')
}

/**
 * querySelector with namespace support.
 * Office XML uses namespaces like a:, r:, p: etc.
 * DOMParser in browsers doesn't handle ns prefixes in querySelector well,
 * so we use getElementsByTagName with local name matching.
 */
function findElements(doc: Document | Element, localName: string): Element[] {
  // Try both with and without namespace prefix
  const all = doc.getElementsByTagName('*')
  const results: Element[] = []
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === localName) {
      results.push(all[i])
    }
  }
  return results
}

function findFirstElement(doc: Document | Element, localName: string): Element | null {
  const elements = findElements(doc, localName)
  return elements.length > 0 ? elements[0] : null
}

/* ========== Theme Color Extraction ========== */

function extractThemeColors(themeDoc: Document): PPTTemplateColor[] {
  const colors: PPTTemplateColor[] = []

  // Find the <a:clrScheme> element
  const clrScheme = findFirstElement(themeDoc, 'clrScheme')
  if (!clrScheme) return colors

  for (const [tagName, meta] of Object.entries(THEME_COLOR_MAP)) {
    const el = findFirstElement(clrScheme, tagName)
    if (!el) continue

    // Look for <a:srgbClr val="XXXXXX" /> or <a:sysClr lastClr="XXXXXX" />
    const srgb = findFirstElement(el, 'srgbClr')
    const sysClr = findFirstElement(el, 'sysClr')

    let hex = ''
    if (srgb) {
      hex = srgb.getAttribute('val') || ''
    } else if (sysClr) {
      hex = sysClr.getAttribute('lastClr') || sysClr.getAttribute('val') || ''
    }

    if (hex) {
      colors.push({
        name: meta.name,
        hex: normalizeHex(hex),
        usage: meta.usage,
      })
    }
  }

  return colors
}

/* ========== Font Extraction ========== */

function extractThemeFonts(themeDoc: Document): PPTTemplateFont[] {
  const fonts: PPTTemplateFont[] = []

  // <a:majorFont> → heading, <a:minorFont> → body
  const majorFont = findFirstElement(themeDoc, 'majorFont')
  const minorFont = findFirstElement(themeDoc, 'minorFont')

  if (majorFont) {
    // <a:latin typeface="Calibri Light" />
    const latin = findFirstElement(majorFont, 'latin')
    const ea = findFirstElement(majorFont, 'ea')
    const fontName = latin?.getAttribute('typeface') || ea?.getAttribute('typeface')
    if (fontName) {
      fonts.push({ name: fontName, usage: 'heading' })
    }
    // Also check for East Asian font
    if (ea) {
      const eaName = ea.getAttribute('typeface')
      if (eaName && eaName !== fontName) {
        fonts.push({ name: eaName, usage: 'heading' })
      }
    }
  }

  if (minorFont) {
    const latin = findFirstElement(minorFont, 'latin')
    const ea = findFirstElement(minorFont, 'ea')
    const fontName = latin?.getAttribute('typeface') || ea?.getAttribute('typeface')
    if (fontName) {
      fonts.push({ name: fontName, usage: 'body' })
    }
    if (ea) {
      const eaName = ea.getAttribute('typeface')
      if (eaName && eaName !== fontName) {
        fonts.push({ name: eaName, usage: 'body' })
      }
    }
  }

  return fonts
}

/* ========== Theme Name Extraction ========== */

function extractThemeName(themeDoc: Document): string {
  const themeEl = findFirstElement(themeDoc, 'theme')
  return themeEl?.getAttribute('name') || '未命名主题'
}

/* ========== Layout Extraction ========== */

async function extractLayouts(zip: JSZip): Promise<PPTTemplateLayout[]> {
  const layouts: PPTTemplateLayout[] = []
  const layoutFiles = Object.keys(zip.files).filter(
    f => f.startsWith('ppt/slideLayouts/') && f.endsWith('.xml')
  )

  for (const path of layoutFiles.slice(0, 20)) {
    try {
      const content = await zip.file(path)?.async('string')
      if (!content) continue

      const doc = parseXml(content)
      // <p:cSld name="Title Slide"> has the layout name
      const cSld = findFirstElement(doc, 'cSld')
      const name = cSld?.getAttribute('name') || ''

      // Determine type from the layout element attributes
      const spTree = findFirstElement(doc, 'spTree')
      const shapes = spTree ? findElements(spTree, 'sp') : []
      const hasTitle = shapes.some(sp => {
        const ph = findFirstElement(sp, 'ph')
        return ph?.getAttribute('type') === 'title' || ph?.getAttribute('type') === 'ctrTitle'
      })
      const hasBody = shapes.some(sp => {
        const ph = findFirstElement(sp, 'ph')
        return ph?.getAttribute('type') === 'body' || ph?.getAttribute('idx') !== null
      })

      let type = '自定义'
      if (name.toLowerCase().includes('title') || name.includes('标题')) type = '标题页'
      else if (name.toLowerCase().includes('blank') || name.includes('空白')) type = '空白'
      else if (name.toLowerCase().includes('section') || name.includes('节')) type = '节标题'
      else if (name.toLowerCase().includes('two') || name.includes('两栏')) type = '两栏内容'
      else if (name.toLowerCase().includes('comparison') || name.includes('比较')) type = '对比'
      else if (name.toLowerCase().includes('content') || name.includes('内容')) type = '内容页'
      else if (hasTitle && hasBody) type = '标题+内容'
      else if (hasTitle) type = '仅标题'

      layouts.push({ name: name || `版式 ${layouts.length + 1}`, type })
    } catch {
      // Skip invalid layout files
    }
  }

  return layouts
}

/* ========== Main Parse Function ========== */

export interface ParseProgress {
  phase: 'reading' | 'theme' | 'layouts' | 'slides' | 'done'
  progress: number
  message: string
}

export async function parsePPTXTemplate(
  file: File,
  onProgress?: (p: ParseProgress) => void
): Promise<PPTTemplateAnalysis> {
  // Phase 1: Read ZIP
  onProgress?.({ phase: 'reading', progress: 10, message: '正在读取文件...' })
  const arrayBuffer = await file.arrayBuffer()
  const zip = await JSZip.loadAsync(arrayBuffer)

  // Phase 2: Extract theme
  onProgress?.({ phase: 'theme', progress: 30, message: '解析主题配色与字体...' })
  let colors: PPTTemplateColor[] = []
  let fonts: PPTTemplateFont[] = []
  let themeName = '默认主题'

  // Find theme file (usually ppt/theme/theme1.xml)
  const themeFiles = Object.keys(zip.files).filter(
    f => f.startsWith('ppt/theme/') && f.endsWith('.xml')
  )

  if (themeFiles.length > 0) {
    const themeXml = await zip.file(themeFiles[0])?.async('string')
    if (themeXml) {
      const themeDoc = parseXml(themeXml)
      colors = extractThemeColors(themeDoc)
      fonts = extractThemeFonts(themeDoc)
      themeName = extractThemeName(themeDoc)
    }
  }

  // Phase 3: Extract layouts
  onProgress?.({ phase: 'layouts', progress: 60, message: '分析版式结构...' })
  const layouts = await extractLayouts(zip)

  // Count slide masters
  const masterFiles = Object.keys(zip.files).filter(
    f => f.startsWith('ppt/slideMasters/') && f.endsWith('.xml')
  )

  // Phase 4: Count slides
  onProgress?.({ phase: 'slides', progress: 85, message: '统计幻灯片信息...' })
  const slideFiles = Object.keys(zip.files).filter(
    f => f.startsWith('ppt/slides/slide') && f.endsWith('.xml') && !f.includes('slideLayout') && !f.includes('slideMaster')
  )

  onProgress?.({ phase: 'done', progress: 100, message: '解析完成' })

  return {
    colors,
    fonts,
    layouts,
    masterCount: masterFiles.length,
    slideCount: slideFiles.length,
    themeName,
  }
}

/**
 * Validate that a file is a valid PPTX
 */
export function validatePPTXFile(file: File): { valid: boolean; error?: string } {
  const maxSize = 100 * 1024 * 1024 // 100MB
  const validTypes = [
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint',
  ]
  const validExts = ['.pptx', '.ppt']

  if (file.size > maxSize) {
    return { valid: false, error: '文件大小超过 100MB 限制' }
  }

  const ext = '.' + file.name.split('.').pop()?.toLowerCase()
  if (!validExts.includes(ext)) {
    return { valid: false, error: '请上传 .pptx 格式的文件' }
  }

  if (ext === '.ppt') {
    return { valid: false, error: '暂不支持旧版 .ppt 格式，请转换为 .pptx 后上传' }
  }

  // Note: We can't fully validate MIME type in all browsers, so rely on extension
  if (file.type && !validTypes.includes(file.type) && file.type !== 'application/octet-stream' && file.type !== '') {
    // Some browsers report different MIME types, so be lenient
  }

  return { valid: true }
}

/**
 * Generate a CSS-compatible color string from template analysis
 * for use in the HTML generator
 */
export function getTemplateThemeConfig(analysis: PPTTemplateAnalysis): {
  primary: string
  bg: string
  text: string
  accent: string
  fontHeading: string
  fontBody: string
} {
  const primary = analysis.colors.find(c => c.usage === 'primary')?.hex || '#4472C4'
  const bg = analysis.colors.find(c => c.usage === 'background')?.hex || '#FFFFFF'
  const text = analysis.colors.find(c => c.usage === 'text')?.hex || '#000000'
  const accent = analysis.colors.find(c => c.usage === 'accent')?.hex || primary
  const fontHeading = analysis.fonts.find(f => f.usage === 'heading')?.name || 'Calibri'
  const fontBody = analysis.fonts.find(f => f.usage === 'body')?.name || 'Calibri'

  return { primary, bg, text, accent, fontHeading, fontBody }
}
