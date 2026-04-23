/**
 * AI image generation service using Alibaba DashScope (qwen-image-2.0).
 *
 * Calls the DashScope multimodal-generation API to generate images
 * from text prompts. This is NOT an OpenAI-compatible endpoint;
 * it requires a direct HTTP call to the DashScope REST API.
 *
 * The returned image URL is valid for only 24 hours, so callers must
 * download it immediately (via downloadImage in image-service).
 *
 * Environment variables:
 *   DASHSCOPE_IMAGE_KEY  — optional, dedicated API key (takes priority)
 *   OPENAI_API_KEY       — fallback key when DASHSCOPE_IMAGE_KEY is absent
 *   QWEN_IMAGE_MODEL     — model name, default "qwen-image-2.0-pro"
 */

/* ================================================================
 * Types
 * ================================================================ */

interface GenImageResult {
  url: string
  width: number
  height: number
}

interface DashScopeImageResponse {
  output?: {
    choices?: Array<{
      message?: {
        content?: Array<{
          image?: string
        }>
      }
    }>
  }
  message?: string
  code?: string
}

/* ================================================================
 * Configuration
 * ================================================================ */

const DASHSCOPE_IMAGE_URL =
  'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation'

const GEN_IMAGE_TIMEOUT_MS = 30_000  // 30s — image generation is slow
const MAX_PROMPT_LENGTH = 800         // DashScope prompt limit

/** PPT-oriented size: 16:9 aspect ratio */
const IMAGE_WIDTH = 2688
const IMAGE_HEIGHT = 1536

/* ================================================================
 * Public API
 * ================================================================ */

/**
 * Generate an image using DashScope qwen-image-2.0.
 *
 * @param keywords  Search keywords that describe the desired image.
 * @returns The generated image metadata, or null on failure.
 */
export async function generateImageWithQwen(
  keywords: string[],
): Promise<GenImageResult | null> {
  const apiKey = process.env.DASHSCOPE_IMAGE_KEY || process.env.OPENAI_API_KEY
  if (!apiKey) return null

  const model = process.env.QWEN_IMAGE_MODEL || 'qwen-image-2.0-pro'

  // Build a PPT-friendly prompt from keywords
  const prompt = buildPrompt(keywords)

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), GEN_IMAGE_TIMEOUT_MS)

  try {
    const body = {
      model,
      input: {
        messages: [
          {
            role: 'user',
            content: [{ text: prompt }],
          },
        ],
      },
      parameters: {
        size: `${IMAGE_WIDTH}*${IMAGE_HEIGHT}`,
        n: 1,
        negative_prompt: '低分辨率，低画质，肢体畸形，手指畸形，文字变形',
        prompt_extend: true,
        watermark: false,
      },
    }

    console.log(`[gen-image] Calling DashScope ${model} with prompt: ${prompt.slice(0, 100)}...`)

    const response = await fetch(DASHSCOPE_IMAGE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      console.warn(`[gen-image] DashScope returned ${response.status}: ${text.slice(0, 200)}`)
      return null
    }

    const data = (await response.json()) as DashScopeImageResponse

    // Check for API-level errors
    if (data.code) {
      console.warn(`[gen-image] DashScope error ${data.code}: ${data.message}`)
      return null
    }

    const imageUrl = data.output?.choices?.[0]?.message?.content?.[0]?.image
    if (!imageUrl) {
      console.warn('[gen-image] No image URL in DashScope response')
      return null
    }

    console.log(`[gen-image] Image generated successfully: ${imageUrl.slice(0, 80)}...`)

    return {
      url: imageUrl,
      width: IMAGE_WIDTH,
      height: IMAGE_HEIGHT,
    }
  } catch (err) {
    if ((err as Error).name === 'AbortError') {
      console.warn('[gen-image] Request timed out after 30s')
    } else {
      console.warn('[gen-image] Failed:', (err as Error).message)
    }
    return null
  } finally {
    clearTimeout(timer)
  }
}

/* ================================================================
 * Helpers
 * ================================================================ */

/**
 * Build a PPT-friendly prompt from keywords.
 * Adds descriptive context for professional presentation imagery.
 */
function buildPrompt(keywords: string[]): string {
  const base = keywords.join(', ')
  const suffix = '，商务风格，高清，专业，适用于PPT演示文稿配图，16:9宽屏构图'
  let prompt = base + suffix

  // Truncate to DashScope's 800-character limit
  if (prompt.length > MAX_PROMPT_LENGTH) {
    prompt = prompt.slice(0, MAX_PROMPT_LENGTH)
  }

  return prompt
}
