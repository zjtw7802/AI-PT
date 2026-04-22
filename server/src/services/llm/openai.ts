import OpenAI from 'openai'
import type { ZodSchema } from 'zod'
import type { LLMProvider, LLMMessage, LLMOptions } from './provider.js'
import { AppError } from '../../middleware/error-handler.js'

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI
  private defaultModel: string
  private defaultTemperature: number

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
    this.defaultModel = process.env.LLM_MODEL || 'gpt-4o-mini'
    this.defaultTemperature = Number(process.env.LLM_TEMPERATURE) || 0.7
  }

  async chat(messages: LLMMessage[], options?: LLMOptions): Promise<string> {
    try {
      const response = await this.client.chat.completions.create({
        model: options?.model ?? this.defaultModel,
        temperature: options?.temperature ?? this.defaultTemperature,
        max_tokens: options?.maxTokens,
        messages,
      })

      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new AppError(502, 'LLM_EMPTY_RESPONSE', 'LLM 返回空响应')
      }
      return content
    } catch (err) {
      if (err instanceof AppError) throw err
      this.handleOpenAIError(err)
    }
  }

  async chatJSON<T>(
    messages: LLMMessage[],
    schema: ZodSchema<T>,
    options?: LLMOptions,
  ): Promise<T> {
    const callLLM = async (extraMessages: LLMMessage[] = []) => {
      const response = await this.client.chat.completions.create({
        model: options?.model ?? this.defaultModel,
        temperature: options?.temperature ?? this.defaultTemperature,
        max_tokens: options?.maxTokens,
        response_format: { type: 'json_object' },
        messages: [...messages, ...extraMessages],
      })

      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new AppError(502, 'LLM_EMPTY_RESPONSE', 'LLM 返回空响应')
      }
      return content
    }

    // First attempt
    let rawJSON: string
    try {
      rawJSON = await callLLM()
    } catch (err) {
      if (err instanceof AppError) throw err
      this.handleOpenAIError(err)
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(rawJSON)
    } catch {
      // JSON parse failed — retry with error feedback
      return this.retryWithFeedback(messages, schema, `JSON解析失败，原始内容: ${rawJSON.slice(0, 200)}`, options)
    }

    const result = schema.safeParse(parsed)
    if (result.success) {
      return result.data
    }

    // Zod validation failed — retry with error details
    const errorMsg = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ')
    return this.retryWithFeedback(messages, schema, `JSON结构校验失败: ${errorMsg}`, options)
  }

  private async retryWithFeedback<T>(
    messages: LLMMessage[],
    schema: ZodSchema<T>,
    errorDetail: string,
    options?: LLMOptions,
  ): Promise<T> {
    console.warn(`[LLM] Retrying due to: ${errorDetail}`)

    try {
      const response = await this.client.chat.completions.create({
        model: options?.model ?? this.defaultModel,
        temperature: Math.max((options?.temperature ?? this.defaultTemperature) - 0.2, 0),
        max_tokens: options?.maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          ...messages,
          {
            role: 'user' as const,
            content: `上一次输出有误: ${errorDetail}\n请严格按照要求的JSON格式重新输出。`,
          },
        ],
      })

      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new AppError(502, 'LLM_EMPTY_RESPONSE', 'LLM 重试后仍返回空响应')
      }

      const parsed = JSON.parse(content)
      const result = schema.safeParse(parsed)
      if (result.success) {
        return result.data
      }

      throw new AppError(502, 'LLM_PARSE_ERROR', 'LLM 返回数据结构不符合要求（重试后仍失败）', {
        zodErrors: result.error.issues,
      })
    } catch (err) {
      if (err instanceof AppError) throw err
      if (err instanceof SyntaxError) {
        throw new AppError(502, 'LLM_PARSE_ERROR', 'LLM 返回的 JSON 无法解析（重试后仍失败）')
      }
      this.handleOpenAIError(err)
    }
  }

  private handleOpenAIError(err: unknown): never {
    const e = err as { status?: number; code?: string; message?: string }
    if (e.status === 429) {
      throw new AppError(429, 'LLM_RATE_LIMIT', 'OpenAI 请求频率超限，请稍后重试')
    }
    if (e.status === 401) {
      throw new AppError(502, 'LLM_AUTH_ERROR', 'OpenAI API Key 无效')
    }
    console.error('[OpenAI Error]', e.message ?? err)
    throw new AppError(502, 'LLM_ERROR', `LLM 服务异常: ${e.message ?? '未知错误'}`)
  }
}

/** Singleton provider instance */
let _provider: LLMProvider | null = null

export function getLLMProvider(): LLMProvider {
  if (!_provider) {
    _provider = new OpenAIProvider()
  }
  return _provider
}
