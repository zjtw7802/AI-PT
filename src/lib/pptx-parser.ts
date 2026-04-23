/**
 * PPTX Template Parser
 *
 * Parses .pptx files (which are ZIP archives) to extract:
 * - Theme colors from ppt/theme/theme1.xml
 * - Font scheme from theme XML
 * - Slide layouts from ppt/slideLayouts/
 * - Slide masters from ppt/slideMasters/
 * - Slide count from ppt/slides/
 * - Fixed elements (logo, header/footer, cover/closing slides)
 * - Layout placeholder details & backgrounds
 *
 * Uses JSZip for archive handling and DOMParser for XML parsing.
 */

import JSZip from 'jszip'
import type {
  PPTTemplateAnalysis,
  PPTTemplateColor,
  PPTTemplateFont,
  PPTTemplateLayout,
  PPTTemplateFixedElements,
  PPTTemplateSlideSnapshot,
  PPTTemplateSlideElement,
  PPTTemplateLayoutPlaceholder,
} from './types'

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

/* ========== Unit & Path Helpers ========== */

/** Convert EMU (English Metric Units) to inches. 1 inch = 914400 EMU */
function emuToInch(emu: number): number {
  return emu / 914400
}

/**
 * Parse an OOXML .rels file and return a Map<relationshipId, targetPath>.
 * e.g. <Relationship Id="rId1" Target="../media/image1.png" />
 */
async function parseRels(zip: JSZip, relsPath: string): Promise<Map<string, string>> {
  const map = new Map<string, string>()
  try {
    const content = await zip.file(relsPath)?.async('string')
    if (!content) return map
    const doc = parseXml(content)
    const rels = findElements(doc, 'Relationship')
    for (const rel of rels) {
      const id = rel.getAttribute('Id')
      const target = rel.getAttribute('Target')
      if (id && target) {
        map.set(id, target)
      }
    }
  } catch {
    // Return empty map on failure
  }
  return map
}

/**
 * Resolve a target path from a .rels file relative to the source part.
 * e.g. relsPath = "ppt/slideMasters/_rels/slideMaster1.xml.rels", target = "../media/image1.png"
 * → resolves to "ppt/media/image1.png"
 */
function resolveRelsTarget(relsPath: string, target: string): string {
  if (target.startsWith('/')) return target.substring(1)
  // Derive source part directory: remove "_rels" suffix from the rels directory
  const relsDir = relsPath.substring(0, relsPath.lastIndexOf('/'))
  const sourceDir = relsDir.replace(/\/_rels$/, '')
  const parts = sourceDir.split('/')
  for (const seg of target.split('/')) {
    if (seg === '..') parts.pop()
    else if (seg !== '.') parts.push(seg)
  }
  return parts.join('/')
}

/**
 * Read an image file from the ZIP archive and return as base64 data URL.
 * Returns null if the image doesn't exist, is not a supported format, or exceeds 500KB.
 */
async function readImageAsBase64(zip: JSZip, imagePath: string): Promise<string | null> {
  try {
    const file = zip.file(imagePath)
    if (!file) return null

    // Determine MIME type from extension
    const ext = imagePath.split('.').pop()?.toLowerCase()
    const mimeMap: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      svg: 'image/svg+xml',
    }
    const mime = ext ? mimeMap[ext] : undefined
    if (!mime) return null

    // Read as Uint8Array and check size (500KB limit)
    const data = await file.async('uint8array')
    if (data.length > 500 * 1024) return null

    // Convert to base64
    let binary = ''
    for (let i = 0; i < data.length; i++) {
      binary += String.fromCharCode(data[i])
    }
    const base64 = btoa(binary)
    return `data:${mime};base64,${base64}`
  } catch {
    return null
  }
}

/**
 * Extract position and size from an <a:xfrm> element.
 * Returns { x, y, w, h } in inches (converted from EMU).
 */
