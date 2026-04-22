import type { ZodSchema } from 'zod'

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface LLMOptions {
  temperature?: number
  maxTokens?: number
  model?: string
}

/**
 * Abstract LLM provider interface.
 * Implementations handle provider-specific API calls.
 */
export interface LLMProvider {
  /** Free-form text completion */
  chat(messages: LLMMessage[], options?: LLMOptions): Promise<string>

  /**
   * Structured JSON completion with Zod validation.
   * Implementations should use JSON mode + parse + validate + retry on failure.
   */
  chatJSON<T>(messages: LLMMessage[], schema: ZodSchema<T>, options?: LLMOptions): Promise<T>

  /**
   * Streaming text completion.
   * Yields partial text chunks as they arrive from the LLM.
   */
  chatStream(messages: LLMMessage[], options?: LLMOptions): AsyncIterable<string>
}
