import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import type { ThemeConfig } from '@/lib/project-store'

type Theme = 'light' | 'dark' | 'system'
type ResolvedTheme = 'light' | 'dark'

interface ThemeContextValue {
  /** Current theme setting (may be 'system') */
  theme: Theme
  /** Actual applied theme after resolving 'system' */
  resolvedTheme: ResolvedTheme
  /** Set theme */
  setTheme: (theme: Theme) => void
  /** Toggle between light and dark */
  toggle: () => void
}

const STORAGE_KEY = 'ai-ppt:theme'

const ThemeContext = createContext<ThemeContextValue | null>(null)

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined') return 'dark'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function getStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
  } catch { /* ignore */ }
  return 'system'
}

function resolveTheme(theme: Theme): ResolvedTheme {
  return theme === 'system' ? getSystemTheme() : theme
}

function applyTheme(resolved: ResolvedTheme) {
  const root = document.documentElement
  if (resolved === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
  // Also set color-scheme for native form elements
  root.style.colorScheme = resolved
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getStoredTheme)
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(getStoredTheme()))

  // Apply theme on mount and when theme changes
  useEffect(() => {
    const resolved = resolveTheme(theme)
    setResolvedTheme(resolved)
    applyTheme(resolved)
    localStorage.setItem(STORAGE_KEY, theme)
  }, [theme])

  // Listen for system theme changes when in 'system' mode
  useEffect(() => {
    if (theme !== 'system') return

    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e: MediaQueryListEvent) => {
      const resolved = e.matches ? 'dark' : 'light'
      setResolvedTheme(resolved)
      applyTheme(resolved)
    }

    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [theme])

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t)
  }, [])

  const toggle = useCallback(() => {
    setThemeState(prev => {
      const current = resolveTheme(prev)
      return current === 'dark' ? 'light' : 'dark'
    })
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme, toggle }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within <ThemeProvider>')
  return ctx
}

/* ================================================================
 * HSL Color Algorithm — Smart Color Derivation System
 * ================================================================ */

/** Parse an HSL string like "hsl(230, 80%, 56%)" into numeric values */
export function parseHSL(hsl: string): { h: number; s: number; l: number } {
  const m = hsl.match(/hsla?\(\s*([\d.]+)\s*[,/]\s*([\d.]+)%\s*[,/]\s*([\d.]+)%/)
  if (!m) return { h: 0, s: 0, l: 0 }
  return { h: parseFloat(m[1]), s: parseFloat(m[2]), l: parseFloat(m[3]) }
}

/** Convert HSL values to HEX color string (without #) */
export function hslToHex(h: number, s: number, l: number): string {
  const sn = s / 100
  const ln = l / 100
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    const color = ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0')
  }
  return f(0) + f(8) + f(4)
}

/** Convert HSL values to sRGB (0-1 range per channel) */
function hslToRGB(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = s / 100
  const ln = l / 100
  const a = sn * Math.min(ln, 1 - ln)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return ln - a * Math.max(Math.min(k - 3, 9 - k, 1), -1)
  }
  return { r: f(0), g: f(8), b: f(4) }
}

/** Convert sRGB channel (0-1) to linear RGB for WCAG luminance */
function sRGBToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

/** Calculate relative luminance per WCAG 2.1 */
function relativeLuminance(h: number, s: number, l: number): number {
  const { r, g, b } = hslToRGB(h, s, l)
  return 0.2126 * sRGBToLinear(r) + 0.7152 * sRGBToLinear(g) + 0.0722 * sRGBToLinear(b)
}

/** Build an HSL string from numeric values */
function buildHSL(h: number, s: number, l: number): string {
  return `hsl(${h}, ${s}%, ${l}%)`
}

/**
 * Derive a complete color scheme from a primary HSL color.
 * Produces accent, complement, neutral, chart colors, background, and text colors.
 */
export function deriveColorScheme(primaryHSL: string): {
  primary: string
  accent: string
  complement: string
  neutral: string
  chartColors: string[]
  lightBg: string
  darkText: string
} {
  const { h, s, l } = parseHSL(primaryHSL)

  // Accent: analogous color, hue + 30°
  const accentH = (h + 30) % 360
  const accent = buildHSL(accentH, s, l)

  // Complement: hue + 180°
  const complementH = (h + 180) % 360
  const complement = buildHSL(complementH, s, l)

  // Neutral: desaturate to 12%
  const neutral = buildHSL(h, 12, l)

  // Chart colors: 6 colors evenly spaced on hue wheel
  const chartColors: string[] = []
  for (let i = 0; i < 6; i++) {
    const ch = (h + i * 60) % 360
    chartColors.push(buildHSL(ch, Math.max(s, 55), Math.min(l + 5, 60)))
  }

  // Light background: raise L to 96%
  const lightBg = buildHSL(h, Math.min(s, 20), 96)

  // Dark text: lower L to 17%
  const darkText = buildHSL(h, Math.min(s, 15), 17)

  return {
    primary: primaryHSL,
    accent,
    complement,
    neutral,
    chartColors,
    lightBg,
    darkText,
  }
}