function extractXfrm(element: Element): { x: number; y: number; w: number; h: number } | undefined {
  try {
    const xfrm = findFirstElement(element, 'xfrm')
    if (!xfrm) return undefined
    const off = findFirstElement(xfrm, 'off')
    const ext = findFirstElement(xfrm, 'ext')
    if (!off || !ext) return undefined
    const x = parseInt(off.getAttribute('x') || '0', 10)
    const y = parseInt(off.getAttribute('y') || '0', 10)
    const cx = parseInt(ext.getAttribute('cx') || '0', 10)
    const cy = parseInt(ext.getAttribute('cy') || '0', 10)
    return { x: emuToInch(x), y: emuToInch(y), w: emuToInch(cx), h: emuToInch(cy) }
  } catch {
    return undefined
  }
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

/* ========== Layout Extraction (Extended) ========== */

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

      // ---- Extract placeholder details ----
      const placeholders: PPTTemplateLayoutPlaceholder[] = []
      for (const sp of shapes) {
        try {
          const ph = findFirstElement(sp, 'ph')
          if (!ph) continue

          const phType = ph.getAttribute('type') || 'other'
          const pos = extractXfrm(sp)
          if (!pos) continue

          const placeholder: PPTTemplateLayoutPlaceholder = {
            type: phType,
            x: pos.x,
            y: pos.y,
            w: pos.w,
            h: pos.h,
          }

          // Font properties from <a:defRPr> or <a:rPr>
          const defRPr = findFirstElement(sp, 'defRPr') || findFirstElement(sp, 'rPr')
          if (defRPr) {
            const sz = defRPr.getAttribute('sz')
            if (sz) placeholder.fontSize = parseInt(sz, 10) / 100 // hundredths of a point → pt
            const b = defRPr.getAttribute('b')
            if (b === '1') placeholder.bold = true
            // Font color from <a:solidFill><a:srgbClr val="">
            const solidFill = findFirstElement(defRPr, 'solidFill')
            if (solidFill) {
              const srgbClr = findFirstElement(solidFill, 'srgbClr')
              if (srgbClr) {
                const val = srgbClr.getAttribute('val')
                if (val) placeholder.fontColor = normalizeHex(val)
              }
            }
          }

          // Alignment from <a:pPr algn="">
          const pPr = findFirstElement(sp, 'pPr')
          if (pPr) {
            const algn = pPr.getAttribute('algn')
            if (algn) {
              const algnMap: Record<string, string> = {
                l: 'left',
                ctr: 'center',
                r: 'right',
                just: 'left',
              }
              placeholder.align = algnMap[algn] || algn
            }
          }

          // Default text from <a:t>
          const textParts: string[] = []
          const tElements = findElements(sp, 't')
          for (const t of tElements) {
            const txt = t.textContent?.trim()
            if (txt) textParts.push(txt)
          }
          if (textParts.length > 0) {
            placeholder.text = textParts.join(' ')
          }

          placeholders.push(placeholder)
        } catch {
          // Skip individual placeholder on error
        }
      }

      // ---- Extract background ----
      let background: PPTTemplateLayout['background']
      try {
        const bg = findFirstElement(cSld || doc, 'bg')
        if (bg) {
          const bgPr = findFirstElement(bg, 'bgPr')
          if (bgPr) {
            // Solid fill background
            const solidFill = findFirstElement(bgPr, 'solidFill')
            if (solidFill) {
              const srgbClr = findFirstElement(solidFill, 'srgbClr')
              if (srgbClr) {
                const val = srgbClr.getAttribute('val')
                if (val) background = { color: normalizeHex(val) }
              }
            }
            // Image background (only if no solid fill found)
            if (!background) {
              const blipFill = findFirstElement(bgPr, 'blipFill')
              if (blipFill) {
                const blip = findFirstElement(blipFill, 'blip')
                if (blip) {
                  const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
                  if (embed) {
                    const relsPath = path
                      .replace('ppt/slideLayouts/', 'ppt/slideLayouts/_rels/')
                      .replace('.xml', '.xml.rels')
                    const rels = await parseRels(zip, relsPath)
                    const target = rels.get(embed)
                    if (target) {
                      const imagePath = resolveRelsTarget(relsPath, target)
                      const imageData = await readImageAsBase64(zip, imagePath)
                      if (imageData) background = { imageData }
                    }
                  }
                }
              }
            }
          }
        }
      } catch {
        // Skip background extraction on error
      }

      const layout: PPTTemplateLayout = {
        name: name || `版式 ${layouts.length + 1}`,
        type,
      }
      if (placeholders.length > 0) layout.placeholders = placeholders
      if (background) layout.background = background

      layouts.push(layout)
    } catch {
      // Skip invalid layout files
    }
  }

  return layouts
}

