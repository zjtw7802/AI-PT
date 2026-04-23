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
  image?: { description: string; searchKeywords: string[]; position: 'left' | 'right' | 'background' | 'center' }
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
 * Sanitize a CSS value to prevent injection via style attributes.
 * Strips characters that could break out of CSS context (semicolons,
 * curly braces, angle brackets, etc.).
 */
function sanitizeCssValue(value: string): string {
  // Remove anything that could escape CSS context
  return value.replace(/[;<>{}\\/'"]/g, '')
}

/**
 * Sanitize an HTML attribute value — escapes quotes and angle brackets.
 */
function escapeAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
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

/** Build a deterministic Lorem Picsum URL from image config */
function picsumUrl(image: SlideData['image'], width: number, height: number): string {
  if (!image) return ''
  const seed = image.searchKeywords[0] || image.description.slice(0, 8)
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`
}

/**
 * Build an <img> tag with onerror fallback (hides itself on load failure).
 */
function imgTag(url: string, style: string, alt = 'slide image'): string {
  return `<img src="${escapeAttr(url)}" alt="${escapeAttr(alt)}" style="${style}" onerror="this.style.display='none'" />`
}

function generateSlideHtml(slide: SlideData, theme: ThemeConfig, index: number, total: number): string {
  const lines = slide.content.split('\n').filter(l => l.trim())

  // Sanitize all theme CSS values to prevent injection
  const bg = sanitizeCssValue(theme.bg)
  const text = sanitizeCssValue(theme.text)
  const primary = sanitizeCssValue(theme.primary)

  // Derive image URL if present
  const imgUrl = slide.image ? picsumUrl(slide.image, 800, 450) : ''
  const imgPosition = slide.image?.position

  // ---- background position: use Reveal.js data-background-image ----
  if (slide.image && imgPosition === 'background') {
    const bgImgUrl = picsumUrl(slide.image, 1280, 720)

    if (slide.type === 'title') {
      return `
      <section data-background-color="${escapeAttr(bg)}" data-background-image="${escapeAttr(bgImgUrl)}" data-background-opacity="0.3">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
          <h1 style="color:${text};font-size:2.5em;font-weight:700;margin-bottom:0.5em;letter-spacing:-0.02em;text-shadow:0 2px 8px rgba(0,0,0,0.3);">${escapeHtml(slide.title)}</h1>
          <div style="width:60px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${lines.map(line => `<p style="color:${text};opacity:0.7;font-size:0.9em;margin:0.2em 0;text-shadow:0 1px 4px rgba(0,0,0,0.2);">${escapeHtml(line)}</p>`).join('\n')}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
    }

    // content / data / summary with background image
    const contentHtml = buildContentHtml(slide, lines, theme, text, primary)
    return `
      <section data-background-color="${escapeAttr(bg)}" data-background-image="${escapeAttr(bgImgUrl)}" data-background-opacity="0.3">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;text-shadow:0 2px 6px rgba(0,0,0,0.2);">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${contentHtml}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  // ---- title type (no side-by-side for non-background images on title slides) ----
  if (slide.type === 'title') {
    const centerImg = slide.image && imgPosition === 'center'
      ? `<div style="text-align:center;margin-top:1rem;">${imgTag(imgUrl, 'max-width:60%;border-radius:8px;object-fit:cover;', slide.image!.description)}</div>`
      : ''
    return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;">
          <h1 style="color:${text};font-size:2.5em;font-weight:700;margin-bottom:0.5em;letter-spacing:-0.02em;">${escapeHtml(slide.title)}</h1>
          <div style="width:60px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${lines.map(line => `<p style="color:${text};opacity:0.6;font-size:0.9em;margin:0.2em 0;">${escapeHtml(line)}</p>`).join('\n')}
          ${centerImg}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  // ---- data type ----
  if (slide.type === 'data') {
    const cards = lines.map(line => {
      const parts = line.split('\uff1a')
      if (parts.length > 1) {
        return `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.06))};border:1px solid ${sanitizeCssValue(withAlpha(theme.primary, 0.12))};border-radius:12px;padding:20px;">
          <div style="font-size:0.6em;color:${primary};opacity:0.8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">${escapeHtml(parts[0])}</div>
          <div style="font-size:0.85em;font-weight:600;color:${text};">${escapeHtml(parts.slice(1).join('\uff1a'))}</div>
        </div>`
      }
      return `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.03))};border-radius:12px;padding:16px;"><p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p></div>`
    })

    const dataContent = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">${cards.join('\n')}</div>`

    // Wrap in flex layout if image with left/right position
    const wrappedContent = slide.image && (imgPosition === 'left' || imgPosition === 'right')
      ? wrapWithImage(dataContent, imgUrl, slide.image!, text)
      : slide.image && imgPosition === 'center'
        ? dataContent + `<div style="text-align:center;margin-top:1rem;">${imgTag(imgUrl, 'max-width:60%;border-radius:8px;object-fit:cover;', slide.image!.description)}</div>`
        : dataContent

    return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${wrappedContent}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  // ---- summary type ----
  if (slide.type === 'summary') {
    const items = lines.map(line =>
      `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.06))};border-radius:10px;padding:14px 18px;margin-bottom:10px;">
        <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p>
      </div>`
    )

    const summaryContent = `<div style="max-width:700px;">${items.join('\n')}</div>`

    const wrappedContent = slide.image && (imgPosition === 'left' || imgPosition === 'right')
      ? wrapWithImage(summaryContent, imgUrl, slide.image!, text)
      : slide.image && imgPosition === 'center'
        ? summaryContent + `<div style="text-align:center;margin-top:1rem;">${imgTag(imgUrl, 'max-width:60%;border-radius:8px;object-fit:cover;', slide.image!.description)}</div>`
        : summaryContent

    return `
      <section data-background-color="${escapeAttr(bg)}">
        <div style="text-align:left;padding:0 40px;">
          <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
          <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
          ${wrappedContent}
        </div>
        <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
      </section>`
  }

  // ---- Default: content type with bullet points ----
  const bullets = lines.map(line =>
    `<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;">
      <div style="width:8px;height:8px;border-radius:50%;background:${primary};margin-top:8px;flex-shrink:0;"></div>
      <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;line-height:1.6;">${escapeHtml(line)}</p>
    </div>`
  )

  const bulletContent = `<div>${bullets.join('\n')}</div>`

  const wrappedContent = slide.image && (imgPosition === 'left' || imgPosition === 'right')
    ? wrapWithImage(bulletContent, imgUrl, slide.image!, text)
    : slide.image && imgPosition === 'center'
      ? bulletContent + `<div style="text-align:center;margin-top:1rem;">${imgTag(imgUrl, 'max-width:60%;border-radius:8px;object-fit:cover;', slide.image!.description)}</div>`
      : bulletContent

  return `
    <section data-background-color="${escapeAttr(bg)}">
      <div style="text-align:left;padding:0 40px;">
        <h2 style="color:${text};font-size:1.6em;font-weight:700;margin-bottom:0.3em;">${escapeHtml(slide.title)}</h2>
        <div style="width:40px;height:3px;background:${primary};border-radius:2px;margin-bottom:1em;"></div>
        ${wrappedContent}
      </div>
      <div style="position:absolute;bottom:20px;right:30px;font-size:0.5em;color:${text};opacity:0.25;">${index + 1} / ${total}</div>
    </section>`
}

