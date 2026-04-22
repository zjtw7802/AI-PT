import 'dotenv/config'
import { createApp } from './app.js'

const PORT = Number(process.env.PORT) || 3001
const app = createApp()

const server = app.listen(PORT, () => {
  console.log(`[server] listening on http://localhost:${PORT}`)
  if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === 'sk-your-key-here') {
    console.warn('[server] ⚠ OPENAI_API_KEY not configured — LLM endpoints will fail')
  }
})

// Graceful shutdown
function shutdown() {
  console.log('[server] shutting down...')
  server.close(() => process.exit(0))
  setTimeout(() => process.exit(1), 5000)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