/* ========== Fixed Elements Extraction ========== */

/**
 * Extract logo image from slideMaster.
 * Heuristic: small images (< 2" in both dimensions) in corner regions are likely logos.
 */
async function extractLogo(zip: JSZip): Promise<PPTTemplateFixedElements['logo'] | undefined> {
  try {
    const masterPath = 'ppt/slideMasters/slideMaster1.xml'
    const masterContent = await zip.file(masterPath)?.async('string')
    if (!masterContent) return undefined

    const doc = parseXml(masterContent)
    const spTree = findFirstElement(doc, 'spTree')
    if (!spTree) return undefined

    // Parse rels for this slideMaster
    const relsPath = 'ppt/slideMasters/_rels/slideMaster1.xml.rels'
    const rels = await parseRels(zip, relsPath)

    type LogoCandidate = {
      imageData: string
      width: number
      height: number
      x: number
      y: number
      cornerScore: number
    }

    const candidates: LogoCandidate[] = []

    // Process <p:sp> elements with <a:blipFill> (image shapes)
    const shapes = findElements(spTree, 'sp')
    for (const sp of shapes) {
      try {
        const blipFill = findFirstElement(sp, 'blipFill')
        if (!blipFill) continue

        const blip = findFirstElement(blipFill, 'blip')
        if (!blip) continue

        const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
        if (!embed) continue

        const target = rels.get(embed)
        if (!target) continue

        const imagePath = resolveRelsTarget(relsPath, target)
        const imageData = await readImageAsBase64(zip, imagePath)
        if (!imageData) continue

        const pos = extractXfrm(sp)
        if (!pos) continue

        // Logo candidates should be < 2 inches in both dimensions
        if (pos.w > 2 || pos.h > 2) continue

        // Corner score: higher if positioned near corners (standard 10×7.5 inch slide)
        let cornerScore = 0
        if (pos.x < 2 || pos.x > 8) cornerScore += 1
        if (pos.y < 2 || pos.y > 5.5) cornerScore += 1

        candidates.push({
          imageData,
          width: pos.w,
          height: pos.h,
          x: pos.x,
          y: pos.y,
          cornerScore,
        })
      } catch {
        // Skip individual shape on error
      }
    }

    // Also check <p:pic> elements
    const pics = findElements(spTree, 'pic')
    for (const pic of pics) {
      try {
        const blipFill = findFirstElement(pic, 'blipFill')
        if (!blipFill) continue

        const blip = findFirstElement(blipFill, 'blip')
        if (!blip) continue

        const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
        if (!embed) continue

        const target = rels.get(embed)
        if (!target) continue

        const imagePath = resolveRelsTarget(relsPath, target)
        const imageData = await readImageAsBase64(zip, imagePath)
        if (!imageData) continue

        const pos = extractXfrm(pic)
        if (!pos) continue

        if (pos.w > 2 || pos.h > 2) continue

        let cornerScore = 0
        if (pos.x < 2 || pos.x > 8) cornerScore += 1
        if (pos.y < 2 || pos.y > 5.5) cornerScore += 1

        candidates.push({
          imageData,
          width: pos.w,
          height: pos.h,
          x: pos.x,
          y: pos.y,
          cornerScore,
        })
      } catch {
        // Skip individual pic on error
      }
    }

    // Fallback: try slideLayouts if no candidates found in slideMaster
    if (candidates.length === 0) {
      const layoutFiles = Object.keys(zip.files).filter(
        f => f.startsWith('ppt/slideLayouts/') && f.endsWith('.xml')
      )
      for (const layoutPath of layoutFiles) {
        try {
          const layoutContent = await zip.file(layoutPath)?.async('string')
          if (!layoutContent) continue

          const layoutDoc = parseXml(layoutContent)
          const layoutSpTree = findFirstElement(layoutDoc, 'spTree')
          if (!layoutSpTree) continue

          const layoutRelsPath = layoutPath
            .replace('ppt/slideLayouts/', 'ppt/slideLayouts/_rels/')
            .replace('.xml', '.xml.rels')
          const layoutRels = await parseRels(zip, layoutRelsPath)

          const layoutShapes = findElements(layoutSpTree, 'sp')
          const layoutPics = findElements(layoutSpTree, 'pic')

          const allImageElements = [...layoutShapes, ...layoutPics]
          for (const el of allImageElements) {
            const blipFill = findFirstElement(el, 'blipFill')
            if (!blipFill) continue
            const blip = findFirstElement(blipFill, 'blip')
            if (!blip) continue
            const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
            if (!embed) continue

            const target = layoutRels.get(embed)
            if (!target) continue

            const imagePath = resolveRelsTarget(layoutRelsPath, target)
            const imageData = await readImageAsBase64(zip, imagePath)
            if (!imageData) continue

            const pos = extractXfrm(el)
            if (!pos) continue
            if (pos.w > 2 || pos.h > 2) continue

            let cornerScore = 0
            if (pos.x < 2 || pos.x > 8) cornerScore += 1
            if (pos.y < 2 || pos.y > 5.5) cornerScore += 1

            candidates.push({
              imageData, width: pos.w, height: pos.h, x: pos.x, y: pos.y, cornerScore,
            })
          }

          // Stop after finding candidates in first layout
          if (candidates.length > 0) break
        } catch {
          // Skip this layout
        }
      }
    }

    if (candidates.length === 0) return undefined

    // Sort by corner score (descending), then by size (ascending) — prefer corner + small images
    candidates.sort((a, b) => {
      if (b.cornerScore !== a.cornerScore) return b.cornerScore - a.cornerScore
      return (a.width * a.height) - (b.width * b.height)
    })

    const best = candidates[0]
    return {
      imageData: best.imageData,
      width: best.width,
      height: best.height,
      x: best.x,
      y: best.y,
    }
  } catch {
    return undefined
  }
}

