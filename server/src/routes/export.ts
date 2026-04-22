import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { exportSchema } from '../shared/schemas.js'
import { handleExport } from '../services/export/index.js'

const router = Router()

router.post(
  '/export',
  validate(exportSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { buffer, filename, mimeType } = await handleExport(req.body)
      res.set({
        'Content-Type': mimeType,
        'Content-Disposition': `attachment; filename="${encodeURIComponent(filename)}"`,
        'Content-Length': String(buffer.length),
      })
      res.send(buffer)
    } catch (err) {
      next(err)
    }
  },
)

export default router