/**
 * Build the inner content HTML for content/data/summary slides
 * (used by the background-image branch to avoid duplicating layout code).
 */
function buildContentHtml(
  slide: SlideData,
  lines: string[],
  theme: ThemeConfig,
  text: string,
  primary: string
): string {
  if (slide.type === 'data') {
    const cards = lines.map(line => {
      const parts = line.split('\uff1a')
      if (parts.length > 1) {
        return `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.06))};border:1px solid ${sanitizeCssValue(withAlpha(theme.primary, 0.12))};border-radius:12px;padding:20px;">
          <div style="font-size:0.6em;color:${primary};opacity:0.8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">${escapeHtml(parts[0])}</div>
          <div style="font-size:0.85em;font-weight:600;color:${text};">${escapeHtml(parts.slice(1).join('\uff1a'))}</div>
        </div>`
      }
      return `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.03))};border-radius:12px;padding:16px;"><p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p></div>`
    })
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">${cards.join('\n')}</div>`
  }

  if (slide.type === 'summary') {
    return lines.map(line =>
      `<div style="background:${sanitizeCssValue(withAlpha(theme.primary, 0.06))};border-radius:10px;padding:14px 18px;margin-bottom:10px;">
        <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;">${escapeHtml(line)}</p>
      </div>`
    ).join('\n')
  }

  // content type
  return lines.map(line =>
    `<div style="display:flex;align-items:flex-start;gap:12px;margin-bottom:12px;">
      <div style="width:8px;height:8px;border-radius:50%;background:${primary};margin-top:8px;flex-shrink:0;"></div>
      <p style="color:${text};opacity:0.9;font-size:0.8em;margin:0;line-height:1.6;">${escapeHtml(line)}</p>
    </div>`
  ).join('\n')
}

/**
 * Wrap text content and image side-by-side for left/right position.
 */
function wrapWithImage(
  contentHtml: string,
  imgUrl: string,
  image: NonNullable<SlideData['image']>,
  _text: string
): string {
  const imgStyle = 'width:100%;border-radius:8px;object-fit:cover;'
  const imgTagHtml = imgTag(imgUrl, imgStyle, image.description)

  if (image.position === 'left') {
    return `<div style="display:flex;gap:2rem;align-items:flex-start;">
      <div style="flex:0 0 45%;">${imgTagHtml}</div>
      <div style="flex:1;">${contentHtml}</div>
    </div>`
  }

  // right (default)
  return `<div style="display:flex;gap:2rem;align-items:flex-start;">
    <div style="flex:1;">${contentHtml}</div>
    <div style="flex:0 0 45%;">${imgTagHtml}</div>
  </div>`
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

  const headingFont = sanitizeCssValue(theme.fontHeading || '')
  const bodyFont = sanitizeCssValue(theme.fontBody || '')
  const fontFamily = [bodyFont, headingFont, '-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", "'PingFang SC'", "'Hiragino Sans GB'", "'Microsoft YaHei'", 'sans-serif'].filter(Boolean).join(', ')
  const headingFontFamily = [headingFont, bodyFont, '-apple-system', 'BlinkMacSystemFont', "'Segoe UI'", "'PingFang SC'", 'sans-serif'].filter(Boolean).join(', ')
  const footerText = theme.company ? `${escapeHtml(theme.company)} &middot; AI-PPT Gen` : 'AI-PPT Gen'

  // Sanitize CSS color values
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
    /* Top accent bar on each slide */
    .reveal .slides section::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, ${primaryCss}, ${sanitizeCssValue(withAlpha(theme.primary, 0.53))});
    }
    /* Left accent */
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
    /* Footer */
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