/**
 * Extract header/footer information from presentation.xml and slideMaster.
 */
async function extractHeaderFooter(zip: JSZip): Promise<PPTTemplateFixedElements['headerFooter'] | undefined> {
  try {
    let headerText: string | undefined
    let footerText: string | undefined
    let dateText: string | undefined
    let showSlideNumber: boolean | undefined

    // 1. Read ppt/presentation.xml for <p:hf> attributes
    const presContent = await zip.file('ppt/presentation.xml')?.async('string')
    if (presContent) {
      const presDoc = parseXml(presContent)
      const hfElements = findElements(presDoc, 'hf')
      for (const hf of hfElements) {
        // Attributes: hdr, ftr, dt, sldNum (1 = show, 0 = hide)
        if (hf.getAttribute('sldNum') === '1') showSlideNumber = true
      }
    }

    // 2. Read slideMaster1.xml for placeholder text
    const masterContent = await zip.file('ppt/slideMasters/slideMaster1.xml')?.async('string')
    if (masterContent) {
      const masterDoc = parseXml(masterContent)
      const spTree = findFirstElement(masterDoc, 'spTree')
      if (spTree) {
        const shapes = findElements(spTree, 'sp')
        for (const sp of shapes) {
          const ph = findFirstElement(sp, 'ph')
          if (!ph) continue

          const phType = ph.getAttribute('type')
          if (!phType) continue

          // Extract text from <a:t> elements
          const textParts: string[] = []
          const tElements = findElements(sp, 't')
          for (const t of tElements) {
            const txt = t.textContent?.trim()
            if (txt) textParts.push(txt)
          }
          const text = textParts.join(' ')

          switch (phType) {
            case 'ftr':
              if (text) footerText = text
              break
            case 'dt':
              if (text) dateText = text
              break
            case 'sldNum':
              showSlideNumber = true
              break
            case 'hdr':
              if (text) headerText = text
              break
          }
        }
      }
    }

    // Only return if we found something
    if (footerText === undefined && headerText === undefined
      && dateText === undefined && showSlideNumber === undefined) {
      return undefined
    }

    return {
      headerText,
      footerText,
      dateText,
      showSlideNumber,
    }
  } catch {
    return undefined
  }
}

