/**
 * PPT-Master template configurations — converted from ppt-master SVG layouts
 * to pptxgenjs slide master definitions.
 *
 * Each template defines colors, fonts, and layout parameters for four
 * master types: TITLE, CONTENT, DATA, SUMMARY.
 *
 * Coordinate conversion: SVG 1280×720 viewBox → pptxgenjs LAYOUT_WIDE (13.33"×7.5")
 *   x_inches = pixels / 96   (1280 / 96 = 13.33)
 *   y_inches = pixels / 96   (720 / 96 = 7.50)
 *
 * Font conversion: SVG px → pptxgenjs pt
 *   pt = px × 0.75
 */

/* ================================================================
 * Type definitions
 * ================================================================ */

export interface PptMasterDecoration {
  /** 'rect' for filled rectangles, 'line' for horizontal/vertical lines */
  type: 'rect' | 'line'
  x: number
  y: number
  w: number
  h: number
  /** HEX color WITHOUT '#' prefix */
  fill?: string
  /** Line stroke color (for type='line') */
  stroke?: string
  /** Stroke width in inches (for type='line') */
  strokeWidth?: number
  /** Transparency 0-100 */
  transparency?: number
}

export interface PptMasterArea {
  x: number
  y: number
  w: number
  h: number
  fontSize: number
  color: string
  /** Text alignment: 'left' | 'center' | 'right' */
  align?: string
  bold?: boolean
}

export interface PptMasterLayout {
  /** Background color (HEX without '#') or gradient */
  background: { fill: string } | { gradient: { stops: Array<{ position: number; color: string }> } }
  /** Title / heading area */
  titleArea: PptMasterArea
  /** Body / content area */
  contentArea: PptMasterArea
  /** Simplified decorative elements */
  decorations?: PptMasterDecoration[]
  /** Slide number position & style */
  slideNumber?: { x: number; y: number; color: string; fontSize: number }
}

export interface PptMasterTemplateColors {
  primary: string
  secondary: string
  accent: string
  background: string
  text: string
  textLight: string
}

export interface PptMasterTemplateFonts {
  heading: string
  body: string
}

export interface PptMasterTemplate {
  id: string
  name: string
  nameZh: string
  description: string
  category: string
  /** Color scheme — all HEX WITH '#' prefix for public API */
  colors: PptMasterTemplateColors
  /** Font scheme */
  fonts: PptMasterTemplateFonts
  /** Four master layouts (coordinates in inches, colors HEX without '#') */
  masters: {
    title: PptMasterLayout
    content: PptMasterLayout
    data: PptMasterLayout
    summary: PptMasterLayout
  }
}

/* ================================================================
 * Coordinate conversion helper
 * ================================================================ */

/** Convert SVG pixels (1280×720 viewBox) to pptxgenjs inches (LAYOUT_WIDE) */
function px(n: number): number {
  return Math.round(n / 96 * 1000) / 1000
}

/** Convert SVG font-size (px) to pptxgenjs points */
function pt(pxSize: number): number {
  return Math.round(pxSize * 0.75 * 10) / 10
}

/* ================================================================
 * 1. Exhibit — Dark premium, conclusion-first style
 * ================================================================ */

const EXHIBIT: PptMasterTemplate = {
  id: 'exhibit',
  name: 'Exhibit Style',
  nameZh: 'Exhibit 精英风格',
  description: '结论先行布局，深色背景 + 蓝紫渐变 + 金色点缀，适合战略报告与高管汇报',
  category: 'general',
  colors: {
    primary: '#1E40AF',
    secondary: '#7C3AED',
    accent: '#D4AF37',
    background: '#0D1117',
    text: '#FFFFFF',
    textLight: '#9CA3AF',
  },
  fonts: {
    heading: 'Arial',
    body: 'Arial',
  },
  masters: {
    // --- TITLE (cover) master ---
    title: {
      background: { fill: '0D1117' },
      titleArea: {
        x: px(160), y: px(260), w: px(640), h: px(80),
        fontSize: pt(56), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(160), y: px(360), w: px(640), h: px(120),
        fontSize: pt(18), color: '9CA3AF', align: 'left',
      },
      decorations: [
        // Top gradient bar (simplified to primary blue)
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.06, fill: '1E40AF' },
        // Left gold vertical line
        { type: 'line', x: px(120), y: px(240), w: 0, h: px(240), stroke: 'D4AF37', strokeWidth: 0.04 },
        // Right-side grid decoration (simplified to a few vertical lines)
        { type: 'line', x: px(800), y: px(150), w: 0, h: px(400), stroke: '1E40AF', strokeWidth: 0.005, transparency: 70 },
        { type: 'line', x: px(1000), y: px(150), w: 0, h: px(400), stroke: '1E40AF', strokeWidth: 0.005, transparency: 70 },
        // Bottom separator
        { type: 'line', x: px(120), y: px(620), w: px(1040), h: 0, stroke: '1F2937', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(670), color: '6B7280', fontSize: pt(12) },
    },

    // --- CONTENT master ---
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(28), w: px(1100), h: px(48),
        fontSize: pt(18), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(100), w: px(1200), h: px(520),
        fontSize: pt(14), color: '111827', align: 'left',
      },
      decorations: [
        // Top gradient thin bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.04, fill: '1E40AF' },
        // Key message bar (dark bg)
        { type: 'rect', x: px(40), y: px(20), w: px(1200), h: px(60), fill: '0D1117' },
        // Gold left accent on key message bar
        { type: 'rect', x: px(40), y: px(20), w: 0.06, h: px(60), fill: 'D4AF37' },
        // Footer line
        { type: 'line', x: px(40), y: px(660), w: px(1200), h: 0, stroke: 'E5E7EB', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '6B7280', fontSize: pt(12) },
    },

    // --- DATA master (similar to content, slightly more chart space) ---
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(28), w: px(1100), h: px(48),
        fontSize: pt(18), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(100), w: px(1200), h: px(540),
        fontSize: pt(14), color: '111827', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.04, fill: '1E40AF' },
        { type: 'rect', x: px(40), y: px(20), w: px(1200), h: px(60), fill: '0D1117' },
        { type: 'rect', x: px(40), y: px(20), w: 0.06, h: px(60), fill: 'D4AF37' },
        { type: 'line', x: px(40), y: px(660), w: px(1200), h: 0, stroke: 'E5E7EB', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '6B7280', fontSize: pt(12) },
    },

    // --- SUMMARY (ending) master ---
    summary: {
      background: { fill: '0D1117' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(56), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(440), y: px(440), w: px(400), h: px(100),
        fontSize: pt(16), color: '9CA3AF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.06, fill: '1E40AF' },
        // Gold divider line
        { type: 'line', x: px(500), y: px(320), w: px(280), h: 0, stroke: 'D4AF37', strokeWidth: 0.03 },
        // Contact info card bg
        { type: 'rect', x: px(440), y: px(440), w: px(400), h: px(100), fill: '1F2937', transparency: 0 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'D4AF37', fontSize: pt(11) },
    },
  },
}

/* ================================================================
 * 2. McKinsey — Light professional, consulting style
 * ================================================================ */

