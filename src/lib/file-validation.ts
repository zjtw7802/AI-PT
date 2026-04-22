/**
 * Unified file upload validation.
 * Centralizes accepted types, size limits, and error messages
 * so every file entry point (HomePage drag, DocumentUpload, Beautify) behaves consistently.
 */

/* ---- accepted extensions by context ---- */
export const DOCUMENT_EXTENSIONS = ['.doc', '.docx', '.pdf', '.txt', '.md'] as const
export const PPT_EXTENSIONS = ['.pptx', '.ppt', '.html', '.pdf'] as const

/* ---- MIME type allow-lists (best-effort; browsers may report empty for some types) ---- */
const DOCUMENT_MIMES = new Set([
  'application/msword',                                                    // .doc
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/pdf',                                                       // .pdf
  'text/plain',                                                            // .txt
  'text/markdown',                                                         // .md
  '',                                                                      // unknown — allow if extension matches
])

const PPT_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.presentationml.presentation', // .pptx
  'application/vnd.ms-powerpoint',                                             // .ppt
  'text/html',                                                                 // .html
  'application/pdf',                                                           // .pdf
  '',
])

/* ---- size limits ---- */
export const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024 // 20 MB
export const MAX_PPT_SIZE = 100 * 1024 * 1024 // 100 MB

/* ---- file count limit ---- */
export const MAX_FILE_COUNT = 10

/* ---- helpers ---- */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function getExtension(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot >= 0 ? name.slice(dot).toLowerCase() : ''
}

function getMimeSet(allowed: readonly string[]): Set<string> {
  // Determine which MIME set to use based on allowed extensions
  if (allowed.includes('.docx') || allowed.includes('.doc')) return DOCUMENT_MIMES
  if (allowed.includes('.pptx') || allowed.includes('.ppt')) return PPT_MIMES
  return new Set([''])
}

export interface FileValidationResult {
  valid: File[]
  errors: string[]
}

/**
 * Validate an array of files against allowed extensions, MIME types, and a size limit.
 *
 * @param files    - raw File objects (from drop / input)
 * @param allowed  - array of lowercase extensions including the dot, e.g. ['.docx', '.pdf']
 * @param maxSize  - maximum size in bytes
 * @param maxCount - maximum number of files (default: MAX_FILE_COUNT)
 */
export function validateFiles(
  files: File[],
  allowed: readonly string[],
  maxSize: number,
  maxCount: number = MAX_FILE_COUNT,
): FileValidationResult {
  const valid: File[] = []
  const errors: string[] = []

  if (files.length > maxCount) {
    errors.push(`一次最多上传 ${maxCount} 个文件，当前选择了 ${files.length} 个`)
    // Still validate the first maxCount files
    files = files.slice(0, maxCount)
  }

  const mimeSet = getMimeSet(allowed)

  for (const f of files) {
    const ext = getExtension(f.name)

    if (!allowed.includes(ext)) {
      errors.push(`「${f.name}」格式不支持（仅支持 ${allowed.join(' / ')}）`)
      continue
    }

    // MIME type check — skip if browser didn't provide a type (empty string is allowed)
    if (f.type && !mimeSet.has(f.type)) {
      errors.push(`「${f.name}」文件类型不匹配（MIME: ${f.type}）`)
      continue
    }

    if (f.size > maxSize) {
      errors.push(`「${f.name}」体积 ${formatFileSize(f.size)} 超过 ${formatFileSize(maxSize)} 上限`)
      continue
    }

    if (f.size === 0) {
      errors.push(`「${f.name}」为空文件`)
      continue
    }

    valid.push(f)
  }

  return { valid, errors }
}

/**
 * Check if a DragEvent contains file items (as opposed to text or other drag types).
 * Use this to show/hide drop zones appropriately.
 */
export function hasFileItems(e: React.DragEvent<HTMLElement>): boolean {
  if (e.dataTransfer.types.includes('Files')) return true
  // Some browsers include 'application/x-moz-file' for files
  return e.dataTransfer.types.some(t => t === 'application/x-moz-file')
}
