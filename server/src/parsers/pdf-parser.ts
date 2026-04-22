import pdfParse from 'pdf-parse'
import { AppError } from '../middleware/error-handler.js'

/**
 * PDF parser — extracts text content using pdf-parse.
 */
export async function parsePdf(buffer: Buffer): Promise<string> {
  try {
    const result = await pdfParse(buffer)
    if (!result.text || result.text.trim().length === 0) {
      throw new AppError(422, 'PDF_NO_TEXT', 'PDF 文件无法提取文本（可能是扫描件或图片 PDF）')
    }
    return result.text
  } catch (err) {
    if (err instanceof AppError) throw err
    const msg = (err as Error).message ?? ''
    if (msg.includes('encrypt') || msg.includes('password')) {
      throw new AppError(422, 'PDF_ENCRYPTED', '不支持加密的 PDF 文件，请先解除密码保护')
    }
    throw new AppError(422, 'PDF_PARSE_ERROR', `PDF 解析失败: ${msg}`)
  }
}
