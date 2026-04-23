/**
 * PDF export using Puppeteer.
 *
 * Reuses the server-side HTML generator and renders each slide
 * as a separate page in the resulting PDF.
 */

import puppeteer from 'puppeteer'
import { generateHtml } from './html-export.js'
import type { Section, ThemeConfig } from '../../shared/types.js'
import { AppError } from '../../middleware/error-handler.js'

export interface PdfExportOptions {
  sections: Section[]
  theme: ThemeConfig
  title?: string
  orientation?: 'landscape' | 'portrait'
}

const PDF_TIMEOUT_MS = 30000

export async function generatePDF(options: PdfExportOptions): Promise<Buffer> {
  const { sections, theme, title, orientation = 'landscape' } = options

  // 1. Reuse the existing HTML generator
  const htmlContent = generateHtml(sections, theme, title)

  // 2. Launch Puppeteer
  let browser
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })
  } catch (launchErr) {
    throw new AppError(
      500,
      'PUPPETEER_LAUNCH_FAILED',
      'PDF 导出服务暂不可用：无法启动浏览器引擎。请确认 Puppeteer 已正确安装，或联系管理员。',
    )
  }

  try {
    const page = await browser.newPage()

    // 3. Set viewport size (standard presentation ratio)
    if (orientation === 'landscape') {
      await page.setViewport({ width: 1280, height: 960 })
    } else {
      await page.setViewport({ width: 960, height: 1280 })
    }

    // 4. Load HTML content
    await page.setContent(htmlContent, {
      waitUntil: 'networkidle0',
      timeout: PDF_TIMEOUT_MS,
    })

    // 5. Inject print-specific CSS for page breaks
    //    The HTML generator wraps each slide in a <section> inside .slides
    await page.addStyleTag({
      content: `
        .slides section {
          page-break-after: always;
          page-break-inside: avoid;
        }
        .slides section:last-child {
          page-break-after: auto;
        }
        @page {
          size: ${orientation === 'landscape' ? '10in 7.5in' : '7.5in 10in'};
          margin: 0;
        }
        body { margin: 0; padding: 0; }
      `,
    })

    // 6. Generate PDF
    const pdfBuffer = await page.pdf({
      width: orientation === 'landscape' ? '10in' : '7.5in',
      height: orientation === 'landscape' ? '7.5in' : '10in',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      timeout: PDF_TIMEOUT_MS,
    })

    return Buffer.from(pdfBuffer)
  } catch (err) {
    // Wrap unexpected errors so the caller gets a clear message
    if (err instanceof AppError) {
      throw err
    }
    throw new AppError(
      500,
      'PDF_GENERATION_FAILED',
      `PDF 生成失败：${err instanceof Error ? err.message : String(err)}`,
    )
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}
