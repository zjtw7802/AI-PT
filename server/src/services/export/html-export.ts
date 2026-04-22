/**
 * Server-side Reveal.js HTML generator.
 *
 * Port of the frontend `src/lib/html-generator.ts`, adapted to accept
 * `Section[]` (with SlideItem[]) instead of the flat `SlideData[]`.
 */

import type { Section, SlideItem, ThemeConfig } from '../../shared/types.js'

/* ================================================================
 * Helpers
 * ================================================================ */

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function sanitizeCssValue(value: string): string {
  return value.replace(/[;<>{}\\/'"]/g, '')
}

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * Create a color string with alpha transparency.
 * Supports hsl(), hsla(), hex (#RGB / #RRGGBB), and rgb().
 */
function withAlpha(color: string, alpha: number): string {
  const c = color.trim()
  if (c.startsWith('hsl(')) {
    return c.replace('hsl(', 'hsla(').replace(')', `, ${alpha})`)
  }
  if (c.startsWith('hsla(')) {
    return c.replace(/,\s*[\d.]+\)$/, `, ${alpha})`)
  }
  if (c.startsWith('#')) {
    const hex = Math.round(alpha * 255).toString(16).padStart(2, '0')
    const base =
      c.length === 4
        ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]
        : c.slice(0, 7)
    return base + hex
  }
  if (c.startsWith('rgb(')) {
    return c.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`)
  }
  return c
}

/* ================================================================
 * Slide renderers (per SlideType)
 * ================================================================ */

function pageNumber(index: number, total: number, text: string): string {
  return `<div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>`
}

function renderTitleSlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  idx: number,
  total: number,
): string {
  return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
          <h1 style="color:${text};font-size:2.5em;font-weight:700;margin-bottom:0.5em;letter-spacing:-0.02em;">${escapeHtml(slide.title)}</h1>
          <div style="width:60px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${lines.map(l => `<p style="color:${text};opacity:0.6;font-size:0.9em;margin:0.2em 0;">${escapeHtml(l)}</p>`).join('\n')}
        </div>
        ${pageNumber(idx, total, text)}
      </section>`
}

function renderDataSlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  primaryRaw: string,
  idx: number,
  total: number,
): string {
  const cards = lines.map(line => {
    const parts = line.split('\uff1a') // Chinese colon
    if (parts.length > 1) {
      return `<div style="background:${sanitizeCssValue(withAlpha(primaryRaw, 0.06))};border:1px solid ${sanitizeCssValue(withAlpha(primaryRaw, 0.12))};border-radius:12px;padding:20px;">
          <div style="font-size:0.6em;color:${primary};opacity:0.8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">${escapeHtml(parts[0])}</div>
          <div style="font-size:0.85em;font-weight:600;color:${text};">${escapeHtml(parts.slice(1).join('\uff1a'))}</div>
        </div>`
    }
    return `<div style="background:${sanitizeCssValue(withAlpha(primaryRaw, 0.03))};border-radius:12px;padding:16px;"><p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p></div>`
  })

  return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            ${cards.join('\n')}
          </div>
        </div>
        ${pageNumber(idx, total, text)}
      </section>`
}

function renderSummarySlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  primaryRaw: string,
  idx: number,
  total: number,
): string {
  const items = lines.map(
    l =>
      `<div style="background:${sanitizeCssValue(withAlpha(primaryRaw, 0.06))};border-radius:10px;padding:14px 18px;margin-bottom:10px;">
        <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(l)}</p>
      </div>`,
  )

  return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          <div style="max-width:700px;">
            ${items.join('\n')}
          </div>
        </div>
        ${pageNumber(idx, total, text)}
      </section>`
}

function renderTransitionSlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  idx: number,
  total: number,
): string {
  return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1.2em;"></div>
          <h2 style="color:${text};font-size:2em;font-weight:600;font-style:italic;text-align:center;">${escapeHtml(slide.title)}</h2>
          ${lines.length > 0 ? `<p style="color:${text};opacity:0.5;font-size:0.85em;margin-top:0.8em;text-align:center;">${escapeHtml(lines[0])}</p>` : ''}
        </div>
        ${pageNumber(idx, total, text)}
      </section>`
}

function renderImageSlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  primaryRaw: string,
  idx: number,
  total: number,
): string {
  return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          <div style="background:${sanitizeCssValue(withAlpha(primaryRaw, 0.04))};border:2px dashed ${sanitizeCssValue(withAlpha(primaryRaw, 0.2))};border-radius:12px;height:300px;display:flex;align-items:center;justify-content:center;">
            <p style="color:${text};opacity:0.35;font-size:0.9em;">Image Placeholder</p>
          </div>
          ${lines.length > 0 ? `<p style="color:${text};opacity:0.6;font-size:0.75em;margin-top:0.6em;text-align:center;">${escapeHtml(lines.join(' '))}</p>` : ''}
        </div>
        ${pageNumber(idx, total, text)}
      </section>`
}

