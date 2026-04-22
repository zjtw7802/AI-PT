import mammoth from 'mammoth'

/**
 * DOCX parser — extracts raw text using mammoth.
 */
export async function parseDocx(buffer: Buffer): Promise<string> {
  const result = await mammoth.extractRawText({ buffer })
  return result.value
}
