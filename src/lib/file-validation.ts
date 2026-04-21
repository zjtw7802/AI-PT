/**
 * Unified file upload validation.
 * Centralizes accepted types, size limits, and error messages
 * so every file entry point (HomePage drag, DocumentUpload, Beautify) behaves consistently.
 */

/* ---- accepted extensions by context ---- */
export const DOCUMENT_EXTENSIONS = ['.doc', '.docx', '.pdf', '.txt', '.md'] as const
export const PPT_EXTENSIONS = ['.pptx', '.ppt', '.html', '.pdf'] as const

/* ---- size limits ---- */
export const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024 // 20 MB
export const MAX_PPT_SIZE = 100 * 1024 * 1024 // 100 MB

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

export interface FileValidationResult {
  valid: File[]
  errors: string[]
}

/**
 * Validate an array of files against allowed extensions and a size limit.
 *
 * @param files    - raw File objects (from drop / input)
 * @param allowed  - array of lowercase extensions including the dot, e.g. ['.docx', '.pdf']
 * @param maxSize  - maximum size in bytes
 */
export function validateFiles(
  files: File[],
  allowed: readonly string[],
  maxSize: number,
): FileValidationResult {
  const valid: File[] = []
  const errors: string[] = []

  for (const f of files) {
    const ext = getExtension(f.name)

    if (!allowed.includes(ext)) {
      errors.push(`「${f.name}」格式不支持（仅支持 ${allowed.join(' / ')}）`)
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
