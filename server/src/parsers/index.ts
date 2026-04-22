import { extname } from 'path'
import { parseText } from './text-parser.js'
import { parseDocx } from './docx-parser.js'
import { parsePdf } from './pdf-parser.js'
import { AppError } from '../middleware/error-handler.js'

/**
 * Dispatch document parsing based on file extension.
 */
export async function parseDocument(buffer: Buffer, filename: string): Promise<string> {
  const ext = extname(filename).toLowerCase()

  switch (ext) {
    case '.txt':
    case '.md':
      return parseText(buffer)
    case '.doc':
    case '.docx':
      return parseDocx(buffer)
    case '.pdf':
      return parsePdf(buffer)
    default:
      throw new AppError(400, 'UNSUPPORTED_FORMAT', `不支持的文件格式: ${ext}`)
  }
}
