import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { documentToOutlineSchema } from '../shared/schemas.js'
import { upload } from '../middleware/upload.js'
import { wrapOk, wrapErr } from '../shared/types.js'
import { handleDocumentAnalyze, handleDocumentToOutline } from '../services/document-service.js'

const router = Router()

router.post(
  '/documents/analyze',
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        res.status(400).json(wrapErr('NO_FILE', '请上传文件'))
        return
      }
      const result = await handleDocumentAnalyze(req.file.buffer, req.file.originalname)
      res.json(wrapOk(result))
    } catch (err) {
      console.error('[Documents] 文档分析失败, 文件:', req.file?.originalname, '错误:', err)
      next(err)
    }
  },
)

router.post(
  '/documents/convert-to-outline',
  validate(documentToOutlineSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleDocumentToOutline(req.body)
      res.json(wrapOk(result))
    } catch (err) {
      console.error('[Documents] 文档转大纲失败, 错误:', err)
      next(err)
    }
  },
)

export default router