/**
 * Extract a snapshot of a slide (background + elements).
 */
async function extractSlideSnapshot(zip: JSZip, slidePath: string): Promise<PPTTemplateSlideSnapshot | undefined> {
  try {
    const content = await zip.file(slidePath)?.async('string')
    if (!content) return undefined

    const doc = parseXml(content)
    const cSld = findFirstElement(doc, 'cSld')
    if (!cSld) return undefined

    const elements: PPTTemplateSlideElement[] = []

    // Derive the rels path for this slide
    const relsPath = slidePath
      .replace('ppt/slides/', 'ppt/slides/_rels/')
      .replace('ppt/slideMasters/', 'ppt/slideMasters/_rels/')
      .replace('.xml', '.xml.rels')
    const rels = await parseRels(zip, relsPath)

    // ---- Extract background ----
    let backgroundColor: string | undefined
    let backgroundImage: string | undefined

    const bg = findFirstElement(cSld, 'bg')
    if (bg) {
      const bgPr = findFirstElement(bg, 'bgPr')
      if (bgPr) {
        // Solid fill
        const solidFill = findFirstElement(bgPr, 'solidFill')
        if (solidFill) {
          const srgbClr = findFirstElement(solidFill, 'srgbClr')
          if (srgbClr) {
            const val = srgbClr.getAttribute('val')
            if (val) backgroundColor = normalizeHex(val)
          }
        }
        // Image background
        if (!backgroundColor) {
          const blipFill = findFirstElement(bgPr, 'blipFill')
          if (blipFill) {
            const blip = findFirstElement(blipFill, 'blip')
            if (blip) {
              const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
              if (embed) {
                const target = rels.get(embed)
                if (target) {
                  const imagePath = resolveRelsTarget(relsPath, target)
                  backgroundImage = await readImageAsBase64(zip, imagePath) || undefined
                }
              }
            }
          }
        }
      }
    }

    // ---- Extract elements from spTree ----
    const spTree = findFirstElement(cSld, 'spTree')
    if (spTree) {
      // Process <p:sp> elements (text boxes and shapes)
      const spElements = findElements(spTree, 'sp')
      for (const sp of spElements) {
        try {
          const pos = extractXfrm(sp)
          if (!pos) continue

          const txBody = findFirstElement(sp, 'txBody')
          const ph = findFirstElement(sp, 'ph')

          if (txBody) {
            // Text box element
            const textParts: string[] = []
            const tElements = findElements(txBody, 't')
            for (const t of tElements) {
              const txt = t.textContent?.trim()
              if (txt) textParts.push(txt)
            }

            // Font properties from <a:rPr>
            let fontSize: number | undefined
            let fontColor: string | undefined
            let bold: boolean | undefined
            let align: string | undefined

            const rPr = findFirstElement(txBody, 'rPr')
            if (rPr) {
              const sz = rPr.getAttribute('sz')
              if (sz) fontSize = parseInt(sz, 10) / 100 // hundredths of a point → pt

              const b = rPr.getAttribute('b')
              if (b === '1') bold = true

              const solidFill = findFirstElement(rPr, 'solidFill')
              if (solidFill) {
                const srgbClr = findFirstElement(solidFill, 'srgbClr')
                if (srgbClr) {
                  const val = srgbClr.getAttribute('val')
                  if (val) fontColor = normalizeHex(val)
                }
              }
            }

            // Alignment from <a:pPr>
            const pPr = findFirstElement(txBody, 'pPr')
            if (pPr) {
              const algn = pPr.getAttribute('algn')
              if (algn) {
                const algnMap: Record<string, string> = {
                  l: 'left', ctr: 'center', r: 'right', just: 'left',
                }
                align = algnMap[algn] || algn
              }
            }

            elements.push({
              type: 'text',
              x: pos.x,
              y: pos.y,
              w: pos.w,
              h: pos.h,
              text: textParts.join(' ') || undefined,
              fontSize,
              fontColor,
              bold,
              align,
            })
          } else if (!ph) {
            // Shape element (no text body, no placeholder) — check for fill
            const spPr = findFirstElement(sp, 'spPr')
            if (spPr) {
              const solidFill = findFirstElement(spPr, 'solidFill')
              if (solidFill) {
                const srgbClr = findFirstElement(solidFill, 'srgbClr')
                if (srgbClr) {
                  const val = srgbClr.getAttribute('val')
                  if (val) {
                    elements.push({
                      type: 'shape',
                      x: pos.x,
                      y: pos.y,
                      w: pos.w,
                      h: pos.h,
                      fillColor: normalizeHex(val),
                    })
                  }
                }
              }
            }
          }
        } catch {
          // Skip individual element on error
        }
      }

      // Process <p:pic> elements (images)
      const picElements = findElements(spTree, 'pic')
      for (const pic of picElements) {
        try {
          const pos = extractXfrm(pic)
          if (!pos) continue

          const blipFill = findFirstElement(pic, 'blipFill')
          if (!blipFill) continue

          const blip = findFirstElement(blipFill, 'blip')
          if (!blip) continue

          const embed = blip.getAttribute('r:embed') || blip.getAttribute('embed')
          if (!embed) continue

          const target = rels.get(embed)
          if (!target) continue

          const imagePath = resolveRelsTarget(relsPath, target)
          const imageData = await readImageAsBase64(zip, imagePath)

          elements.push({
            type: 'image',
            x: pos.x,
            y: pos.y,
            w: pos.w,
            h: pos.h,
            imageData: imageData || undefined,
          })
        } catch {
          // Skip individual element on error
        }
      }
    }

    return {
      backgroundImage,
      backgroundColor,
      elements,
    }
  } catch {
    return undefined
  }
}

