/**
 * Export format dispatcher.
 *
 * Routes export requests to the appropriate generator (HTML / PPTX).
 */

import type { Section, SlideItem, ImageConfig, ThemeConfig, TemplateAnalysis } from '../../shared/types.js'
import { AppError } from '../../middleware/error-handler.js'
import { generateHtml } from './html-export.js'
import { generatePptx } from './pptx-export.js'
import { generatePDF } from './pdf-export.js'

export interface ExportReq {
  format: 'html' | 'pdf' | 'pptx' | 'png'
  sections: Section[]
  theme: ThemeConfig
  templateId?: string
  templateAnalysis?: TemplateAnalysis
  pptMasterTemplateId?: string
  title?: string
}

export interface ExportResult {
  buffer: Buffer
  filename: string
  mimeType: string
}

/**
 * 兜底：确保 content/summary 类型的 slide 有 image 字段。
 * 与 outline-service.ts 中的 ensureImageField 保持一致，
 * 防止大纲在修复前生成时 slides 缺少 image 字段，导致 prefetchImages 过滤到零张图片。
 */
function ensureImageField(slide: SlideItem): SlideItem {
  if (slide.image) return slide // 已有 image，不处理

  // 只为 content 和 summary 类型添加默认 image
  if (slide.type === 'content' || slide.type === 'summary') {
    const titleWords = slide.title.replace(/[：:，,。.！!？?]/g, ' ').trim()
    return {
      ...slide,
      image: {
        description: slide.title,
        searchKeywords: [titleWords, 'business', 'professional'],
        position: 'right' as const,
      } satisfies ImageConfig,
    }
  }

  return slide
}

/**
 * 对 sections 中所有 slides 执行 ensureImageField 兜底处理，并输出 image coverage 日志。
 */
function ensureSectionsImages(sections: Section[]): Section[] {
  const result = sections.map(section => ({
    ...section,
    slides: section.slides.map(ensureImageField),
  }))

  const addedCount = result.flatMap(s => s.slides).filter(s => s.image).length
  const totalCount = result.flatMap(s => s.slides).length
  console.log(`[Export] Image coverage: ${addedCount}/${totalCount} slides have image field`)

  return result
}

/**
 * Sanitize a title for use as a filename.
 */
function toFilename(title: string | undefined, ext: string): string {
  if (!title) return `presentation${ext}`
  const clean = title
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '') // illegal filename chars
    .replace(/\s+/g, '_')
    .slice(0, 100)
  return (clean || 'presentation') + ext
}

/**
 * Handle an export request — dispatch to the correct generator.
 */
export async function handleExport(req: ExportReq): Promise<ExportResult> {
  switch (req.format) {
    case 'html': {
      const sectionsWithImages = ensureSectionsImages(req.sections)
      const html = generateHtml(sectionsWithImages, req.theme, req.title)
      const buffer = Buffer.from(html, 'utf-8')
      return {
        buffer,
        filename: toFilename(req.title, '.html'),
        mimeType: 'text/html; charset=utf-8',
      }
    }

    case 'pptx': {
      const sectionsWithImages = ensureSectionsImages(req.sections)
      const buffer = await generatePptx(sectionsWithImages, req.theme, req.title, req.templateAnalysis, req.pptMasterTemplateId)
      return {
        buffer,
        filename: toFilename(req.title, '.pptx'),
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      }
    }

    case 'pdf': {
      const sectionsWithImages = ensureSectionsImages(req.sections)
      const pdfBuffer = await generatePDF({
        sections: sectionsWithImages,
        theme: req.theme,
        title: req.title,
        orientation: 'landscape',
      })
      return {
        buffer: pdfBuffer,
        filename: toFilename(req.title, '.pdf'),
        mimeType: 'application/pdf',
      }
    }

    case 'png':
      throw new AppError(
        400,
        'UNSUPPORTED_FORMAT',
        `${req.format.toUpperCase()} \u5bfc\u51fa\u5c1a\u672a\u652f\u6301\uff0c\u8bf7\u4f7f\u7528 HTML \u6216 PPTX \u683c\u5f0f`,
      )

    default:
      throw new AppError(400, 'INVALID_FORMAT', `\u672a\u77e5\u7684\u5bfc\u51fa\u683c\u5f0f: ${req.format}`)
  }
}
