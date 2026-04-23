import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { exportSchema } from '../shared/schemas.js'
import { handleExport } from '../services/export/index.js'
import { getPptMasterTemplates } from '../services/export/ppt-master-templates.js'
import { getChartThemes } from '../services/export/chart-themes.js'

const router = Router()

/**
 * GET /api/v1/export/ppt-master-templates
 * List all available ppt-master built-in templates.
 */
router.get(
  '/export/ppt-master-templates',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const templates = getPptMasterTemplates()
      res.json({ ok: true, data: templates })
    } catch (err) {
      next(err)
    }
  },
)

/**
 * GET /api/v1/export/chart-themes
 * List all available chart themes extracted from ppt-master templates.
 */
router.get(
  '/export/chart-themes',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const themes = getChartThemes()
      res.json({ ok: true, data: themes })
    } catch (err) {
      next(err)
    }
  },
)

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
