import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { guidedNextStepSchema } from '../shared/schemas.js'
import { wrapOk } from '../shared/types.js'
import { handleGuidedNextStep } from '../services/guided-service.js'

const router = Router()

router.post(
  '/guided-creation/next-step',
  validate(guidedNextStepSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleGuidedNextStep(req.body)
      res.json(wrapOk(result))
    } catch (err) {
      next(err)
    }
  },
)

export default router
