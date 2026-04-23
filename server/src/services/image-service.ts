/**
 * Image search and download service.
 *
 * Searches AI-generated images (primary) → Unsplash → Pexels → Lorem Picsum
 * for images matching slide keywords, then downloads them as Buffers for
 * embedding into PPTX.
 *
 * Graceful degradation chain:
 *   1. qwen-image (AI generation, requires DashScope/OpenAI API key)
 *   2. Unsplash  (requires API key)
 *   3. Pexels    (requires API key)
 *   4. Lorem Picsum (free, no key, but random images)
 *   5. SVG placeholder (completely offline, zero dependency)
 */

import { generateImageWithQwen } from './llm/gen-image.js'

/* ================================================================
 * Types
 * ================================================================ */

export interface ImageSearchResult {
  url: string           // 图片下载URL
  thumbnailUrl: string  // 缩略图URL
  width: number
  height: number
  alt: string           // 描述文本
  source: 'qwen-image' | 'unsplash' | 'pexels' | 'picsum'
}

/* ================================================================
 * Configuration
 * ================================================================ */

const DOWNLOAD_TIMEOUT_MS = 8000  // 8s timeout for image downloads (Picsum redirects can be slow)
const SEARCH_TIMEOUT_MS = 8000    // 8s timeout for API searches
const MAX_CONCURRENT = 3          // max concurrent image fetches

/* ================================================================
 * Search — try Unsplash first, then Pexels
 * ================================================================ */

/**
 * Search for an image matching the given keywords.
 * Tries Unsplash first, then falls back to Pexels.
 * Returns null if no API keys configured or all searches fail.
 */
export async function searchImage(keywords: string[]): Promise<ImageSearchResult | null> {
  const query = keywords.join(' ')
  if (!query.trim()) return null

  // 0. Try AI-generated image via DashScope qwen-image-2.0
  try {
    const genResult = await generateImageWithQwen(keywords)
    if (genResult) {
      return {
        url: genResult.url,
        thumbnailUrl: genResult.url,  // AI-generated images have no separate thumbnail
        width: genResult.width,
        height: genResult.height,
        alt: query,
        source: 'qwen-image',
      }
    }
  } catch {
    /* fallback to Unsplash */
  }

  // 1. Try Unsplash (requires API Key)
  const unsplashKey = process.env.UNSPLASH_ACCESS_KEY
  if (unsplashKey) {
    try {
      const result = await searchUnsplash(query, unsplashKey)
      if (result) return result
    } catch {
      /* fallback to Pexels */
    }
  }

  // 2. Try Pexels (requires API Key)
  const pexelsKey = process.env.PEXELS_API_KEY
  if (pexelsKey) {
    try {
      const result = await searchPexels(query, pexelsKey)
      if (result) return result
    } catch {
      /* fallback to Picsum */
    }
  }

  // 3. Final online fallback: Lorem Picsum (no API Key required)
  try {
    const result = await getLoremPicsum(keywords)
    if (result) return result
  } catch {
    /* fallback to SVG placeholder in prefetchImages */
  }

  return null
}

/* ================================================================
 * Download image as Buffer
 * ================================================================ */

/**
 * Download an image from a URL and return it as a Buffer.
 * Includes an 8-second timeout and follows redirects (Picsum uses 302).
 */
export async function downloadImage(url: string): Promise<Buffer> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), DOWNLOAD_TIMEOUT_MS)

  try {
    const response = await fetch(url, {
      redirect: 'follow',  // picsum.photos returns 302 redirects
      signal: controller.signal,
    })
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status}`)
    }
    const arrayBuffer = await response.arrayBuffer()
    return Buffer.from(arrayBuffer)
  } finally {
    clearTimeout(timer)
  }
}

/* ================================================================
 * Batch image fetching with concurrency control
 * ================================================================ */

/**
 * Pre-fetch images for all slides that have image configs.
 * Returns a Map of slideId → image Buffer.
 * Respects MAX_CONCURRENT concurrency limit.
 * Individual failures are silently skipped (graceful degradation).
 */
export async function prefetchImages(
  slides: Array<{ id: string; image?: { searchKeywords: string[] } }>,
  theme?: { primary?: string },
): Promise<Map<string, Buffer>> {
  const imageCache = new Map<string, Buffer>()

  const imageSlides = slides.filter(s => s.image && s.image.searchKeywords.length > 0)
  if (imageSlides.length === 0) return imageCache

  // Process in batches of MAX_CONCURRENT
  for (let i = 0; i < imageSlides.length; i += MAX_CONCURRENT) {
    const batch = imageSlides.slice(i, i + MAX_CONCURRENT)

    const results = await Promise.allSettled(
      batch.map(async (slide) => {
        const result = await searchImage(slide.image!.searchKeywords)
        if (!result) return null
        const buffer = await downloadImage(result.url)
        return { id: slide.id, buffer }
      }),
    )

    for (let r = 0; r < results.length; r++) {
      const result = results[r]
      const slide = batch[r]
      if (result.status === 'fulfilled' && result.value) {
        imageCache.set(result.value.id, result.value.buffer)
      } else {
        // All online sources failed — generate SVG placeholder as final fallback
        if (slide.image) {
          const primaryColor = theme?.primary || '#4A90D9'
          imageCache.set(slide.id, generatePlaceholderSVG(slide.image.searchKeywords, primaryColor))
        }
      }
    }
  }

  return imageCache
}

/* ================================================================
 * Lorem Picsum — free, no API key required
 * ================================================================ */

/**
 * Get an image from Lorem Picsum using a keyword-derived seed.
 * Lorem Picsum does not support keyword search, but using a seed
 * ensures the same keywords always produce the same image (pseudo-deterministic).
 */
async function getLoremPicsum(keywords: string[]): Promise<ImageSearchResult | null> {
  try {
    const seed = keywords.join('-').replace(/[^a-zA-Z0-9]/g, '').substring(0, 20)
    const width = 1280
    const height = 720
    const url = `https://picsum.photos/seed/${seed}/${width}/${height}`

    return {
      url,
      thumbnailUrl: `https://picsum.photos/seed/${seed}/200/150`,
      width,
      height,
      alt: keywords.join(' '),
      source: 'picsum',
    }
  } catch {
    return null
  }
}