const MCKINSEY: PptMasterTemplate = {
  id: 'mckinsey',
  name: 'McKinsey Style',
  nameZh: '麦肯锡咨询风格',
  description: '数据驱动、结构化思维、专业留白，适合战略咨询与投资分析',
  category: 'brand',
  colors: {
    primary: '#005587',
    secondary: '#0076A8',
    accent: '#F5A623',
    background: '#FFFFFF',
    text: '#2C3E50',
    textLight: '#5D6D7E',
  },
  fonts: {
    heading: 'Arial',
    body: 'Segoe UI',
  },
  masters: {
    // --- TITLE (cover) master ---
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(230), w: px(640), h: px(80),
        fontSize: pt(52), color: '2C3E50', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(360), w: px(640), h: px(160),
        fontSize: pt(18), color: '5D6D7E', align: 'left',
      },
      decorations: [
        // Left primary accent bar
        { type: 'rect', x: 0, y: 0, w: 0.125, h: 7.5, fill: '005587' },
        // Left amber thin bar
        { type: 'rect', x: 0.125, y: 0, w: 0.03, h: 7.5, fill: 'F5A623' },
        // Top-left horizontal lines
        { type: 'rect', x: px(60), y: px(55), w: px(180), h: 0.05, fill: '005587' },
        // Right-side decorative area (simplified)
        { type: 'rect', x: px(780), y: 0, w: px(500), h: 7.5, fill: '005587', transparency: 92 },
        // Separator lines
        { type: 'line', x: px(60), y: px(450), w: px(440), h: 0, stroke: 'ECF0F1', strokeWidth: 0.02 },
        { type: 'line', x: px(60), y: px(456), w: px(140), h: 0, stroke: '005587', strokeWidth: 0.02 },
        // Bottom line
        { type: 'line', x: px(60), y: px(680), w: px(1160), h: 0, stroke: 'ECF0F1', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(60), y: px(700), color: '7F8C8D', fontSize: pt(12) },
    },

    // --- CONTENT master ---
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(22), w: px(1000), h: px(48),
        fontSize: pt(28), color: '2C3E50', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(170), w: px(1160), h: px(450),
        fontSize: pt(14), color: '5D6D7E', align: 'left',
      },
      decorations: [
        // Top gradient bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.05, fill: '005587' },
        // Header bg
        { type: 'rect', x: 0, y: 0.05, w: 13.333, h: px(75), fill: 'FAFBFC' },
        // Section number tag
        { type: 'rect', x: px(60), y: px(22), w: px(50), h: px(40), fill: '005587' },
        // Key insight bar bg
        { type: 'rect', x: px(60), y: px(100), w: px(1160), h: px(50), fill: 'FFF8E1' },
        // Key insight left accent
        { type: 'rect', x: px(60), y: px(100), w: 0.05, h: px(50), fill: 'F5A623' },
        // Footer bg
        { type: 'rect', x: 0, y: px(640), w: 13.333, h: px(80), fill: 'FAFBFC' },
      ],
      slideNumber: { x: px(1180), y: px(676), color: 'FFFFFF', fontSize: pt(12) },
    },

    // --- DATA master ---
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(22), w: px(1000), h: px(48),
        fontSize: pt(28), color: '2C3E50', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(170), w: px(1160), h: px(450),
        fontSize: pt(14), color: '5D6D7E', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.05, fill: '005587' },
        { type: 'rect', x: 0, y: 0.05, w: 13.333, h: px(75), fill: 'FAFBFC' },
        { type: 'rect', x: px(60), y: px(22), w: px(50), h: px(40), fill: '005587' },
        { type: 'rect', x: 0, y: px(640), w: 13.333, h: px(80), fill: 'FAFBFC' },
      ],
      slideNumber: { x: px(1180), y: px(676), color: 'FFFFFF', fontSize: pt(12) },
    },

    // --- SUMMARY (ending) master ---
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(270), w: 13.333, h: px(70),
        fontSize: pt(52), color: '2C3E50', align: 'center', bold: true,
      },
      contentArea: {
        x: px(390), y: px(440), w: px(500), h: px(150),
        fontSize: pt(14), color: '7F8C8D', align: 'center',
      },
      decorations: [
        // Top gradient bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: 0.06, fill: '005587' },
        // "THANK YOU" label
        // Decorative separator line + dot (simplified to lines)
        { type: 'line', x: px(480), y: px(340), w: px(120), h: 0, stroke: '005587', strokeWidth: 0.03 },
        { type: 'line', x: px(680), y: px(340), w: px(120), h: 0, stroke: '005587', strokeWidth: 0.03 },
        // Contact card bg
        { type: 'rect', x: px(390), y: px(440), w: px(500), h: px(150), fill: 'FAFBFC' },
        { type: 'rect', x: px(390), y: px(440), w: 0.06, h: px(150), fill: '005587' },
        // Bottom info bar
        { type: 'rect', x: 0, y: px(640), w: 13.333, h: px(80), fill: 'FAFBFC' },
      ],
      slideNumber: { x: px(60), y: px(705), color: '7F8C8D', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 3. Academic Defense — Light academic, thesis defense style
 * ================================================================ */

const ACADEMIC_DEFENSE: PptMasterTemplate = {
  id: 'academic_defense',
  name: 'Academic Defense',
  nameZh: '学术答辩风格',
  description: '专业严谨、层次分明，深蓝标题栏 + 红色点缀，适合学术答辩与研究汇报',
  category: 'scenario',
  colors: {
    primary: '#003366',
    secondary: '#0066CC',
    accent: '#CC0000',
    background: '#FFFFFF',
    text: '#333333',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    // --- TITLE (cover) master ---
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(310), w: 13.333, h: px(70),
        fontSize: pt(56), color: '003366', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(500), w: 13.333, h: px(120),
        fontSize: pt(20), color: '666666', align: 'center',
      },
      decorations: [
        // Dark blue header bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(100), fill: '003366' },
        // Red left vertical bar on header
        { type: 'rect', x: 0, y: 0, w: 0.06, h: px(100), fill: 'CC0000' },
        // Decorative divider (line + dot simplified to line)
        { type: 'line', x: px(420), y: px(450), w: px(440), h: 0, stroke: '0066CC', strokeWidth: 0.02 },
        // Bottom info area
        { type: 'rect', x: 0, y: px(665), w: 13.333, h: px(55), fill: 'F5F7FA' },
      ],
      slideNumber: { x: px(640), y: px(698), color: '999999', fontSize: pt(12) },
    },

    // --- CONTENT master ---
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(40), y: px(14), w: px(1100), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(135), w: px(1200), h: px(515),
        fontSize: pt(16), color: '333333', align: 'left',
      },
      decorations: [
        // Dark blue header bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '003366' },
        // Red left vertical bar
        { type: 'rect', x: 0, y: 0, w: 0.06, h: px(70), fill: 'CC0000' },
        // Key message bar bg
        { type: 'rect', x: 0, y: px(70), w: 13.333, h: px(50), fill: 'E8F4FC' },
        // Blue left accent on key message bar
        { type: 'rect', x: 0, y: px(70), w: 0.06, h: px(50), fill: '0066CC' },
        // Footer line
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E8F4FC', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '666666', fontSize: pt(12) },
    },

    // --- DATA master ---
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(40), y: px(14), w: px(1100), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(135), w: px(1200), h: px(515),
        fontSize: pt(14), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '003366' },
        { type: 'rect', x: 0, y: 0, w: 0.06, h: px(70), fill: 'CC0000' },
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E8F4FC', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '666666', fontSize: pt(12) },
    },

    // --- SUMMARY (ending) master ---
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(270), w: 13.333, h: px(70),
        fontSize: pt(56), color: '003366', align: 'center', bold: true,
      },
      contentArea: {
        x: px(360), y: px(445), w: px(560), h: px(130),
        fontSize: pt(16), color: '666666', align: 'center',
      },
      decorations: [
        // Dark blue top bar
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(100), fill: '003366' },
        { type: 'rect', x: 0, y: 0, w: 0.06, h: px(100), fill: 'CC0000' },
        // Decorative divider line
        { type: 'line', x: px(460), y: px(405), w: px(360), h: 0, stroke: '0066CC', strokeWidth: 0.02 },
        // Contact info card
        { type: 'rect', x: px(360), y: px(445), w: px(560), h: px(130), fill: 'F5F7FA' },
        // Bottom info area
        { type: 'rect', x: 0, y: px(665), w: 13.333, h: px(55), fill: 'F5F7FA' },
      ],
      slideNumber: { x: px(1220), y: px(698), color: '999999', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 4. Tech Blue Business — Blue gradient, tech-business style
 * ================================================================ */

const TECH_BLUE: PptMasterTemplate = {
  id: 'tech_blue_business',
  name: 'Tech Blue Business',
  nameZh: '科技蓝商务风格',
  description: '科技商务风，蓝色渐变封面 + 白色内容页，适合企业报告与方案提案',
  category: 'general',
  colors: {
    primary: '#0078D7',
    secondary: '#002E5D',
    accent: '#4CA1E7',
    background: '#FFFFFF',
    text: '#333333',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    // --- TITLE (cover) master ---
    title: {
      background: { fill: '0078D7' },
      titleArea: {
        x: px(60), y: px(260), w: px(640), h: px(70),
        fontSize: pt(56), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(350), w: px(640), h: px(160),
        fontSize: pt(24), color: 'A0C4E3', align: 'left',
      },
      decorations: [
        // Cyan accent line below title
        { type: 'rect', x: px(60), y: px(200), w: px(600), h: 0.04, fill: '4CA1E7' },
        // White divider line
        { type: 'rect', x: px(60), y: px(420), w: px(200), h: 0.02, fill: 'FFFFFF', transparency: 50 },
        // Bottom wave simplified to layered rectangles
        { type: 'rect', x: 0, y: px(620), w: 13.333, h: px(100), fill: '002E5D', transparency: 50 },
        { type: 'rect', x: 0, y: px(660), w: 13.333, h: px(60), fill: '4CA1E7', transparency: 60 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },

    // --- CONTENT master ---
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(70), y: px(42), w: px(1000), h: px(48),
        fontSize: pt(36), color: '002E5D', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(500),
        fontSize: pt(18), color: '333333', align: 'left',
      },
      decorations: [
        // Blue left accent bar before title
        { type: 'rect', x: px(40), y: px(40), w: 0.10, h: px(40), fill: '0078D7' },
        // Title underline
        { type: 'line', x: px(40), y: px(100), w: px(1200), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        // Footer bar
        { type: 'rect', x: 0, y: px(690), w: 13.333, h: px(30), fill: 'F5F5F5' },
      ],
      slideNumber: { x: px(1240), y: px(710), color: '666666', fontSize: pt(12) },
    },

    // --- DATA master ---
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(70), y: px(42), w: px(1000), h: px(48),
        fontSize: pt(36), color: '002E5D', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(500),
        fontSize: pt(14), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: px(40), y: px(40), w: 0.10, h: px(40), fill: '0078D7' },
        { type: 'line', x: px(40), y: px(100), w: px(1200), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(690), w: 13.333, h: px(30), fill: 'F5F5F5' },
      ],
      slideNumber: { x: px(1240), y: px(710), color: '666666', fontSize: pt(12) },
    },

    // --- SUMMARY (ending) master ---
    summary: {
      background: { fill: '0078D7' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(72), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(540), w: px(600), h: px(100),
        fontSize: pt(16), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        // Top decorative line
        { type: 'rect', x: px(540), y: px(180), w: px(200), h: 0.03, fill: '4CA1E7' },
        // English subtitle area
        // Divider
        { type: 'rect', x: px(540), y: px(400), w: px(200), h: 0.02, fill: 'FFFFFF', transparency: 70 },
        // Contact info area bg
        { type: 'rect', x: px(340), y: px(540), w: px(600), h: px(100), fill: 'FFFFFF', transparency: 95 },
        // Bottom waves simplified
        { type: 'rect', x: 0, y: px(650), w: 13.333, h: px(70), fill: '002E5D', transparency: 60 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: '4CA1E7', transparency: 70 },
      ],
      slideNumber: { x: px(640), y: px(705), color: 'FFFFFF', fontSize: pt(10) },
    },
  },
}

