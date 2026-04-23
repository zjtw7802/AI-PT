import { Router } from 'express'
import type { Request, Response, NextFunction } from 'express'
import { validate } from '../middleware/validate.js'
import { outlineGenerateSchema, outlineRefineSchema, outlineEditReqSchema, speakerNotesSchema } from '../shared/schemas.js'
import { wrapOk } from '../shared/types.js'
import { handleOutlineGenerate, handleOutlineRefine, handleOutlineEdit, handleGenerateSpeakerNotes } from '../services/outline-service.js'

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
  '/outline/generate/stream',
  validate(outlineGenerateSchema),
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
      sendEvent({ type: 'progress', message: '正在规划大纲结构...' })
      await new Promise((r) => setTimeout(r, 400))

      sendEvent({ type: 'progress', message: '正在生成内容...' })

      const result = await handleOutlineGenerate(req.body)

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

router.post(
  '/outline/edit',
  validate(outlineEditReqSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await handleOutlineEdit(req.body)
      res.json(wrapOk(result))
    } catch (err) {
      next(err)
    }
  },
)

router.post(
  '/outline/speaker-notes',
  validate(speakerNotesSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { sections, summaryData } = req.body
      const updatedSections = await handleGenerateSpeakerNotes(sections, summaryData)
      res.json(wrapOk({ sections: updatedSections }))
    } catch (err) {
      next(err)
    }
  },
)

export default router
