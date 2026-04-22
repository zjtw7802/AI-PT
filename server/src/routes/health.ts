import { Router } from 'express'
import { wrapOk } from '../shared/types.js'

const router = Router()

router.get('/health', (_req, res) => {
  res.json(wrapOk({ status: 'healthy', timestamp: new Date().toISOString() }))
})

export default router
