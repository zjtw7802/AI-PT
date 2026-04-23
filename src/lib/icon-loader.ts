/** 图标库类型 */
export type IconLibrary = 'chunk' | 'tabler-filled' | 'tabler-outline'

/** manifest 中单个库的信息 */
export interface IconLibraryMeta {
  count: number
  viewBox: string
  style: 'fill' | 'stroke'
  icons: string[]
}

/** 完整 manifest */
export type IconManifest = Record<IconLibrary, IconLibraryMeta>

// ─── 模块级缓存 ───────────────────────────────────────

/** manifest 缓存 */
let cachedManifest: IconManifest | null = null

/** SVG 内容 LRU 缓存，key 为 `{library}/{name}` */
const svgCache = new Map<string, string>()
const SVG_CACHE_MAX = 100

// ─── API ──────────────────────────────────────────────

/**
 * 加载图标索引清单，首次加载后缓存到内存
 */
export async function loadIconManifest(): Promise<IconManifest> {
  if (cachedManifest) return cachedManifest

  const res = await fetch('/icons/manifest.json')
  if (!res.ok) {
    throw new Error(`Failed to load icon manifest: ${res.status} ${res.statusText}`)
  }

  const manifest: IconManifest = await res.json()
  cachedManifest = manifest
  return manifest
}

/**
 * 获取指定图标的 SVG 文本内容
 * 使用 LRU 缓存（最近 100 个），避免重复 fetch
 */
export async function loadIconSvg(library: IconLibrary, name: string): Promise<string> {
  const cacheKey = `${library}/${name}`

  // 命中缓存：删除后重新插入以更新顺序（最近使用的在末尾）
  if (svgCache.has(cacheKey)) {
    const cached = svgCache.get(cacheKey)!
    svgCache.delete(cacheKey)
    svgCache.set(cacheKey, cached)
    return cached
  }

  const url = `/icons/${library}/${name}.svg`
  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Failed to load icon SVG: ${url} (${res.status} ${res.statusText})`)
  }

  const svgText = await res.text()

  // 写入缓存，超限时删除最早（Map 迭代顺序 = 插入顺序）
  svgCache.set(cacheKey, svgText)
  if (svgCache.size > SVG_CACHE_MAX) {
    const oldestKey = svgCache.keys().next().value
    if (oldestKey !== undefined) {
      svgCache.delete(oldestKey)
    }
  }

  return svgText
}

/**
 * 返回图标的 URL 路径（供 <img src> 使用）
 */
export function getIconUrl(library: IconLibrary, name: string): string {
  return `/icons/${library}/${name}.svg`
}

/**
 * 将指定库的图标按首字母分组
 * 返回 { "a": ["a", "accessibility", "activity"], "b": ["bar-chart", ...], ... }
 * 数字开头的归入 "#" 分组
 */
export function getIconsByCategory(
  manifest: IconManifest,
  library: IconLibrary,
): Record<string, string[]> {
  const icons = manifest[library]?.icons ?? []
  const groups: Record<string, string[]> = {}

  for (const icon of icons) {
    const first = icon.charAt(0).toLowerCase()
    const key = /^[a-z]$/.test(first) ? first : '#'
    ;(groups[key] ??= []).push(icon)
  }

  return groups
}

/**
 * 按关键词搜索图标名称（模糊匹配）
 */
export function searchIcons(
  manifest: IconManifest,
  library: IconLibrary,
  keyword: string,
): string[] {
  const icons = manifest[library]?.icons ?? []
  const lower = keyword.toLowerCase()
  return icons.filter((name) => name.toLowerCase().includes(lower))
}
