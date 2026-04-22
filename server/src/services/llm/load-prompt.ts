import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PROMPTS_DIR = resolve(__dirname, 'prompts')

const cache = new Map<string, string>()

/**
 * Load a prompt template from the prompts directory and
 * replace {{placeholder}} tokens with provided values.
 */
export function loadPrompt(name: string, vars: Record<string, string> = {}): string {
  let tpl = cache.get(name)
  if (!tpl) {
    tpl = readFileSync(resolve(PROMPTS_DIR, `${name}.txt`), 'utf-8')
    cache.set(name, tpl)
  }
  let result = tpl
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, value)
  }
  return result
}
