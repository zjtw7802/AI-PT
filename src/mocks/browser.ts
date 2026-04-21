/**
 * MSW browser worker — intercepts fetch() in the browser.
 *
 * This file is only imported in development mode.
 * See main.tsx for the conditional startup.
 */
import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

export const worker = setupWorker(...handlers)
