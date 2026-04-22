import multer from 'multer'

const MAX_FILE_SIZE = (Number(process.env.MAX_FILE_SIZE_MB) || 20) * 1024 * 1024

const ALLOWED_MIMES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // .docx
  'application/msword', // .doc
  'text/plain',
  'text/markdown',
]

const ALLOWED_EXTENSIONS = ['.pdf', '.docx', '.doc', '.txt', '.md']

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter(_req, file, cb) {
    if (ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true)
      return
    }
    // 某些操作系统上 .docx 等文件可能被标记为 application/octet-stream，
    // 此时通过文件扩展名进行二次验证
    if (file.mimetype === 'application/octet-stream') {
      const ext = '.' + file.originalname.split('.').pop()?.toLowerCase()
      if (ext && ALLOWED_EXTENSIONS.includes(ext)) {
        cb(null, true)
        return
      }
    }
    cb(new Error(`不支持的文件类型: ${file.mimetype}`))
  },
})
