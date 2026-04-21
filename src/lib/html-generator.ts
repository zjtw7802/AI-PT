/**
 * Reveal.js HTML Generator
 * 
 * Generates a self-contained HTML file using Reveal.js CDN
 * that can be opened in any browser as a presentation.
 */

interface SlideData {
  title: string
  content: string
  type: 'title' | 'content' | 'data' | 'summary'
}

interface ThemeConfig {
  name: string
  primary: string
  bg: string
  text: string
  /** Optional: custom font for headings (from PPT template) */
  fontHeading?: string
  /** Optional: custom font for body (from PPT template) */
  fontBody?: string
  /** Optional: accent color (from PPT template) */
  accent?: string
  /** Optional: company name for footer branding */
  company?: string
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Create a color string with alpha transparency.
 * Works correctly with both HSL ("hsl(230, 80%, 56%)") and hex ("#4472C4") inputs.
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
    // Ensure we have 6-char hex before appending alpha
    const base = c.length === 4
      ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]
      : c.slice(0, 7)
    return base + hex
  }
  if (c.startsWith('rgb(')) {
    return c.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`)
  }
  return c
}

function generateSlideHtml(slide: SlideData, theme: ThemeConfig, index: number, total: number): string {
  const lines = slide.content.split('\n').filter(l => l.trim())

  if (slide.type === 'title') {
    return `
      <section data-background-color="${theme.bg}">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
          <h1 style="color:${theme.text};font-size:2.5em;font-weight:700;margin-bottom:0.5em;letter-spacing:-0.02em;">${escapeHtml(slide.title)}</h1>
          <div style="width:60px;height:3px;background:${theme.primary};border-radius:2px;margin-bottom:1em;"></div>
          ${lines.map(line => `<p style="color:${theme.text};opacity:0.6;font-size:0.9em;margin:0.2em 0;">${escapeHtml(line)}</p>`).join('\n')}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${theme.text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  if (slide.type === 'data') {
    const cards = lines.map(line => {
      const parts = line.split('：')
      if (parts.length > 1) {
        return `<div style="background:${withAlpha(theme.primary, 0.06)};border:1px solid ${withAlpha(theme.primary, 0.12)};border-radius:12px;padding:20px;">
          <div style="font-size:0.6em;color:${theme.primary};opacity:0.8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">${escapeHtml(parts[0])}</div>
          <div style="font-size:0.85em;font-weight:600;color:${theme.text};">${escapeHtml(parts.slice(1).join('：'))}</div>
        </div>`
      }
      return `<div style="background:${withAlpha(theme.primary, 0.03)};border-radius:12px;padding:16px;"><p style="color:${theme.text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p></div>`
    })

    return `
      <section data-background-color="${theme.bg}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${theme.text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${theme.primary};border-radius:2px;margin-bottom:1em;"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
            ${cards.join('\n')}
          </div>
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${theme.text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  if (slide.type === 'summary') {
    const items = lines.map(line =>
      `<div style="background:${withAlpha(theme.primary, 0.06)};border-radius:10px;padding:14px 18px;margin-bottom:10px;">
        <p style="color:${theme.text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p>
      </div>`
    )

    return `
      <section data-background-color="${theme.bg}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${theme.text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${theme.primary};border-radius:2px;margin-bottom:1em;"></div>
          <div style="max-width:700px;">
            ${items.join('\n')}
          </div>
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${theme.text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  // Default: content type with bullet points
  const bullets = lines.map(line =>
    `<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;">
      <div style="width:8px;height:8px;border-radius:50%;background:${theme.primary};margin-top:8px;flex-shrink:0;"></div>
      <p style="color:${theme.text};opacity:0.9;font-size:0.8em;margin:0;line-height:1.6;">${escapeHtml(line)}</p>
    </div>`
  )

  return `
    <section data-background-color="${theme.bg}">
      <div style="text-align:left;padding:0 40px;">
        <h2 style="color:${theme.text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
        <div style="width:40px;height:3px;background:${theme.primary};border-radius:2px;margin-bottom:1em;"></div>
        <div>
          ${bullets.join('\n')}
        </div>
      </div>
      <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${theme.text};opacity:0.25;">${index + 1} / ${total}</div>
    </section>`
}

export function generateRevealHtml(
  slides: SlideData[],
  theme: ThemeConfig,
  title?: string
): string {
  const slidesSections = slides
    .map((s, i) => generateSlideHtml(s, theme, i, slides.length))
    .join('\n')

  const docTitle = title || slides[0]?.title || 'AI-PPT Presentation'

  const headingFont = theme.fontHeading || ''
  const bodyFont = theme.fontBody || ''
  const fontFamily = [bodyFont, headingFont, '-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", "'PingFang SC'", "'Hiragino Sans GB'", "'Microsoft YaHei'", 'sans-serif'].filter(Boolean).join(', ')
  const headingFontFamily = [headingFont, bodyFont, '-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", "'PingFang SC'", 'sans-serif'].filter(Boolean).join(', ')
  const accentColor = theme.accent || theme.primary
  const footerText = theme.company ? `${theme.company} &middot; AI-PPT Gen` : 'AI-PPT Gen'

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
      --r-background-color: ${theme.bg};
      --r-main-color: ${theme.text};
      --r-heading-color: ${theme.text};
      --r-link-color: ${theme.primary};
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
      color: ${theme.primary};
    }
    .reveal .controls {
      color: ${theme.primary};
    }
    /* Top accent bar on each slide */
    .reveal .slides section::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, ${theme.primary}, ${withAlpha(theme.primary, 0.53)});
    }
    /* Left accent */
    .reveal .slides section::after {
      content: '';
      position: absolute;
      left: 0;
      top: 3px;
      bottom: 0;
      width: 3px;
      background: ${theme.primary};
      opacity: 0.15;
    }
    /* Footer */
    #footer {
      position: fixed;
      bottom: 12px;
      left: 24px;
      font-size: 11px;
      color: ${theme.text};
      opacity: 0.2;
      z-index: 100;
      font-family: ${fontFamily};
    }
  </style>
</head>
<body>
  <div id="footer">${footerText}</div>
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

export function downloadHtml(html: string, filename: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
