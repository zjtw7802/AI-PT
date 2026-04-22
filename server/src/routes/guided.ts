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

router.post(
  '/guided-creation/next-step/stream',
  validate(guidedNextStepSchema),
  async (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const sendEvent = (data: unknown) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`)
    }

    const onClientClose = () => {
      if (!res.writableEnded) {
        res.end()
      }
    }
    req.on('close', onClientClose)

    try {
      const result = await handleGuidedNextStep(req.body)

      // Stream content in small chunks for a typing effect
      const content = result.content
      const chunkSize = 3
      for (let i = 0; i < content.length; i += chunkSize) {
        if (req.destroyed || res.writableEnded) break
        const chunk = content.slice(i, i + chunkSize)
        sendEvent({ type: 'chunk', content: chunk })
        // Small delay to simulate real-time generation
        await new Promise((r) => setTimeout(r, 15))
      }

      if (!req.destroyed && !res.writableEnded) {
        sendEvent({ type: 'done', result })
      }
    } catch (err) {
      if (!req.destroyed && !res.writableEnded) {
        sendEvent({
          type: 'error',
          message: err instanceof Error ? err.message : 'Unknown error',
        })
      }
    } finally {
      req.off('close', onClientClose)
      if (!res.writableEnded) {
        res.end()
      }
    }
  },
)

export default router
