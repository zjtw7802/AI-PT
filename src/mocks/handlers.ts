/**
 * All MSW request handlers, aggregated from domain-specific modules.
 */
import { guidedHandlers } from './handlers/guided'
import { outlineHandlers } from './handlers/outline'
import { documentHandlers } from './handlers/documents'
import { projectHandlers } from './handlers/projects'
import { beautifyHandlers } from './handlers/beautify'
import { themeHandlers } from './handlers/themes'

export const handlers = [
  ...guidedHandlers,
  ...outlineHandlers,
  ...documentHandlers,
  ...projectHandlers,
  ...beautifyHandlers,
  ...themeHandlers,
]