/* ================================================================
 * 5. AI Ops — Telecom/enterprise digital intelligence, high-density
 * ================================================================ */

const AI_OPS: PptMasterTemplate = {
  id: 'ai_ops',
  name: 'AI Ops Enterprise',
  nameZh: '企业数智风格',
  description: '信息密集、结构化模块化、红蓝双色层次，适合电信运维架构与数字化转型方案',
  category: 'government',
  colors: {
    primary: '#C00000',
    secondary: '#2E75B6',
    accent: '#5B9BD5',
    background: '#FFFFFF',
    text: '#000000',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(160), y: px(280), w: px(700), h: px(70),
        fontSize: pt(48), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(160), y: px(370), w: px(700), h: px(140),
        fontSize: pt(18), color: '666666', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(60), h: 7.5, fill: 'C00000' },
        { type: 'rect', x: 0, y: px(360), w: px(60), h: px(360), fill: '2E75B6' },
        { type: 'line', x: px(160), y: px(480), w: px(400), h: 0, stroke: 'F2F2F2', strokeWidth: 0.02 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: 'F2F2F2' },
        { type: 'rect', x: 0, y: px(700), w: 13.333, h: px(20), fill: '2E75B6' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(50), y: px(20), w: px(1100), h: px(48),
        fontSize: pt(32), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(140), w: px(1200), h: px(520),
        fontSize: pt(14), color: '000000', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: 'C00000' },
        { type: 'rect', x: px(30), y: px(20), w: px(10), h: px(40), fill: 'C00000' },
        { type: 'rect', x: 0, y: px(80), w: 13.333, h: px(60), fill: 'F2F2F2' },
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E7E6E6', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: 'F2F2F2' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(50), y: px(20), w: px(1100), h: px(48),
        fontSize: pt(32), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(140), w: px(1200), h: px(540),
        fontSize: pt(14), color: '000000', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: 'C00000' },
        { type: 'rect', x: px(30), y: px(20), w: px(10), h: px(40), fill: 'C00000' },
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E7E6E6', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: 'F2F2F2' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(160), y: px(280), w: px(700), h: px(70),
        fontSize: pt(48), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(160), y: px(370), w: px(700), h: px(140),
        fontSize: pt(18), color: '666666', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(60), h: 7.5, fill: 'C00000' },
        { type: 'rect', x: 0, y: px(360), w: px(60), h: px(360), fill: '2E75B6' },
        { type: 'rect', x: px(140), y: px(440), w: px(740), h: px(120), fill: 'FDF3EB' },
        { type: 'rect', x: px(140), y: px(440), w: px(740), h: px(120), fill: 'none', stroke: 'F8CBAD' },
        { type: 'rect', x: 0, y: px(700), w: 13.333, h: px(20), fill: '2E75B6' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 6. Anthropic — Tech-forward, dark/light hybrid
 * ================================================================ */

const ANTHROPIC: PptMasterTemplate = {
  id: 'anthropic',
  name: 'Anthropic Style',
  nameZh: 'Anthropic 科技风',
  description: '深色封面/章节 + 浅色内容页，橙蓝绿三色强调，适合AI/LLM技术分享与产品发布',
  category: 'brand',
  colors: {
    primary: '#D97757',
    secondary: '#4A90D9',
    accent: '#10B981',
    background: '#1A1A2E',
    text: '#1A1A2E',
    textLight: '#64748B',
  },
  fonts: {
    heading: 'Arial',
    body: 'Arial',
  },
  masters: {
    title: {
      background: { fill: '1A1A2E' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(56), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(365), w: 13.333, h: px(100),
        fontSize: pt(26), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: 'D97757' },
        { type: 'rect', x: px(60), y: px(60), w: px(80), h: px(4), fill: 'D97757' },
        { type: 'rect', x: px(540), y: px(400), w: px(200), h: px(3), fill: 'D97757' },
        { type: 'line', x: px(60), y: px(650), w: px(1160), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: '64748B', fontSize: pt(14) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(80), w: px(1100), h: px(48),
        fontSize: pt(32), color: '1A1A2E', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(160), w: px(1160), h: px(460),
        fontSize: pt(16), color: '1A1A2E', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: 'D97757' },
        { type: 'line', x: px(60), y: px(140), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.01 },
        { type: 'rect', x: px(60), y: px(180), w: px(360), h: px(6), fill: '10B981' },
        { type: 'rect', x: px(460), y: px(180), w: px(360), h: px(6), fill: '4A90D9' },
        { type: 'rect', x: px(860), y: px(180), w: px(360), h: px(6), fill: 'D97757' },
      ],
      slideNumber: { x: px(640), y: px(680), color: '64748B', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(80), w: px(1100), h: px(48),
        fontSize: pt(32), color: '1A1A2E', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(160), w: px(1160), h: px(480),
        fontSize: pt(14), color: '1A1A2E', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: 'D97757' },
        { type: 'line', x: px(60), y: px(140), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(640), y: px(680), color: '64748B', fontSize: pt(14) },
    },
    summary: {
      background: { fill: '1A1A2E' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(56), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(370), w: 13.333, h: px(120),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: 'D97757' },
        { type: 'rect', x: px(540), y: px(400), w: px(200), h: px(3), fill: 'D97757' },
        { type: 'line', x: px(60), y: px(650), w: px(1160), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: '64748B', fontSize: pt(14) },
    },
  },
}

/* ================================================================
 * 7. China Telecom — Telecom enterprise, red + silver-gray
 * ================================================================ */

const CHINA_TELECOM: PptMasterTemplate = {
  id: 'china_telecom',
  name: 'China Telecom',
  nameZh: '中国电信风格',
  description: '电信红标题栏 + 银灰结构带，权威稳重，适合政企方案汇报与数字化转型简报',
  category: 'brand',
  colors: {
    primary: '#C00000',
    secondary: '#D9D9D9',
    accent: '#2B2F33',
    background: '#FFFFFF',
    text: '#2B2F33',
    textLight: '#6B7280',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(240), w: px(600), h: px(70),
        fontSize: pt(42), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(340), w: px(600), h: px(160),
        fontSize: pt(18), color: '6B7280', align: 'left',
      },
      decorations: [
        { type: 'rect', x: px(72), y: px(200), w: px(180), h: px(4), fill: 'C00000' },
        { type: 'line', x: px(72), y: px(450), w: px(440), h: 0, stroke: 'CFCFCF', strokeWidth: 0.01 },
        { type: 'rect', x: px(780), y: 0, w: px(500), h: 7.5, fill: 'D9D9D9', transparency: 85 },
      ],
      slideNumber: { x: px(72), y: px(670), color: '999999', fontSize: pt(13) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(32), w: px(1000), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(132), w: px(1136), h: px(500),
        fontSize: pt(16), color: '2B2F33', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(96), fill: 'C00000' },
        { type: 'rect', x: px(72), y: px(32), w: px(120), h: px(36), fill: 'FFFFFF', transparency: 20 },
        { type: 'rect', x: px(200), y: px(32), w: px(900), h: px(36), fill: 'D9D9D9', transparency: 30 },
        { type: 'line', x: px(72), y: px(100), w: px(1136), h: 0, stroke: 'CFCFCF', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1208), y: px(676), color: '999999', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(32), w: px(1000), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(132), w: px(1136), h: px(520),
        fontSize: pt(14), color: '2B2F33', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(96), fill: 'C00000' },
        { type: 'rect', x: px(72), y: px(32), w: px(120), h: px(36), fill: 'FFFFFF', transparency: 20 },
        { type: 'rect', x: px(200), y: px(32), w: px(900), h: px(36), fill: 'D9D9D9', transparency: 30 },
        { type: 'line', x: px(72), y: px(100), w: px(1136), h: 0, stroke: 'CFCFCF', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1208), y: px(676), color: '999999', fontSize: pt(12) },
    },
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(240), w: px(600), h: px(70),
        fontSize: pt(42), color: 'C00000', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(340), w: px(600), h: px(160),
        fontSize: pt(18), color: '6B7280', align: 'left',
      },
      decorations: [
        { type: 'rect', x: px(72), y: px(200), w: px(180), h: px(4), fill: 'C00000' },
        { type: 'line', x: px(72), y: px(450), w: px(440), h: 0, stroke: 'CFCFCF', strokeWidth: 0.01 },
        { type: 'rect', x: px(780), y: 0, w: px(500), h: 7.5, fill: 'D9D9D9', transparency: 85 },
      ],
      slideNumber: { x: px(72), y: px(670), color: '999999', fontSize: pt(13) },
    },
  },
}

