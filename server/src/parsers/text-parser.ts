/**
 * Text/Markdown parser — simple UTF-8 buffer decode.
 */
export function parseText(buffer: Buffer): string {
  return buffer.toString('utf-8')
}
