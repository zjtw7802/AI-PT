declare module 'pdf-parse' {
  interface PDFParseResult {
    numpages: number
    numrender: number
    info: Record<string, unknown>
    metadata: unknown
    version: string
    text: string
  }
  function pdfParse(buffer: Buffer): Promise<PDFParseResult>
  export default pdfParse
}