function renderContentSlide(
  slide: SlideItem,
  lines: string[],
  bg: string,
  text: string,
  primary: string,
  idx: number,
  total: number,
): string {
  const bullets = lines.map(
    l =>
      `<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;">
      <div style="width:8px;height:8px;border-radius:50%;background:${primary};margin-top:8px;flex-shrink:0;"></div>
      <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;line-height:1.6;">${escapeHtml(l)}</p>
    </div>`,
  )

  return `
    <section data-background-color="${escapeAttr(bg)}">
      <div style="text-align:left;padding:0 40px;">
        <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
        <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
        <div>
          ${bullets.join('\n')}
        </div>
      </div>
      ${pageNumber(idx, total, text)}
    </section>`
}

/* ================================================================
 * Main entry point
 * ================================================================ */

function renderSlide(
  slide: SlideItem,
  theme: ThemeConfig,
  idx: number,
  total: number,
): string {
  const lines = slide.points.filter(p => p.trim())
  const bg = sanitizeCssValue(theme.bg)
  const text = sanitizeCssValue(theme.text)
  const primary = sanitizeCssValue(theme.primary)

  switch (slide.type) {
    case 'title':
      return renderTitleSlide(slide, lines, bg, text, primary, idx, total)
    case 'data':
      return renderDataSlide(slide, lines, bg, text, primary, theme.primary, idx, total)
    case 'summary':
      return renderSummarySlide(slide, lines, bg, text, primary, theme.primary, idx, total)
    case 'transition':
      return renderTransitionSlide(slide, lines, bg, text, primary, idx, total)
    case 'image':
      return renderImageSlide(slide, lines, bg, text, primary, theme.primary, idx, total)
    case 'content':
    default:
      return renderContentSlide(slide, lines, bg, text, primary, idx, total)
  }
}

/**
 * Generate a self-contained Reveal.js HTML presentation from sections.
 */
export function generateHtml(
  sections: Section[],
  theme: ThemeConfig,
  title?: string,
): string {
  // Flatten sections → slides
  const allSlides = sections.flatMap(s => s.slides)
  const total = allSlides.length

  const slidesSections = allSlides
    .map((s, i) => renderSlide(s, theme, i, total))
    .join('\n')

  const docTitle = title || allSlides[0]?.title || 'AI-PPT Presentation'

  const headingFont = sanitizeCssValue(theme.fontHeading || '')
  const bodyFont = sanitizeCssValue(theme.fontBody || '')
  const fontFamily = [
    bodyFont,
    headingFont,
    '-apple-system',
    'BlinkMacSystemFont',
    "'Segoe UI'",
    "'PingFang SC'",
    "'Hiragino Sans GB'",
    "'Microsoft YaHei'",
    'sans-serif',
  ]
    .filter(Boolean)
    .join(', ')
  const headingFontFamily = [
    headingFont,
    bodyFont,
    '-apple-system',
    'BlinkMacSystemFont',
    "'Segoe UI'",
    "'PingFang SC'",
    'sans-serif',
  ]
    .filter(Boolean)
    .join(', ')

  const bgCss = sanitizeCssValue(theme.bg)
  const textCss = sanitizeCssValue(theme.text)
  const primaryCss = sanitizeCssValue(theme.primary)

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(docTitle)}</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.min.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/theme/black.min.css">
  <style>
    :root {
      --r-background-color: ${bgCss};
      --r-main-color: ${textCss};
      --r-heading-color: ${textCss};
      --r-link-color: ${primaryCss};
    }
    .reveal {
      font-family: ${fontFamily};
    }
    .reveal h1, .reveal h2, .reveal h3 {
      font-family: ${headingFontFamily};
    }
    .reveal .slides section {
      text-align: left;
    }
    .reveal .progress {
      color: ${primaryCss};
    }
    .reveal .controls {
      color: ${primaryCss};
    }
    .reveal .slides section::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, ${primaryCss}, ${sanitizeCssValue(withAlpha(theme.primary, 0.53))});
    }
    .reveal .slides section::after {
      content: '';
      position: absolute;
      left: 0;
      top: 3px;
      bottom: 0;
      width: 3px;
      background: ${primaryCss};
      opacity: 0.15;
    }
    #footer {
      position: fixed;
      bottom: 12px;
      left: 24px;
      font-size: 11px;
      color: ${textCss};
      opacity: 0.2;
      z-index: 100;
      font-family: ${fontFamily};
    }
  </style>
</head>
<body>
  <div id="footer">AI-PPT Gen</div>
  <div class="reveal">
    <div class="slides">
${slidesSections}
    </div>
  </div>
  <script src="https://cdn.jsdelivr.net/npm/reveal.js@5.1.0/dist/reveal.min.js"><\/script>
  <script>
    Reveal.initialize({
      hash: true,
      slideNumber: 'c/t',
      transition: 'slide',
      transitionSpeed: 'default',
      backgroundTransition: 'fade',
      center: false,
      width: 1280,
      height: 720,
      margin: 0.05,
    });
  <\/script>
</body>
</html>`
}