/**
 * Extract cover (first) and closing (last) slide snapshots.
 * Skip closing if the template has ≤ 2 slides to avoid overlap with cover.
 */
async function extractSpecialSlides(zip: JSZip): Promise<{
  coverSlide?: PPTTemplateSlideSnapshot
  closingSlide?: PPTTemplateSlideSnapshot
}> {
  try {
    const slideFiles = Object.keys(zip.files)
      .filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f))
      .sort((a, b) => {
        const numA = parseInt(a.match(/slide(\d+)\.xml$/)?.[1] || '0', 10)
        const numB = parseInt(b.match(/slide(\d+)\.xml$/)?.[1] || '0', 10)
        return numA - numB
      })

    if (slideFiles.length === 0) return {}

    const coverSlide = await extractSlideSnapshot(zip, slideFiles[0])

    let closingSlide: PPTTemplateSlideSnapshot | undefined
    if (slideFiles.length > 2) {
      closingSlide = await extractSlideSnapshot(zip, slideFiles[slideFiles.length - 1])
    }

    return { coverSlide, closingSlide }
  } catch {
    return {}
  }
}

/**
 * Extract all fixed elements from the template.
 */
async function extractFixedElements(zip: JSZip): Promise<PPTTemplateFixedElements> {
  const [logo, headerFooter, specialSlides] = await Promise.all([
    extractLogo(zip),
    extractHeaderFooter(zip),
    extractSpecialSlides(zip),
  ])

  return {
    logo,
    headerFooter,
    coverSlide: specialSlides.coverSlide,
    closingSlide: specialSlides.closingSlide,
  }
}

/* ========== Main Parse Function ========== */

export interface ParseProgress {
  phase: 'reading' | 'theme' | 'layouts' | 'fixedElements' | 'slides' | 'done'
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
  onProgress?.({ phase: 'layouts', progress: 55, message: '分析版式结构...' })
  const layouts = await extractLayouts(zip)

  // Count slide masters
  const masterFiles = Object.keys(zip.files).filter(
    f => f.startsWith('ppt/slideMasters/') && f.endsWith('.xml')
  )

  // Phase 4: Extract fixed elements
  onProgress?.({ phase: 'fixedElements', progress: 70, message: '提取固定元素...' })
  const fixedElements = await extractFixedElements(zip)

  // Phase 5: Count slides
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
    fixedElements,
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
