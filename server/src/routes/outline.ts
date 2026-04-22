import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { outlineGenerateSchema, outlineRefineSchema } from '../shared/schemas.js'
import { wrapOk } from '../shared/types.js'
import { handleOutlineGenerate, handleOutlineRefine } from '../services/outline-service.js'

const router = Router()

router.post(
  '/outline/generate',
  validate(outlineGenerateSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleOutlineGenerate(req.body)
      res.json(wrapOk(result))
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/outline/refine',
  validate(outlineRefineSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleOutlineRefine(req.body)
      res.json(wrapOk(result))
    } catch (err) {
      next(err)
    }
  },
)

export default router
