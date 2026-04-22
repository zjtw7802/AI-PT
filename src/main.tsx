import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ToastProvider } from '@/components/ui/toast'
import { ThemeProvider } from '@/lib/theme'
import App from './App'
import './index.css'

/**
 * Start MSW mock API layer in development mode.
 * The worker intercepts fetch() calls matching our API endpoints
 * and returns mock responses — no real backend needed.
 *
 * Set `VITE_ENABLE_MOCKS=true` to explicitly enable mocks during dev.
 */
async function startApp() {
  console.log('[APP] VITE_ENABLE_MOCKS =', import.meta.env.VITE_ENABLE_MOCKS)

  if (
    import.meta.env.DEV &&
    import.meta.env.VITE_ENABLE_MOCKS === 'true'
  ) {
    try {
      const { worker } = await import('./mocks/browser')
      await worker.start({
        onUnhandledRequest: 'bypass', // don't warn for non-API requests
        quiet: true,                  // suppress MSW startup logs
      })
      console.log('[MSW] Mock API layer active')
    } catch (err) {
      console.error('[MSW] Failed to start mock layer — app will run without mocks:', err)
    }
  }

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <BrowserRouter>
        <ThemeProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </ThemeProvider>
      </BrowserRouter>
    </React.StrictMode>,
  )
}

startApp()