/* ================================================================
 * SVG Placeholder — completely offline, zero dependency
 * ================================================================ */

/**
 * Generate an SVG placeholder image with the theme's primary color.
 * Used as the absolute last fallback when all online sources fail.
 * Returns a Buffer containing the SVG XML.
 */
export function generatePlaceholderSVG(keywords: string[], primaryColor: string): Buffer {
  const label = keywords[0] || 'Image'
  // Truncate long labels
  const displayLabel = label.length > 15 ? label.substring(0, 15) + '...' : label

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:${primaryColor};stop-opacity:0.15"/>
          <stop offset="100%" style="stop-color:${primaryColor};stop-opacity:0.05"/>
        </linearGradient>
      </defs>
      <rect width="1280" height="720" fill="url(#bg)"/>
      <rect x="540" y="280" width="200" height="160" rx="16" fill="${primaryColor}" opacity="0.2"/>
      <text x="640" y="370" text-anchor="middle" font-family="Arial,sans-serif" font-size="48" fill="${primaryColor}" opacity="0.4">📷</text>
      <text x="640" y="500" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="${primaryColor}" opacity="0.5">${displayLabel}</text>
    </svg>
  `
  return Buffer.from(svg)
}

/* ================================================================
 * Unsplash API
 * ================================================================ */

async function searchUnsplash(query: string, accessKey: string): Promise<ImageSearchResult | null> {
  const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)

  try {
    const res = await fetch(url, {
      headers: { 'Authorization': `Client-ID ${accessKey}` },
      signal: controller.signal,
    })
    if (!res.ok) return null

    const data = await res.json() as {
      results?: Array<{
        urls: { regular: string; thumb: string }
        width: number
        height: number
        alt_description?: string
      }>
    }

    if (!data.results?.length) return null
    const photo = data.results[0]
    return {
      url: photo.urls.regular,       // 1080px wide
      thumbnailUrl: photo.urls.thumb,
      width: photo.width,
      height: photo.height,
      alt: photo.alt_description || query,
      source: 'unsplash',
    }
  } finally {
    clearTimeout(timer)
  }
}

/* ================================================================
 * Pexels API
 * ================================================================ */

async function searchPexels(query: string, apiKey: string): Promise<ImageSearchResult | null> {
  const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(query)}&per_page=1&orientation=landscape`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS)

  try {
    const res = await fetch(url, {
      headers: { 'Authorization': apiKey },
      signal: controller.signal,
    })
    if (!res.ok) return null

    const data = await res.json() as {
      photos?: Array<{
        src: { large: string; tiny: string }
        width: number
        height: number
        alt?: string
      }>
    }

    if (!data.photos?.length) return null
    const photo = data.photos[0]
    return {
      url: photo.src.large,          // 940px wide
      thumbnailUrl: photo.src.tiny,
      width: photo.width,
      height: photo.height,
      alt: photo.alt || query,
      source: 'pexels',
    }
  } finally {
    clearTimeout(timer)
  }
}

/* ================================================================
 * Helper: convert Buffer to pptxgenjs data URL
 * ================================================================ */

/**
 * Convert an image Buffer to a base64 data URL suitable for pptxgenjs addImage().
 * Detects format from the buffer header (defaults to jpeg).
 */
export function bufferToDataUrl(buffer: Buffer): string {
  // Detect image format from magic bytes
  const isPng = buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47
  const isJpg = buffer[0] === 0xff && buffer[1] === 0xd8
  const isSvg = buffer.toString('utf8', 0, Math.min(100, buffer.length)).includes('<svg')
  const mime = isSvg ? 'image/svg+xml' : isPng ? 'image/png' : isJpg ? 'image/jpeg' : 'image/jpeg'
  const base64 = buffer.toString('base64')
  return `${mime};base64,${base64}`
}