/* ================================================================
 * 8. Google Style — Light, four-color brand accents
 * ================================================================ */

const GOOGLE_STYLE: PptMasterTemplate = {
  id: 'google_style',
  name: 'Google Style',
  nameZh: '谷歌品牌风格',
  description: '白色/浅灰背景 + Google四色品牌强调，现代简洁、数据驱动，适合年度报告与技术分享',
  category: 'brand',
  colors: {
    primary: '#4285F4',
    secondary: '#34A853',
    accent: '#EA4335',
    background: '#FFFFFF',
    text: '#1A237E',
    textLight: '#5F6368',
  },
  fonts: {
    heading: 'Arial',
    body: 'Arial',
  },
  masters: {
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(220), w: px(700), h: px(70),
        fontSize: pt(52), color: '1A237E', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(320), w: px(700), h: px(160),
        fontSize: pt(20), color: '5F6368', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(10), h: px(180), fill: '4285F4' },
        { type: 'rect', x: 0, y: px(180), w: px(10), h: px(180), fill: 'EA4335' },
        { type: 'rect', x: 0, y: px(360), w: px(10), h: px(180), fill: 'FBBC04' },
        { type: 'rect', x: 0, y: px(540), w: px(10), h: px(180), fill: '34A853' },
        { type: 'rect', x: px(60), y: px(420), w: px(150), h: px(4), fill: '4285F4' },
        { type: 'rect', x: px(210), y: px(420), w: px(70), h: px(4), fill: 'EA4335' },
        { type: 'rect', x: px(280), y: px(420), w: px(70), h: px(4), fill: 'FBBC04' },
        { type: 'rect', x: px(350), y: px(420), w: px(170), h: px(4), fill: '34A853' },
      ],
      slideNumber: { x: px(60), y: px(670), color: '9AA0A6', fontSize: pt(14) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(50), w: px(1000), h: px(60),
        fontSize: pt(46), color: '1A237E', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(130), w: px(1160), h: px(500),
        fontSize: pt(16), color: '5F6368', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '4285F4' },
        { type: 'rect', x: 0, y: px(6), w: px(40), h: px(6), fill: 'EA4335' },
        { type: 'rect', x: px(40), y: px(6), w: px(40), h: px(6), fill: 'FBBC04' },
        { type: 'rect', x: px(80), y: px(6), w: px(40), h: px(6), fill: '34A853' },
        { type: 'line', x: px(60), y: px(110), w: px(1160), h: 0, stroke: 'E8EAED', strokeWidth: 0.02 },
      ],
      slideNumber: { x: px(60), y: px(670), color: '9AA0A6', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(50), w: px(1000), h: px(60),
        fontSize: pt(46), color: '1A237E', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(130), w: px(1160), h: px(520),
        fontSize: pt(14), color: '5F6368', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '4285F4' },
        { type: 'rect', x: 0, y: px(6), w: px(40), h: px(6), fill: 'EA4335' },
        { type: 'rect', x: px(40), y: px(6), w: px(40), h: px(6), fill: 'FBBC04' },
        { type: 'rect', x: px(80), y: px(6), w: px(40), h: px(6), fill: '34A853' },
        { type: 'line', x: px(60), y: px(110), w: px(1160), h: 0, stroke: 'E8EAED', strokeWidth: 0.02 },
      ],
      slideNumber: { x: px(60), y: px(670), color: '9AA0A6', fontSize: pt(14) },
    },
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(52), color: '1A237E', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(150),
        fontSize: pt(16), color: '5F6368', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(10), h: px(180), fill: '4285F4' },
        { type: 'rect', x: 0, y: px(180), w: px(10), h: px(180), fill: 'EA4335' },
        { type: 'rect', x: 0, y: px(360), w: px(10), h: px(180), fill: 'FBBC04' },
        { type: 'rect', x: 0, y: px(540), w: px(10), h: px(180), fill: '34A853' },
        { type: 'rect', x: px(540), y: px(380), w: px(200), h: px(4), fill: '4285F4' },
        { type: 'rect', x: px(540), y: px(380), w: px(200), h: px(4), fill: '4285F4' },
      ],
      slideNumber: { x: px(60), y: px(670), color: '9AA0A6', fontSize: pt(14) },
    },
  },
}

/* ================================================================
 * 9. Government Blue — Grand, tech-forward government style
 * ================================================================ */

