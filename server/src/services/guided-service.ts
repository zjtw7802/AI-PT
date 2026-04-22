import { getLLMProvider } from './llm/openai.js'
import { loadPrompt } from './llm/load-prompt.js'
import { guidedNextStepResSchema } from '../shared/schemas.js'
import type { GuidedNextStepReq, GuidedNextStepRes } from '../shared/types.js'

export async function handleGuidedNextStep(
  req: GuidedNextStepReq,
): Promise<GuidedNextStepRes> {
  const llm = getLLMProvider()

  const systemPrompt = loadPrompt('guided-step', {
    step: String(req.step),
    summaryData: JSON.stringify(req.summaryData, null, 2),
  })

  // Build message history for LLM context
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    // Include recent conversation history (last 10 messages max)
    ...req.conversationHistory.slice(-10).map((msg) => ({
      role: (msg.role === 'ai' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: msg.content,
    })),
    { role: 'user' as const, content: req.userInput },
  ]

  return llm.chatJSON(messages, guidedNextStepResSchema, {
    temperature: 0.7,
  })
}
