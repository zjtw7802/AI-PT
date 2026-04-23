/**
 * Export format dispatcher.
 *
 * Routes export requests to the appropriate generator (HTML / PPTX).
 */

import type { Section, ThemeConfig, TemplateAnalysis } from '../../shared/types.js'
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
      const html = generateHtml(req.sections, req.theme, req.title)
      const buffer = Buffer.from(html, 'utf-8')
      return {
        buffer,
        filename: toFilename(req.title, '.html'),
        mimeType: 'text/html; charset=utf-8',
      }
    }

    case 'pptx': {
      const buffer = await generatePptx(req.sections, req.theme, req.title, req.templateAnalysis, req.pptMasterTemplateId)
      return {
        buffer,
        filename: toFilename(req.title, '.pptx'),
        mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      }
    }

    case 'pdf': {
      const pdfBuffer = await generatePDF({
        sections: req.sections,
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