const GOVERNMENT_BLUE: PptMasterTemplate = {
  id: 'government_blue',
  name: 'Government Blue',
  nameZh: '政务蓝风格',
  description: '白色背景 + 蓝色渐变装饰，科技现代政务风格，适合智慧城市与数字化报告',
  category: 'government',
  colors: {
    primary: '#0050B3',
    secondary: '#00B4D8',
    accent: '#003366',
    background: '#FFFFFF',
    text: '#1A1A1A',
    textLight: '#4A5568',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '0050B3' },
      titleArea: {
        x: px(60), y: px(300), w: px(900), h: px(70),
        fontSize: pt(52), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(390), w: px(900), h: px(120),
        fontSize: pt(26), color: '90E0EF', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00B4D8' },
        { type: 'rect', x: 0, y: px(180), w: px(8), h: px(360), fill: '00B4D8' },
        { type: 'rect', x: px(16), y: px(220), w: px(3), h: px(280), fill: '00B4D8', transparency: 50 },
        { type: 'rect', x: 0, y: px(260), w: px(900), h: px(180), fill: '000000', transparency: 75 },
        { type: 'rect', x: 0, y: px(260), w: px(8), h: px(180), fill: '00B4D8' },
        { type: 'line', x: px(60), y: px(480), w: px(340), h: 0, stroke: '00B4D8', strokeWidth: 0.02 },
        { type: 'rect', x: 0, y: px(700), w: 13.333, h: px(20), fill: '003366' },
        { type: 'rect', x: 0, y: px(700), w: px(400), h: px(20), fill: '00B4D8', transparency: 60 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(14) },
    },
    content: {
      background: { fill: 'F8FCFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(550),
        fontSize: pt(16), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00B4D8' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '0050B3' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E4E7EB', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '0050B3' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'F8FCFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(560),
        fontSize: pt(14), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00B4D8' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '0050B3' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E4E7EB', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '0050B3' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    summary: {
      background: { fill: '0050B3' },
      titleArea: {
        x: 0, y: px(280), w: 13.333, h: px(70),
        fontSize: pt(52), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00B4D8' },
        { type: 'line', x: px(540), y: px(380), w: px(200), h: 0, stroke: '00B4D8', strokeWidth: 0.03 },
        { type: 'rect', x: px(340), y: px(440), w: px(600), h: px(130), fill: '000000', transparency: 75 },
        { type: 'rect', x: px(340), y: px(440), w: px(6), h: px(130), fill: '00B4D8' },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 10. Government Red — Authoritative, dignified government style
 * ================================================================ */

const GOVERNMENT_RED: PptMasterTemplate = {
  id: 'government_red',
  name: 'Government Red',
  nameZh: '政务红风格',
  description: '白色背景 + 政务红/蓝双色强调，权威庄重，适合政府工作报告与党建场景',
  category: 'government',
  colors: {
    primary: '#8B0000',
    secondary: '#003366',
    accent: '#DAA520',
    background: '#FFFFFF',
    text: '#1A1A1A',
    textLight: '#4A5568',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '003366' },
      titleArea: {
        x: 0, y: px(280), w: 13.333, h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(400), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '8B0000' },
        { type: 'rect', x: px(540), y: px(240), w: px(200), h: px(4), fill: 'DAA520' },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '8B0000' },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(550),
        fontSize: pt(16), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '8B0000' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '8B0000' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E4E7EB', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '8B0000' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(560),
        fontSize: pt(14), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '8B0000' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '8B0000' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E4E7EB', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '8B0000' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    summary: {
      background: { fill: '003366' },
      titleArea: {
        x: 0, y: px(280), w: 13.333, h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(400), w: 13.333, h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '8B0000' },
        { type: 'rect', x: px(540), y: px(240), w: px(200), h: px(4), fill: 'DAA520' },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '8B0000' },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 11. Medical University — Medical blue + life green
 * ================================================================ */

const MEDICAL_UNIVERSITY: PptMasterTemplate = {
  id: 'medical_university',
  name: 'Medical University',
  nameZh: '医学高校风格',
  description: '医学蓝标题栏 + 生命绿点缀，专业严谨、充满生机，适合医疗学术报告与病例讨论',
  category: 'scenario',
  colors: {
    primary: '#0066B3',
    secondary: '#004080',
    accent: '#00A86B',
    background: '#FFFFFF',
    text: '#333333',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(300), w: 13.333, h: px(70),
        fontSize: pt(52), color: '0066B3', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(410), w: 13.333, h: px(120),
        fontSize: pt(20), color: '666666', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '0066B3' },
        { type: 'rect', x: 0, y: 0, w: px(6), h: px(70), fill: 'FF6B35' },
        { type: 'line', x: px(420), y: px(450), w: px(440), h: 0, stroke: '00A86B', strokeWidth: 0.02 },
        { type: 'rect', x: 0, y: px(665), w: 13.333, h: px(55), fill: 'F5F7FA' },
      ],
      slideNumber: { x: px(640), y: px(698), color: '999999', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(40), y: px(14), w: px(1100), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(135), w: px(1200), h: px(515),
        fontSize: pt(16), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '0066B3' },
        { type: 'rect', x: 0, y: 0, w: px(6), h: px(70), fill: 'FF6B35' },
        { type: 'rect', x: 0, y: px(70), w: 13.333, h: px(50), fill: 'E6F3FA' },
        { type: 'rect', x: 0, y: px(70), w: px(6), h: px(50), fill: '0066B3' },
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E6F3FA', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '666666', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(40), y: px(14), w: px(1100), h: px(48),
        fontSize: pt(28), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(40), y: px(135), w: px(1200), h: px(515),
        fontSize: pt(14), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '0066B3' },
        { type: 'rect', x: 0, y: 0, w: px(6), h: px(70), fill: 'FF6B35' },
        { type: 'line', x: px(40), y: px(665), w: px(1200), h: 0, stroke: 'E6F3FA', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '666666', fontSize: pt(12) },
    },
    summary: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(300), w: 13.333, h: px(70),
        fontSize: pt(52), color: '0066B3', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(410), w: 13.333, h: px(120),
        fontSize: pt(20), color: '666666', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(70), fill: '0066B3' },
        { type: 'rect', x: 0, y: 0, w: px(6), h: px(70), fill: 'FF6B35' },
        { type: 'line', x: px(420), y: px(450), w: px(440), h: 0, stroke: '00A86B', strokeWidth: 0.02 },
        { type: 'rect', x: 0, y: px(665), w: 13.333, h: px(55), fill: 'F5F7FA' },
      ],
      slideNumber: { x: px(640), y: px(698), color: '999999', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 12. Pixel Retro — Dark neon, 8-bit geek style
 * ================================================================ */

const PIXEL_RETRO: PptMasterTemplate = {
  id: 'pixel_retro',
  name: 'Pixel Retro',
  nameZh: '像素复古风格',
  description: '深空黑背景 + 霓虹强调色，复古游戏与极客科技感，适合技术分享与游戏主题',
  category: 'special',
  colors: {
    primary: '#39FF14',
    secondary: '#00D4FF',
    accent: '#FF2E97',
    background: '#0D1117',
    text: '#E6EDF3',
    textLight: '#8B949E',
  },
  fonts: {
    heading: 'Consolas',
    body: 'Arial',
  },
  masters: {
    title: {
      background: { fill: '0D1117' },
      titleArea: {
        x: 0, y: px(240), w: 13.333, h: px(80),
        fontSize: pt(52), color: '39FF14', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(360), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'E6EDF3', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: 0, y: px(4), w: 13.333, h: px(2), fill: '39FF14', transparency: 50 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(4), fill: '39FF14', transparency: 50 },
        { type: 'rect', x: 0, y: px(684), w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: px(60), y: px(60), w: px(12), h: px(12), fill: '39FF14' },
        { type: 'rect', x: px(72), y: px(60), w: px(12), h: px(12), fill: '39FF14', transparency: 60 },
        { type: 'rect', x: px(84), y: px(60), w: px(12), h: px(12), fill: '39FF14', transparency: 30 },
      ],
      slideNumber: { x: px(640), y: px(660), color: '8B949E', fontSize: pt(14) },
    },
    content: {
      background: { fill: '0D1117' },
      titleArea: {
        x: px(60), y: px(50), w: px(1100), h: px(70),
        fontSize: pt(36), color: '39FF14', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(510),
        fontSize: pt(16), color: 'E6EDF3', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(4), fill: '39FF14', transparency: 50 },
        { type: 'rect', x: 0, y: px(684), w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'line', x: px(60), y: px(130), w: px(1160), h: 0, stroke: '30363D', strokeWidth: 0.02 },
      ],
      slideNumber: { x: px(1220), y: px(660), color: '8B949E', fontSize: pt(14) },
    },
    data: {
      background: { fill: '0D1117' },
      titleArea: {
        x: px(60), y: px(50), w: px(1100), h: px(70),
        fontSize: pt(36), color: '39FF14', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(530),
        fontSize: pt(14), color: 'E6EDF3', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: 0, y: px(684), w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'line', x: px(60), y: px(130), w: px(1160), h: 0, stroke: '30363D', strokeWidth: 0.02 },
      ],
      slideNumber: { x: px(1220), y: px(660), color: '8B949E', fontSize: pt(14) },
    },
    summary: {
      background: { fill: '0D1117' },
      titleArea: {
        x: 0, y: px(240), w: 13.333, h: px(80),
        fontSize: pt(52), color: '39FF14', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(360), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'E6EDF3', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: 0, y: px(4), w: 13.333, h: px(2), fill: '39FF14', transparency: 50 },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(4), fill: '39FF14', transparency: 50 },
        { type: 'rect', x: 0, y: px(684), w: 13.333, h: px(4), fill: '39FF14' },
        { type: 'rect', x: px(540), y: px(340), w: px(200), h: px(4), fill: 'FF2E97' },
      ],
      slideNumber: { x: px(640), y: px(660), color: '8B949E', fontSize: pt(14) },
    },
  },
}

/* ================================================================
 * 13. Psychology Attachment — Warm, healing, trustworthy
 * ================================================================ */

const PSYCHOLOGY_ATTACHMENT: PptMasterTemplate = {
  id: 'psychology_attachment',
  name: 'Psychology Healing',
  nameZh: '心理学疗愈风格',
  description: '云白背景 + 蓝绿渐变强调 + 彩色语义，温暖专业，适合心理治疗培训与咨询讲座',
  category: 'scenario',
  colors: {
    primary: '#2E5C8E',
    secondary: '#3D8B7A',
    accent: '#E07843',
    background: '#F8FAFC',
    text: '#374151',
    textLight: '#6B7280',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { gradient: { stops: [{ position: 0, color: '1E3A5F' }, { position: 0.5, color: '2E5C8E' }, { position: 1, color: '3D8B7A' }] } },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(52), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(370), w: 13.333, h: px(100),
        fontSize: pt(24), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: px(540), y: px(180), w: px(200), h: px(3), fill: 'E07843' },
        { type: 'rect', x: px(340), y: px(500), w: px(600), h: px(100), fill: 'FFFFFF', transparency: 90 },
        { type: 'rect', x: px(340), y: px(500), w: px(6), h: px(100), fill: '3D8B7A' },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(14) },
    },
    content: {
      background: { fill: 'F8FAFC' },
      titleArea: {
        x: px(60), y: px(60), w: px(1100), h: px(60),
        fontSize: pt(32), color: '1E293B', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(500),
        fontSize: pt(16), color: '374151', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(8), h: 7.5, fill: '2E5C8E' },
        { type: 'line', x: px(60), y: px(125), w: px(1160), h: 0, stroke: 'E5E7EB', strokeWidth: 0.015 },
        { type: 'rect', x: px(60), y: px(650), w: px(1160), h: px(30), fill: 'E5E7EB', transparency: 50 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: '6B7280', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'F8FAFC' },
      titleArea: {
        x: px(60), y: px(60), w: px(1100), h: px(60),
        fontSize: pt(32), color: '1E293B', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(140), w: px(1160), h: px(520),
        fontSize: pt(14), color: '374151', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(8), h: 7.5, fill: '2E5C8E' },
        { type: 'line', x: px(60), y: px(125), w: px(1160), h: 0, stroke: 'E5E7EB', strokeWidth: 0.015 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: '6B7280', fontSize: pt(14) },
    },
    summary: {
      background: { gradient: { stops: [{ position: 0, color: '1E3A5F' }, { position: 0.5, color: '2E5C8E' }, { position: 1, color: '3D8B7A' }] } },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(56), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: px(540), y: px(180), w: px(200), h: px(3), fill: 'E07843' },
        { type: 'rect', x: px(340), y: px(440), w: px(600), h: px(130), fill: 'FFFFFF', transparency: 90 },
        { type: 'rect', x: px(340), y: px(440), w: px(6), h: px(130), fill: '3D8B7A' },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(14) },
    },
  },
}

/* ================================================================
 * 14. Smart Red — Vibrant red-orange business, geometric
 * ================================================================ */

