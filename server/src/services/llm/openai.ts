import OpenAI from 'openai'
import type { ZodSchema } from 'zod'
import type { LLMProvider, LLMMessage, LLMOptions } from './provider.js'
import { AppError } from '../../middleware/error-handler.js'

function extractJSON(raw: string): string {
  let text = raw.trim()

  // 1. 去除 markdown 代码块包裹 (```json ... ``` 或 ``` ... ```)
  const codeBlockMatch = text.match(/```(?:json)?\s*\n?([\s\S]*?)```/)
  if (codeBlockMatch) {
    text = codeBlockMatch[1].trim()
  }

  // 2. 如果开头有非JSON文字说明，尝试找到第一个 { 或 [
  if (!text.startsWith('{') && !text.startsWith('[')) {
    const firstBrace = text.indexOf('{')
    const firstBracket = text.indexOf('[')
    const start = firstBrace >= 0 && firstBracket >= 0
      ? Math.min(firstBrace, firstBracket)
      : Math.max(firstBrace, firstBracket)
    if (start >= 0) {
      text = text.slice(start)
    }
  }

  // 3. 如果末尾有非JSON文字，尝试找到最后一个 } 或 ]
  if (!text.endsWith('}') && !text.endsWith(']')) {
    const lastBrace = text.lastIndexOf('}')
    const lastBracket = text.lastIndexOf(']')
    const end = Math.max(lastBrace, lastBracket)
    if (end >= 0) {
      text = text.slice(0, end + 1)
    }
  }

  return text
}

export class OpenAIProvider implements LLMProvider {
  private client: OpenAI
  private defaultModel: string
  private defaultTemperature: number

  constructor() {
    this.client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || undefined,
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

  async *chatStream(messages: LLMMessage[], options?: LLMOptions): AsyncIterable<string> {
    try {
      const stream = await this.client.chat.completions.create({
        model: options?.model ?? this.defaultModel,
        temperature: options?.temperature ?? this.defaultTemperature,
        max_tokens: options?.maxTokens,
        messages,
        stream: true,
      })

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content
        if (content) {
          yield content
        }
      }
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
    const firstCallStart = Date.now()
    try {
      rawJSON = await callLLM()
    } catch (err) {
      if (err instanceof AppError) throw err
      this.handleOpenAIError(err)
    }
    console.log(`[LLM] 首次调用耗时: ${Date.now() - firstCallStart}ms`)

    let parsed: unknown
    try {
      const cleaned = extractJSON(rawJSON)
      parsed = JSON.parse(cleaned)
    } catch {
      // JSON parse failed — retry with error feedback
      console.warn(`[LLM] JSON解析失败。原始长度: ${rawJSON.length}, 前200字符: ${rawJSON.slice(0, 200)}, 后100字符: ${rawJSON.slice(-100)}`)
      return this.retryWithFeedback(messages, schema, `JSON解析失败，原始长度: ${rawJSON.length}, 前200字符: ${rawJSON.slice(0, 200)}, 后100字符: ${rawJSON.slice(-100)}`, options)
    }

    const result = schema.safeParse(parsed)
    if (result.success) {
      return result.data
    }

    // Zod validation failed — retry with error details
    const errorMsg = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ')
    console.warn(`[LLM] Zod校验失败，准备重试。原因: ${errorMsg}`)
    console.warn(`[LLM] Zod校验失败详情:`, JSON.stringify(result.error.issues, null, 2))
    return this.retryWithFeedback(messages, schema, `JSON结构校验失败: ${errorMsg}`, options)
  }

  private async retryWithFeedback<T>(
    messages: LLMMessage[],
    schema: ZodSchema<T>,
    errorDetail: string,
    options?: LLMOptions,
  ): Promise<T> {
    console.warn(`[LLM] Retrying due to: ${errorDetail}`)

    const retryStart = Date.now()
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
            content: `上一次输出有误: ${errorDetail}\n请严格按照以下格式输出纯JSON：\n1. 直接输出JSON对象，以 { 开头，以 } 结尾\n2. 不要包含 markdown 代码块标记（如三个反引号包裹的json块）\n3. "sections" 必须是数组\n4. 每个 slide 的 "type" 必须是：title/content/data/summary/transition/image 之一\n5. 每个 section 的 "arc_stage" 必须是：opening/background/core/tension/vision/closing 之一`,
          },
        ],
      })

      const content = response.choices[0]?.message?.content
      if (!content) {
        throw new AppError(502, 'LLM_EMPTY_RESPONSE', 'LLM 重试后仍返回空响应')
      }

      console.log(`[LLM] 重试调用耗时: ${Date.now() - retryStart}ms`)

      const cleaned = extractJSON(content)
      const parsed = JSON.parse(cleaned)
      const result = schema.safeParse(parsed)
      if (result.success) {
        console.log(`[LLM] 重试成功，总耗时: ${Date.now() - retryStart}ms`)
        return result.data
      }

      console.error(`[LLM] 重试后Zod仍校验失败:`, JSON.stringify(result.error.issues, null, 2))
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
      throw new AppError(429, 'LLM_RATE_LIMIT', 'LLM 请求频率超限，请稍后重试')
    }
    if (e.status === 401) {
      throw new AppError(502, 'LLM_AUTH_ERROR', 'LLM API Key 无效')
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
