import mammoth from 'mammoth'
import { AppError } from '../middleware/error-handler.js'

/**
 * DOCX parser — extracts raw text using mammoth.
 */
export async function parseDocx(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer })

    if (result.messages?.length) {
      console.warn('[DOCX] mammoth warnings:', result.messages)
    }

    if (!result.value || result.value.trim().length === 0) {
      throw new AppError(422, 'DOCX_NO_TEXT', 'DOCX 文件无法提取文本，文件可能为空或损坏')
    }

    return result.value
  } catch (err) {
    if (err instanceof AppError) throw err
    const msg = (err as Error).message ?? ''
    if (msg.includes('corrupted') || msg.includes('invalid')) {
      throw new AppError(422, 'DOCX_CORRUPTED', 'DOCX 文件已损坏或格式无效')
    }
    throw new AppError(422, 'DOCX_PARSE_ERROR', `DOCX 解析失败: ${msg}`)
  }
}