/**
 * Check WCAG contrast ratio between two HSL colors.
 * Returns the ratio and whether it passes AA (≥4.5:1) and AAA (≥7:1).
 */
export function checkContrast(
  foregroundHSL: string,
  backgroundHSL: string,
): { ratio: number; passAA: boolean; passAAA: boolean } {
  const fg = parseHSL(foregroundHSL)
  const bg = parseHSL(backgroundHSL)
  const l1 = relativeLuminance(fg.h, fg.s, fg.l)
  const l2 = relativeLuminance(bg.h, bg.s, bg.l)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  const ratio = (lighter + 0.05) / (darker + 0.05)
  return {
    ratio: Math.round(ratio * 100) / 100,
    passAA: ratio >= 4.5,
    passAAA: ratio >= 7,
  }
}

/**
 * Ensure text is readable against a background.
 * If contrast ratio is below 4.5:1 (WCAG AA),
 * adjust the text lightness until it passes.
 * Returns the adjusted HSL string (or original if already readable).
 */
export function ensureReadable(textHSL: string, bgHSL: string): string {
  const text = parseHSL(textHSL)
  const bg = parseHSL(bgHSL)
  const bgLum = relativeLuminance(bg.h, bg.s, bg.l)
  const isBgLight = bgLum > 0.5

  // Check if already passes
  let currentL = text.l
  let currentHSL = textHSL
  const check = checkContrast(currentHSL, bgHSL)
  if (check.passAA) return currentHSL

  // Adjust L value: darken text if bg is light, lighten if bg is dark
  for (let step = 1; step <= 40; step++) {
    currentL = isBgLight ? Math.max(currentL - 2, 0) : Math.min(currentL + 2, 100)
    currentHSL = buildHSL(text.h, text.s, currentL)
    const result = checkContrast(currentHSL, bgHSL)
    if (result.passAA) return currentHSL
  }

  return currentHSL
}

/* ================================================================
 * Built-in Themes — 4 original + 6 new industry themes = 10 total
 * ================================================================ */

const originalThemes: ThemeConfig[] = [
  { id: 'business-blue', name: '商务蓝', primary: 'hsl(230, 80%, 56%)', bg: 'hsl(228, 24%, 6%)', text: 'hsl(220, 20%, 95%)' },
  { id: 'tech-gray', name: '科技灰', primary: 'hsl(220, 14%, 50%)', bg: 'hsl(220, 20%, 10%)', text: 'hsl(220, 20%, 90%)' },
  { id: 'minimal-white', name: '简约白', primary: 'hsl(230, 80%, 56%)', bg: 'hsl(0, 0%, 100%)', text: 'hsl(224, 40%, 10%)' },
  { id: 'energy-orange', name: '活力橙', primary: 'hsl(24, 90%, 56%)', bg: 'hsl(20, 20%, 8%)', text: 'hsl(30, 20%, 95%)' },
]

const additionalThemes: ThemeConfig[] = [
  { id: 'tech-dark', name: '科技深邃', primary: 'hsl(220, 80%, 45%)', bg: 'hsl(220, 20%, 12%)', text: 'hsl(220, 10%, 90%)', fontHeading: 'Inter', fontBody: 'Inter', accent: 'hsl(180, 70%, 50%)' },
  { id: 'finance-navy', name: '金融深蓝', primary: 'hsl(210, 70%, 30%)', bg: 'hsl(210, 15%, 98%)', text: 'hsl(210, 20%, 15%)', fontHeading: '思源黑体', fontBody: '思源宋体', accent: 'hsl(40, 80%, 55%)' },
  { id: 'edu-green', name: '教育清新', primary: 'hsl(150, 60%, 40%)', bg: 'hsl(150, 20%, 97%)', text: 'hsl(150, 15%, 15%)', fontHeading: '思源黑体', fontBody: '思源黑体', accent: 'hsl(30, 70%, 55%)' },
  { id: 'medical-white', name: '医疗洁白', primary: 'hsl(195, 70%, 45%)', bg: 'hsl(0, 0%, 99%)', text: 'hsl(200, 15%, 20%)', fontHeading: '思源黑体', fontBody: '思源黑体', accent: 'hsl(160, 50%, 45%)' },
  { id: 'china-red', name: '国潮中国红', primary: 'hsl(0, 75%, 45%)', bg: 'hsl(30, 20%, 97%)', text: 'hsl(0, 10%, 15%)', fontHeading: '思源宋体', fontBody: '思源黑体', accent: 'hsl(40, 80%, 55%)' },
  { id: 'startup-gradient', name: '创业活力', primary: 'hsl(260, 70%, 55%)', bg: 'hsl(260, 15%, 98%)', text: 'hsl(260, 15%, 15%)', fontHeading: 'Inter', fontBody: 'Inter', accent: 'hsl(330, 70%, 55%)' },
]

/** All built-in themes (original + industry) */
export const BUILTIN_THEMES: ThemeConfig[] = [...originalThemes, ...additionalThemes]
