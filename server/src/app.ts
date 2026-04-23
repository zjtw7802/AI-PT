import express from 'express'
import cors from 'cors'
import healthRouter from './routes/health.js'
import guidedRouter from './routes/guided.js'
import outlineRouter from './routes/outline.js'
import documentsRouter from './routes/documents.js'
import exportRouter from './routes/export.js'
import { errorHandler } from './middleware/error-handler.js'
import { wrapErr } from './shared/types.js'

export function createApp() {
  const app = express()

  // --- Global middleware ---
  app.use(cors())
  app.use(express.json({ limit: '50mb' }))

  // --- Routes ---
  const v1 = '/api/v1'
  app.use(v1, healthRouter)
  app.use(v1, guidedRouter)
  app.use(v1, outlineRouter)
  app.use(v1, documentsRouter)
  app.use(v1, exportRouter)

  // --- 404 ---
  app.use((_req, res) => {
    res.status(404).json(wrapErr('NOT_FOUND', '请求的资源不存在'))
  })

  // --- Error handler (must be last) ---
  app.use(errorHandler)

  return app
}