const SMART_RED: PptMasterTemplate = {
  id: 'smart_red',
  name: 'Smart Red-Orange',
  nameZh: '智红橙商务风格',
  description: '深色/彩色封面 + 浅色内容页，几何切割，现代活力，适合科技公司介绍与教育方案',
  category: 'general',
  colors: {
    primary: '#DE3545',
    secondary: '#F0964D',
    accent: '#333333',
    background: '#F5F5F7',
    text: '#333333',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Arial',
    body: 'Arial',
  },
  masters: {
    title: {
      background: { fill: 'F5F5F7' },
      titleArea: {
        x: px(400), y: px(260), w: px(700), h: px(80),
        fontSize: pt(60), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(400), y: px(370), w: px(700), h: px(140),
        fontSize: pt(20), color: '666666', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(350), h: px(350), fill: 'DE3545' },
        { type: 'rect', x: 0, y: px(420), w: px(300), h: px(300), fill: '333333' },
        { type: 'rect', x: px(880), y: px(320), w: px(400), h: px(400), fill: 'DE3545' },
      ],
      slideNumber: { x: px(60), y: px(670), color: '999999', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'F5F5F7' },
      titleArea: {
        x: px(60), y: px(100), w: px(1000), h: px(50),
        fontSize: pt(32), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(180), w: px(1160), h: px(460),
        fontSize: pt(16), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(80), fill: 'FFFFFF' },
        { type: 'rect', x: px(1100), y: 0, w: px(180), h: px(80), fill: 'DE3545' },
        { type: 'line', x: px(60), y: px(170), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(670), color: '999999', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'F5F5F7' },
      titleArea: {
        x: px(60), y: px(100), w: px(1000), h: px(50),
        fontSize: pt(32), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(180), w: px(1160), h: px(480),
        fontSize: pt(14), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(80), fill: 'FFFFFF' },
        { type: 'rect', x: px(1100), y: 0, w: px(180), h: px(80), fill: 'DE3545' },
        { type: 'line', x: px(60), y: px(170), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(670), color: '999999', fontSize: pt(12) },
    },
    summary: {
      background: { fill: 'F5F5F7' },
      titleArea: {
        x: px(400), y: px(260), w: px(700), h: px(80),
        fontSize: pt(60), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(400), y: px(370), w: px(700), h: px(140),
        fontSize: pt(20), color: '666666', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(350), h: px(350), fill: 'DE3545' },
        { type: 'rect', x: 0, y: px(420), w: px(300), h: px(300), fill: '333333' },
        { type: 'rect', x: px(880), y: px(320), w: px(400), h: px(400), fill: 'DE3545' },
      ],
      slideNumber: { x: px(60), y: px(670), color: '999999', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 15. PowerChina Standard — SOE blue, steady & international
 * ================================================================ */

const POWERCHINA_STANDARD: PptMasterTemplate = {
  id: 'powerchina_standard',
  name: 'PowerChina Standard',
  nameZh: '中国电建常规风格',
  description: '电建蓝品牌色 + 中国红点缀，专业稳重，适合工程项目报告与国企汇报',
  category: 'brand',
  colors: {
    primary: '#00418D',
    secondary: '#0066CC',
    accent: '#C41E3A',
    background: '#FFFFFF',
    text: '#1A1A1A',
    textLight: '#4A5568',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '002B5C' },
      titleArea: {
        x: px(60), y: px(280), w: px(900), h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(380), w: px(900), h: px(140),
        fontSize: pt(18), color: 'FFFFFF', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00418D' },
        { type: 'rect', x: 0, y: px(180), w: px(8), h: px(360), fill: '00418D' },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: 'C41E3A' },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(100), w: px(1160), h: px(560),
        fontSize: pt(16), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00418D' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '00418D' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '00418D' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '1A1A1A', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(100), w: px(1160), h: px(570),
        fontSize: pt(14), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00418D' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '00418D' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '00418D' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '718096', fontSize: pt(14) },
    },
    summary: {
      background: { fill: '002B5C' },
      titleArea: {
        x: px(60), y: px(280), w: px(900), h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(380), w: px(900), h: px(140),
        fontSize: pt(18), color: 'FFFFFF', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '00418D' },
        { type: 'rect', x: 0, y: px(180), w: px(8), h: px(360), fill: '00418D' },
        { type: 'rect', x: 0, y: px(680), w: 13.333, h: px(40), fill: 'C41E3A' },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 16. PowerChina Modern — Deep blue tech gradient, precision grid
 * ================================================================ */

const POWERCHINA_MODERN: PptMasterTemplate = {
  id: 'powerchina_modern',
  name: 'PowerChina Modern',
  nameZh: '中国电建现代风格',
  description: '深蓝科技渐变 + 精密网格纹理，宏大叙事与现代精确感，适合重大项目与国际业务',
  category: 'brand',
  colors: {
    primary: '#00418D',
    secondary: '#0066CC',
    accent: '#C41E3A',
    background: '#001F45',
    text: '#FFFFFF',
    textLight: '#E2E8F0',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '001F45' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(60), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(380), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'E2E8F0', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(8), fill: '00418D' },
        { type: 'rect', x: px(540), y: px(200), w: px(200), h: px(4), fill: '0066CC' },
        { type: 'line', x: px(60), y: px(650), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'E2E8F0', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(40), w: px(1000), h: px(50),
        fontSize: pt(36), color: '00418D', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(120), w: px(1160), h: px(520),
        fontSize: pt(16), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(8), fill: '00418D' },
        { type: 'line', x: px(60), y: px(100), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.015 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: '718096', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(40), w: px(1000), h: px(50),
        fontSize: pt(36), color: '00418D', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(120), w: px(1160), h: px(540),
        fontSize: pt(14), color: '1A1A1A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(8), fill: '00418D' },
        { type: 'line', x: px(60), y: px(100), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.015 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: '718096', fontSize: pt(12) },
    },
    summary: {
      background: { fill: '001F45' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(60), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(380), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'E2E8F0', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(8), fill: '00418D' },
        { type: 'rect', x: px(540), y: px(200), w: px(200), h: px(4), fill: '0066CC' },
        { type: 'line', x: px(60), y: px(650), w: px(1160), h: 0, stroke: 'E2E8F0', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'E2E8F0', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 17. CATARC Business — Modern tech-blue + clean white
 * ================================================================ */

const CATARC_BUSINESS: PptMasterTemplate = {
  id: 'catarc_business',
  name: 'CATARC Business',
  nameZh: '中汽研商务风格',
  description: '深蓝科技渐变封面 + 纯白内容页，现代科技权威，适合认证展示与高端商务汇报',
  category: 'brand',
  colors: {
    primary: '#003366',
    secondary: '#0050B3',
    accent: '#D32F2F',
    background: '#FFFFFF',
    text: '#1F2937',
    textLight: '#6B7280',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '003366' },
      titleArea: {
        x: px(60), y: px(280), w: px(900), h: px(70),
        fontSize: pt(56), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(380), w: px(900), h: px(140),
        fontSize: pt(18), color: 'FFFFFF', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '0050B3' },
        { type: 'rect', x: px(60), y: px(200), w: px(200), h: px(4), fill: '0050B3' },
        { type: 'line', x: px(60), y: px(620), w: px(1160), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(1220), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(32), color: '003366', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(550),
        fontSize: pt(16), color: '1F2937', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '0050B3' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(36), fill: '003366' },
        { type: 'line', x: px(60), y: px(80), w: px(1160), h: 0, stroke: 'E5E7EB', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(670), color: '6B7280', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(60), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(32), color: '003366', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(570),
        fontSize: pt(14), color: '1F2937', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '0050B3' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(36), fill: '003366' },
        { type: 'line', x: px(60), y: px(80), w: px(1160), h: 0, stroke: 'E5E7EB', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(670), color: '6B7280', fontSize: pt(12) },
    },
    summary: {
      background: { fill: '003366' },
      titleArea: {
        x: 0, y: px(280), w: 13.333, h: px(70),
        fontSize: pt(56), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(6), fill: '0050B3' },
        { type: 'rect', x: px(540), y: px(200), w: px(200), h: px(4), fill: '0050B3' },
        { type: 'line', x: px(60), y: px(620), w: px(1160), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 18. CATARC Standard — Professional, deep blue accent
 * ================================================================ */

const CATARC_STANDARD: PptMasterTemplate = {
  id: 'catarc_standard',
  name: 'CATARC Standard',
  nameZh: '中汽研常规风格',
  description: '深蓝品牌色 + 红色强调，专业权威可信，适合产品认证展示与评价报告',
  category: 'brand',
  colors: {
    primary: '#004098',
    secondary: '#0066CC',
    accent: '#CC0000',
    background: '#FFFFFF',
    text: '#333333',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(48), color: '004098', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(370), w: 13.333, h: px(140),
        fontSize: pt(20), color: '666666', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '004098' },
        { type: 'line', x: px(460), y: px(450), w: px(360), h: 0, stroke: '004098', strokeWidth: 0.02 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '004098' },
      ],
      slideNumber: { x: px(640), y: px(695), color: '999999', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(100), w: px(1160), h: px(560),
        fontSize: pt(16), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '004098' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '004098' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '004098' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(130), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(28), color: '333333', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(100), w: px(1160), h: px(570),
        fontSize: pt(14), color: '333333', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '004098' },
        { type: 'rect', x: px(60), y: px(30), w: px(50), h: px(50), fill: '004098' },
        { type: 'line', x: px(60), y: px(95), w: px(1160), h: 0, stroke: 'E0E0E0', strokeWidth: 0.01 },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '004098' },
      ],
      slideNumber: { x: px(1220), y: px(695), color: '999999', fontSize: pt(12) },
    },
    summary: {
      background: { fill: '004098' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(4), fill: '004098' },
        { type: 'rect', x: 0, y: px(716), w: 13.333, h: px(4), fill: '004098' },
      ],
      slideNumber: { x: px(640), y: px(695), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 19. CATARC Modern — Future tech, deep night + neon cyan
 * ================================================================ */

const CATARC_MODERN: PptMasterTemplate = {
  id: 'catarc_modern',
  name: 'CATARC Modern',
  nameZh: '中汽研现代风格',
  description: '沉浸式深色封面 + 浅灰内容页，霓虹青/科技蓝强调，未来科技感，适合前沿技术展示',
  category: 'brand',
  colors: {
    primary: '#1890FF',
    secondary: '#00E5FF',
    accent: '#001529',
    background: '#F7F9FC',
    text: '#1F2937',
    textLight: '#6B7280',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: '001529' },
      titleArea: {
        x: px(80), y: px(280), w: px(900), h: px(80),
        fontSize: pt(64), color: 'FFFFFF', align: 'left', bold: true,
      },
      contentArea: {
        x: px(80), y: px(390), w: px(900), h: px(140),
        fontSize: pt(20), color: 'E5E7EB', align: 'left',
      },
      decorations: [
        { type: 'rect', x: px(80), y: px(250), w: px(200), h: px(4), fill: '1890FF' },
        { type: 'rect', x: px(280), y: px(250), w: px(100), h: px(4), fill: '00E5FF' },
        { type: 'line', x: px(80), y: px(620), w: px(1120), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(1200), y: px(680), color: 'E5E7EB', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'F7F9FC' },
      titleArea: {
        x: px(80), y: px(40), w: px(1000), h: px(50),
        fontSize: pt(36), color: '001529', align: 'left', bold: true,
      },
      contentArea: {
        x: px(80), y: px(120), w: px(1120), h: px(520),
        fontSize: pt(16), color: '374151', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(8), h: px(100), fill: '1890FF' },
        { type: 'line', x: px(80), y: px(100), w: px(1120), h: 0, stroke: 'E5E7EB', strokeWidth: 0.015 },
      ],
      slideNumber: { x: px(1200), y: px(680), color: '6B7280', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'F7F9FC' },
      titleArea: {
        x: px(80), y: px(40), w: px(1000), h: px(50),
        fontSize: pt(36), color: '001529', align: 'left', bold: true,
      },
      contentArea: {
        x: px(80), y: px(120), w: px(1120), h: px(540),
        fontSize: pt(14), color: '374151', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(8), h: px(100), fill: '1890FF' },
        { type: 'line', x: px(80), y: px(100), w: px(1120), h: 0, stroke: 'E5E7EB', strokeWidth: 0.015 },
      ],
      slideNumber: { x: px(1200), y: px(680), color: '6B7280', fontSize: pt(12) },
    },
    summary: {
      background: { fill: '001529' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(64), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(20), color: 'E5E7EB', align: 'center',
      },
      decorations: [
        { type: 'rect', x: px(540), y: px(200), w: px(200), h: px(4), fill: '1890FF' },
        { type: 'line', x: px(80), y: px(620), w: px(1120), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'E5E7EB', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 20. CMB Transaction Banking — Brand red + finance blue
 * ================================================================ */

const CMB_TRANSACTION: PptMasterTemplate = {
  id: 'cmb_transaction',
  name: 'CMB Transaction Banking',
  nameZh: '招商银行交易银行风格',
  description: '品牌红封面/章节 + 浅色内容页，金融蓝点缀，适合交易银行产品介绍与分行培训',
  category: 'brand',
  colors: {
    primary: '#C8152D',
    secondary: '#2175D9',
    accent: '#8F0F1B',
    background: '#FFFFFF',
    text: '#1F1F1F',
    textLight: '#666666',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'C8152D' },
      titleArea: {
        x: 0, y: px(280), w: 13.333, h: px(70),
        fontSize: pt(54), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(400), w: 13.333, h: px(120),
        fontSize: pt(20), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'line', x: px(440), y: px(440), w: px(400), h: 0, stroke: 'E26A74', strokeWidth: 0.02 },
        { type: 'line', x: px(56), y: px(640), w: px(1168), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
    content: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(26), color: '1F1F1F', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(140), w: px(1136), h: px(500),
        fontSize: pt(16), color: '1F1F1F', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(48), fill: 'C8152D' },
        { type: 'line', x: px(72), y: px(100), w: px(1136), h: 0, stroke: 'E9E9E9', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1216), y: px(680), color: '666666', fontSize: pt(12) },
    },
    data: {
      background: { fill: 'FFFFFF' },
      titleArea: {
        x: px(72), y: px(30), w: px(1000), h: px(48),
        fontSize: pt(26), color: '1F1F1F', align: 'left', bold: true,
      },
      contentArea: {
        x: px(72), y: px(140), w: px(1136), h: px(520),
        fontSize: pt(14), color: '1F1F1F', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: 13.333, h: px(48), fill: 'C8152D' },
        { type: 'line', x: px(72), y: px(100), w: px(1136), h: 0, stroke: 'E9E9E9', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1216), y: px(680), color: '666666', fontSize: pt(12) },
    },
    summary: {
      background: { fill: 'C8152D' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(80),
        fontSize: pt(54), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: 0, y: px(400), w: 13.333, h: px(130),
        fontSize: pt(18), color: 'FFFFFF', align: 'center',
      },
      decorations: [
        { type: 'line', x: px(440), y: px(440), w: px(400), h: 0, stroke: 'E26A74', strokeWidth: 0.02 },
        { type: 'line', x: px(56), y: px(640), w: px(1168), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(680), color: 'FFFFFF', fontSize: pt(12) },
    },
  },
}

/* ================================================================
 * 21. Chongqing University — CQU blue + mountain-city layers
 * ================================================================ */

const CHONGQING_UNIVERSITY: PptMasterTemplate = {
  id: 'chongqing_university',
  name: 'Chongqing University',
  nameZh: '重庆大学风格',
  description: '重大蓝 + 山城层叠意象，学术端庄与现代简约融合，适合学术答辩与研究汇报',
  category: 'scenario',
  colors: {
    primary: '#006BB7',
    secondary: '#004A82',
    accent: '#D4A84B',
    background: '#FAFCFF',
    text: '#1A2E44',
    textLight: '#6B7B8C',
  },
  fonts: {
    heading: 'Microsoft YaHei',
    body: 'Microsoft YaHei',
  },
  masters: {
    title: {
      background: { fill: 'FAFCFF' },
      titleArea: {
        x: px(60), y: px(240), w: px(700), h: px(70),
        fontSize: pt(48), color: '1A2E44', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(340), w: px(700), h: px(140),
        fontSize: pt(18), color: '6B7B8C', align: 'left',
      },
      decorations: [
        { type: 'rect', x: px(60), y: px(200), w: px(180), h: px(4), fill: 'D4A84B' },
        { type: 'rect', x: 0, y: px(480), w: px(700), h: px(240), fill: '004A82' },
        { type: 'rect', x: px(700), y: px(520), w: px(580), h: px(200), fill: '006BB7', transparency: 50 },
        { type: 'rect', x: 0, y: px(460), w: px(300), h: px(20), fill: '3A9BD9' },
      ],
      slideNumber: { x: px(60), y: px(700), color: '6B7B8C', fontSize: pt(11) },
    },
    content: {
      background: { fill: 'FAFCFF' },
      titleArea: {
        x: px(60), y: px(20), w: px(1000), h: px(50),
        fontSize: pt(26), color: '1A2E44', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(550),
        fontSize: pt(16), color: '333D4A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(500), h: px(80), fill: '006BB7' },
        { type: 'rect', x: px(500), y: px(20), w: px(780), h: px(60), fill: '3A9BD9' },
        { type: 'rect', x: px(40), y: px(100), w: 0.06, h: px(560), fill: 'D4A84B' },
        { type: 'line', x: px(60), y: px(700), w: px(1160), h: 0, stroke: 'E3F2FD', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(700), color: '6B7B8C', fontSize: pt(11) },
    },
    data: {
      background: { fill: 'FAFCFF' },
      titleArea: {
        x: px(60), y: px(20), w: px(1000), h: px(50),
        fontSize: pt(26), color: '1A2E44', align: 'left', bold: true,
      },
      contentArea: {
        x: px(60), y: px(110), w: px(1160), h: px(560),
        fontSize: pt(14), color: '333D4A', align: 'left',
      },
      decorations: [
        { type: 'rect', x: 0, y: 0, w: px(500), h: px(80), fill: '006BB7' },
        { type: 'rect', x: px(500), y: px(20), w: px(780), h: px(60), fill: '3A9BD5' },
        { type: 'rect', x: px(40), y: px(100), w: 0.06, h: px(570), fill: 'D4A84B' },
        { type: 'line', x: px(60), y: px(700), w: px(1160), h: 0, stroke: 'E3F2FD', strokeWidth: 0.01 },
      ],
      slideNumber: { x: px(1220), y: px(700), color: '6B7B8C', fontSize: pt(11) },
    },
    summary: {
      background: { fill: '004A82' },
      titleArea: {
        x: 0, y: px(260), w: 13.333, h: px(70),
        fontSize: pt(48), color: 'FFFFFF', align: 'center', bold: true,
      },
      contentArea: {
        x: px(340), y: px(440), w: px(600), h: px(130),
        fontSize: pt(18), color: 'E3F2FD', align: 'center',
      },
      decorations: [
        { type: 'rect', x: px(540), y: px(200), w: px(200), h: px(4), fill: 'D4A84B' },
        { type: 'rect', x: px(340), y: px(440), w: px(600), h: px(130), fill: '000000', transparency: 75 },
        { type: 'rect', x: px(340), y: px(440), w: px(6), h: px(130), fill: 'D4A84B' },
        { type: 'line', x: px(60), y: px(650), w: px(1160), h: 0, stroke: 'FFFFFF', strokeWidth: 0.005 },
      ],
      slideNumber: { x: px(640), y: px(700), color: 'FFFFFF', fontSize: pt(11) },
    },
  },
}

/* ================================================================
 * Template registry & public API
 * ================================================================ */

const PPT_MASTER_TEMPLATES: PptMasterTemplate[] = [
  EXHIBIT,
  MCKINSEY,
  ACADEMIC_DEFENSE,
  TECH_BLUE,
  AI_OPS,
  ANTHROPIC,
  CHINA_TELECOM,
  GOOGLE_STYLE,
  GOVERNMENT_BLUE,
  GOVERNMENT_RED,
  MEDICAL_UNIVERSITY,
  PIXEL_RETRO,
  PSYCHOLOGY_ATTACHMENT,
  SMART_RED,
  POWERCHINA_STANDARD,
  POWERCHINA_MODERN,
  CATARC_BUSINESS,
  CATARC_STANDARD,
  CATARC_MODERN,
  CMB_TRANSACTION,
  CHONGQING_UNIVERSITY,
]

const templateMap = new Map<string, PptMasterTemplate>()
for (const t of PPT_MASTER_TEMPLATES) {
  templateMap.set(t.id, t)
}

/**
 * Get a ppt-master template by ID.
 * Returns undefined if not found.
 */
export function getPptMasterTemplate(id: string): PptMasterTemplate | undefined {
  return templateMap.get(id)
}

/**
 * List all available ppt-master templates (for frontend template picker).
 * Returns a lightweight summary without full master layout details.
 */
export function getPptMasterTemplates(): Array<{
  id: string
  name: string
  nameZh: string
  description: string
  category: string
  colors: PptMasterTemplateColors
  fonts: PptMasterTemplateFonts
}> {
  return PPT_MASTER_TEMPLATES.map(t => ({
    id: t.id,
    name: t.name,
    nameZh: t.nameZh,
    description: t.description,
    category: t.category,
    colors: t.colors,
    fonts: t.fonts,
  }))
}

/* ================================================================
 * pptxgenjs master definition builder
 * ================================================================ */

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Master names used by ppt-master templates (namespaced to avoid collision) */
export const PM_MASTER_TITLE = 'PM_TITLE'
export const PM_MASTER_CONTENT = 'PM_CONTENT'
export const PM_MASTER_DATA = 'PM_DATA'
export const PM_MASTER_SUMMARY = 'PM_MASTER_SUMMARY'

const masterNameMap: Record<string, string> = {
  title: PM_MASTER_TITLE,
  content: PM_MASTER_CONTENT,
  data: PM_MASTER_DATA,
  summary: PM_MASTER_SUMMARY,
}

/**
 * Select the ppt-master master name based on slide type.
 */
export function pptMasterNameForSlide(slideType: string): string {
  return masterNameMap[slideType] ?? PM_MASTER_CONTENT
}

/**
 * Build pptxgenjs slide master definitions from a PptMasterTemplate.
 * Calls pres.defineSlideMaster() for each of the four master types.
 *
 * @param pres     - pptxgenjs Presentation instance
 * @param template - PptMasterTemplate configuration
 * @param title    - Presentation title, used as footer brand text
 */
export function definePptMasterMasters(pres: any, template: PptMasterTemplate, title?: string): void {
  const headingFont = template.fonts.heading
  const bodyFont = template.fonts.body
  const footerColor = template.colors.textLight.replace('#', '')
  const brandText = title || 'AI-PPT Gen'

  for (const [masterType, masterLayout] of Object.entries(template.masters)) {
    const masterName = masterNameMap[masterType]
    if (!masterName) continue

    const objects: any[] = []

    // --- Decorations ---
    if (masterLayout.decorations) {
      for (const dec of masterLayout.decorations) {
        if (dec.type === 'rect') {
          const rectOpts: any = {
            x: dec.x,
            y: dec.y,
            w: dec.w,
            h: dec.h,
          }
          if (dec.h <= 0 && dec.w <= 0) continue // skip zero-size
          if (dec.fill) rectOpts.fill = { color: dec.fill }
          if (dec.transparency !== undefined && dec.fill) {
            rectOpts.fill = { color: dec.fill, transparency: dec.transparency }
          }
          objects.push({ rect: rectOpts })
        } else if (dec.type === 'line') {
          objects.push({
            line: {
              x: dec.x,
              y: dec.y,
              w: dec.w,
              h: dec.h,
              line: {
                color: dec.stroke || '000000',
                width: dec.strokeWidth || 0.01,
              },
            },
          })
        }
      }
    }

    // --- Title placeholder ---
    const ta = masterLayout.titleArea
    objects.push({
      placeholder: {
        options: {
          name: 'title',
          type: 'title',
          x: ta.x,
          y: ta.y,
          w: ta.w,
          h: ta.h,
          fontSize: ta.fontSize,
          color: ta.color,
          fontFace: headingFont,
          align: ta.align || 'left',
          bold: ta.bold ?? false,
        },
        text: '',
      },
    })

    // --- Body placeholder ---
    const ca = masterLayout.contentArea
    objects.push({
      placeholder: {
        options: {
          name: 'body',
          type: 'body',
          x: ca.x,
          y: ca.y,
          w: ca.w,
          h: ca.h,
          fontSize: ca.fontSize,
          color: ca.color,
          fontFace: bodyFont,
          align: ca.align || 'left',
        },
        text: '',
      },
    })

    // --- Footer elements (skip on title/cover master) ---
    if (masterType !== 'title') {
      // Thin separator line above footer area
      objects.push({
        line: {
          x: 0.5,
          y: 7.05,
          w: 12.33,
          h: 0,
          line: {
            color: footerColor,
            width: 0.5,
            dashType: 'dash',
          },
        },
      })

      // Left: brand / title text
      objects.push({
        text: {
          text: brandText,
          options: {
            x: 0.5,
            y: 7.15,
            w: 6,
            h: 0.3,
            fontSize: 8,
            color: footerColor,
            fontFace: bodyFont,
            align: 'left',
          },
        },
      })
    }

    // --- Build master definition ---
    const masterDef: any = {
      title: masterName,
      objects,
    }

    // Background
    if ('fill' in masterLayout.background) {
      masterDef.background = { color: masterLayout.background.fill }
    } else if ('gradient' in masterLayout.background) {
      // pptxgenjs gradient format
      const stops = masterLayout.background.gradient.stops
      masterDef.background = {
        fill: { type: 'gradient', stops: stops.map(s => ({ position: s.position * 100, color: s.color })) },
      }
    }

    // Slide number (built-in pptxgenjs property — only shown for non-title masters;
    // title/cover pages typically do not display page numbers)
    if (masterLayout.slideNumber && masterType !== 'title') {
      masterDef.slideNumber = {
        x: masterLayout.slideNumber.x,
        y: masterLayout.slideNumber.y,
        color: masterLayout.slideNumber.color,
        fontSize: masterLayout.slideNumber.fontSize,
        fontFace: bodyFont,
      }
    }

    pres.defineSlideMaster(masterDef)
  }
}

/* ================================================================
 * PptxColors bridge — derive PptxColors from a PptMasterTemplate
 * ================================================================ */

import type { PptxColors } from './export-utils.js'

/**
 * Build a PptxColors config from a ppt-master template.
 * Used to ensure layout renderers receive compatible color config.
 */
export function pptMasterToColors(template: PptMasterTemplate): PptxColors {
  const stripHash = (hex: string) => hex.replace('#', '')
  return {
    primary: stripHash(template.colors.primary),
    bg: stripHash(template.colors.background),
    text: stripHash(template.colors.text),
    accent: stripHash(template.colors.accent),
    headingFont: template.fonts.heading,
    bodyFont: template.fonts.body,
    chartColors: [
      stripHash(template.colors.primary),
      stripHash(template.colors.secondary),
      stripHash(template.colors.accent),
      stripHash(template.colors.textLight),
      stripHash(template.colors.text),
      stripHash(template.colors.primary),
    ],
  }
}

/* eslint-enable @typescript-eslint/no-explicit-any */
