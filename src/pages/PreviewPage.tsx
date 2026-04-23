import { useState, useEffect, useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { generateRevealHtml, downloadHtml } from '@/lib/html-generator'
import { recordPreference, loadTemplates, getDefaultTemplate, incrementTemplateUsage } from '@/lib/store'
import { getTemplateThemeConfig } from '@/lib/pptx-parser'
import { useProjectStore, selectSections as selectStoreSections } from '@/lib/project-store'
import { BUILTIN_THEMES } from '@/lib/theme'
import { EP_EXPORT } from '@/api/endpoints'
import type { Section } from '@/components/outline/types'
import type { PPTTemplate } from '@/lib/types'
import {
  ArrowLeft, Download, Maximize2, ChevronLeft, ChevronRight,
  Palette, Edit3, StickyNote, Check, X, FileText, Image,
  FileCode, Keyboard, Minimize2
} from 'lucide-react'

/* ---------- slide data ---------- */
interface PreviewSlide {
  id: string
  title: string
  content: string
  type: 'title' | 'content' | 'data' | 'summary'
  bg: string
  image?: { description: string; searchKeywords: string[]; position: 'left' | 'right' | 'background' | 'center' }
}

/** Fallback: ensure content/summary slides have an image field for preview rendering */
function ensurePreviewImage(slide: { type: string; title: string; image?: PreviewSlide['image'] }): PreviewSlide['image'] {
  if (slide.image) return slide.image
  if (slide.type === 'content' || slide.type === 'summary') {
    const titleWords = slide.title.replace(/[：:，,。.！!？?]/g, ' ').trim()
    return {
      description: slide.title,
      searchKeywords: [titleWords, 'business', 'professional'],
      position: 'right' as const,
    }
  }
  return undefined
}

/** Convert outline Section[] into flat PreviewSlide[] for the preview renderer */
function sectionsToSlides(sections: Section[]): PreviewSlide[] {
  return sections.flatMap(section =>
    section.slides.map(slide => {
      // Map extended slide types to the 4 preview-supported types
      const typeMap: Record<string, PreviewSlide['type']> = {
        title: 'title',
        content: 'content',
        data: 'data',
        summary: 'summary',
        transition: 'content',
        image: 'content',
      }
      const mappedType = typeMap[slide.type] || 'content'
      return {
        id: slide.id,
        title: slide.title,
        content: slide.points.join('\n'),
        type: mappedType,
        bg: '',
        image: ensurePreviewImage({ type: mappedType, title: slide.title, image: slide.image }),
      }
    })
  )
}

function getPicsumUrl(image: PreviewSlide['image'], width = 800, height = 450): string {
  if (!image) return ''
  const seed = image.searchKeywords?.[0] || image.description || 'default'
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/${width}/${height}`
}

const THEMES = BUILTIN_THEMES

function createPreviewSlides(): PreviewSlide[] {
  return [
    { id: '1', title: 'Q1 财务分析汇报', content: '财务部 · 2026年4月\n向公司管理层汇报', type: 'title', bg: '' },
    { id: '2', title: '目录', content: '01 业绩总览\n02 收入分析\n03 成本控制\n04 现金流状况\n05 下季度展望', type: 'content', bg: '' },
    { id: '3', title: '业绩总览', content: '营收总额：¥2.8亿（同比+15%）\n净利润：¥4,200万（同比+22%）\n毛利率：38.5%（提升2.3pp）\n回款率：92%（达标）', type: 'data', bg: '' },
    { id: '4', title: '收入结构分析', content: '产品收入占比 65%（↑3%）\n服务收入占比 25%（→）\n其他收入占比 10%（↓3%）\n新客户贡献率达 18%', type: 'data', bg: '' },
    { id: '5', title: '成本控制成效', content: '运营成本下降 8%\n人力成本占比优化至 42%\n采购成本通过集中采购降低 12%\n差旅费用同比减少 25%', type: 'content', bg: '' },
    { id: '6', title: '现金流状况', content: '经营现金流：¥5,600万（健康）\n投资现金流：-¥2,100万（研发投入）\n筹资现金流：-¥800万（偿还贷款）\n现金储备充足，流动比率 1.8', type: 'data', bg: '' },
    { id: '7', title: '风险与挑战', content: '原材料价格波动风险\n汇率波动影响海外业务\n应收账款周期略有延长\n竞争对手价格策略影响', type: 'content', bg: '' },
    { id: '8', title: 'Q2 展望与计划', content: '目标营收：¥3.2亿（+14%）\n重点推进产品线升级\n优化应收账款管理\n启动成本精益化项目', type: 'content', bg: '' },
    { id: '9', title: '核心要点总结', content: '✅ Q1 业绩超额完成，同比增长强劲\n✅ 成本控制成效显著\n✅ 现金流健康稳定\n⚠️ 需关注外部风险因素\n🎯 Q2 目标明确，信心充足', type: 'summary', bg: '' },
    { id: '10', title: '谢谢', content: '期待您的指导与建议\nQ&A', type: 'title', bg: '' },
  ]
}

/* ---------- Export format options ---------- */
const EXPORT_FORMATS = [
  { id: 'html', label: 'HTML (Reveal.js)', desc: '可在浏览器中直接播放的交互式幻灯片', icon: FileCode, ext: '.html', available: true },
  { id: 'pptx', label: 'PowerPoint', desc: '导出 .pptx 文件，可在 Office 中继续编辑', icon: FileText, ext: '.pptx', available: true },
  { id: 'pdf', label: 'PDF 文档', desc: '适合打印和分发的静态文档（即将支持）', icon: FileText, ext: '.pdf', available: false },
  { id: 'image', label: '图片集', desc: '导出为 PNG 图片（即将支持）', icon: Image, ext: '.zip', available: false },
]

/* ========== EXPORT DIALOG ========== */
function ExportDialog({
  open, onClose, slides, theme, sections, projectTemplateId,
}: {
  open: boolean
  onClose: () => void
  slides: PreviewSlide[]
  theme: typeof THEMES[number]
  sections: Section[]
  /** templateId persisted in the project store, takes priority over default */
  projectTemplateId?: string
}) {
  const { toast } = useToast()
  const [selectedFormat, setSelectedFormat] = useState('html')
  const [isExporting, setIsExporting] = useState(false)
  const [useTemplate, setUseTemplate] = useState(false)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
  const [templates, setTemplates] = useState<PPTTemplate[]>([])

  useEffect(() => {
    if (open) {
      const tpls = loadTemplates()
      setTemplates(tpls)
      // Priority: project templateId > default template
      const projectTid = projectTemplateId
      if (projectTid) {
        setSelectedTemplateId(projectTid)
        setUseTemplate(true)
      } else {
        const defaultTpl = getDefaultTemplate()
        if (defaultTpl) {
          setSelectedTemplateId(defaultTpl.id)
          setUseTemplate(true)
        }
      }
    }
  }, [open, projectTemplateId])

  if (!open) return null

  /** Build theme config from template or current theme */
  const buildThemeConfig = () => {
    if (useTemplate && selectedTemplateId) {
      const tpl = templates.find(t => t.id === selectedTemplateId)
      if (tpl) {
        const tplTheme = getTemplateThemeConfig(tpl.analysis)
        incrementTemplateUsage(tpl.id)
        return {
          id: tpl.id,
          name: tpl.name,
          primary: tplTheme.primary,
          bg: tplTheme.bg,
          text: tplTheme.text,
          fontHeading: tplTheme.fontHeading,
          fontBody: tplTheme.fontBody,
          accent: tplTheme.accent,
        }
      }
    }
    return { id: theme.id, name: theme.name, primary: theme.primary, bg: theme.bg, text: theme.text }
  }

  /** Download a binary blob as file */
  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    setTimeout(() => {
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }, 100)
  }

  /** Export via server (binary stream) */
  const exportViaServer = async (format: 'pptx' | 'html') => {
    const themeConfig = buildThemeConfig()
    const title = slides[0]?.title || 'presentation'

    // Get template analysis data when a template is selected
    let templateAnalysis = undefined
    if (useTemplate && selectedTemplateId) {
      const tpl = templates.find(t => t.id === selectedTemplateId)
      if (tpl) {
        templateAnalysis = tpl.analysis
      }
    }

    const body = {
      format,
      sections,
      theme: themeConfig,
      title,
      templateId: useTemplate ? selectedTemplateId : undefined,
      templateAnalysis,
    }

    const res = await fetch(EP_EXPORT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(errText || `Server returned ${res.status}`)
    }

    const blob = await res.blob()
    const disposition = res.headers.get('Content-Disposition') || ''
    const match = disposition.match(/filename="?([^"]+)"?/)
    const filename = match ? decodeURIComponent(match[1]) : `${title}.${format}`
    downloadBlob(blob, filename)
  }

  const handleExport = async () => {
    setIsExporting(true)

    try {
      if (selectedFormat === 'html') {
        // Client-side HTML generation (fast, no server needed)
        const themeConfig = buildThemeConfig()
        const html = generateRevealHtml(
          slides.map(s => ({ title: s.title, content: s.content, type: s.type, image: s.image })),
          themeConfig,
          slides[0]?.title
        )
        const filename = `${slides[0]?.title || 'presentation'}.html`
        downloadHtml(html, filename)
        recordPreference('export-format', 'HTML', 'general')
        onClose()
        toast({
          type: 'success',
          title: '导出成功',
          description: useTemplate && selectedTemplateId
            ? `已按「${templates.find(t => t.id === selectedTemplateId)?.name}」模板风格生成`
            : `已生成 Reveal.js HTML（${slides.length} 页）`,
        })
      } else if (selectedFormat === 'pptx') {
        // Server-side PPTX generation
        await exportViaServer('pptx')
        recordPreference('export-format', 'PPTX', 'general')
        onClose()
        toast({
          type: 'success',
          title: '导出成功',
          description: `已生成 PowerPoint 文件（${slides.length} 页）`,
        })
      } else {
        // Unsupported format
        onClose()
        const format = EXPORT_FORMATS.find(f => f.id === selectedFormat)
        toast({
          type: 'info',
          title: `${format?.label} 格式即将支持`,
          description: '当前仅支持 HTML 和 PPTX 格式导出，其他格式将在后续版本中提供',
        })
      }
    } catch {
      toast({ type: 'error', title: '导出失败', description: '生成文件时出错，请稍后再试' })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-xl max-w-lg w-full mx-4 animate-scale-in">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-6 pb-4">
          <div>
            <h3 className="text-subheading text-foreground">导出演示文稿</h3>
            <p className="text-caption text-muted-foreground mt-0.5">{slides.length} 页 · 主题：{theme.name}</p>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Format options */}
        <div className="px-6 pb-4 space-y-2">
          {EXPORT_FORMATS.map((format) => {
            const Icon = format.icon
            return (
              <button
                key={format.id}
                onClick={() => setSelectedFormat(format.id)}
                className={cn(
                  "w-full flex items-center gap-4 p-4 rounded-xl border text-left transition-all duration-200 cursor-pointer",
                  selectedFormat === format.id
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-muted-foreground/30"
                )}
              >
                <div className={cn(
                  "w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors",
                  selectedFormat === format.id ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"
                )}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn(
                    "text-sm font-medium",
                    selectedFormat === format.id ? "text-primary" : "text-foreground"
                  )}>{format.label}</p>
                  <p className="text-micro text-muted-foreground">{format.desc}</p>
                </div>
                <div className={cn(
                  "w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all",
                  selectedFormat === format.id ? "border-primary bg-primary" : "border-border"
                )}>
                  {selectedFormat === format.id && <Check className="w-3 h-3 text-primary-foreground" />}
                </div>
              </button>
            )
          })}
        </div>

        {/* Template style selector (only for HTML format) */}
        {(selectedFormat === 'html' || selectedFormat === 'pptx') && templates.length > 0 && (
          <div className="px-6 pb-4">
            <div className="rounded-xl border border-border p-4 space-y-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <button
                  onClick={() => setUseTemplate(!useTemplate)}
                  className={cn(
                    "w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer",
                    useTemplate ? "border-primary bg-primary" : "border-border hover:border-muted-foreground/50"
                  )}
                >
                  {useTemplate && <Check className="w-3 h-3 text-primary-foreground" />}
                </button>
                <span className="text-sm font-medium text-foreground">使用公司模板风格</span>
                <span className="text-micro text-muted-foreground ml-auto">{templates.length} 个可用</span>
              </label>
              {useTemplate && (
                <div className="space-y-1.5 pl-7">
                  {templates.map((tpl) => {
                    const pc = tpl.analysis.colors.find(c => c.usage === 'primary')?.hex || '#4472C4'
                    const ac = tpl.analysis.colors.filter(c => c.usage === 'accent').map(c => c.hex).slice(0, 3)
                    return (
                      <button
                        key={tpl.id}
                        onClick={() => setSelectedTemplateId(tpl.id)}
                        className={cn(
                          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all cursor-pointer",
                          selectedTemplateId === tpl.id
                            ? "bg-primary/10 border border-primary/30"
                            : "hover:bg-secondary border border-transparent"
                        )}
                      >
                        <div className="flex gap-1 shrink-0">
                          <div className="w-4 h-4 rounded border border-black/10" style={{ backgroundColor: pc }} />
                          {ac.map((c, i) => (
                            <div key={i} className="w-4 h-4 rounded border border-black/10" style={{ backgroundColor: c }} />
                          ))}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-caption font-medium text-foreground truncate">{tpl.name}</p>
                          {tpl.company && <p className="text-micro text-muted-foreground truncate">{tpl.company}</p>}
                        </div>
                        {tpl.isDefault && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium shrink-0">默认</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            取消
          </Button>
          <Button
            variant="premium"
            className="flex-1 gap-2"
            onClick={handleExport}
            disabled={isExporting}
          >
            {isExporting ? (
              <>
                <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                导出中...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                导出 {EXPORT_FORMATS.find(f => f.id === selectedFormat)?.ext}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ========== KEYBOARD SHORTCUTS OVERLAY ========== */
function KeyboardShortcuts({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  const shortcuts = [
    { keys: ['←'], desc: '上一页' },
    { keys: ['→'], desc: '下一页' },
    { keys: ['Home'], desc: '第一页' },
    { keys: ['End'], desc: '最后一页' },
    { keys: ['F'], desc: '全屏 / 退出全屏' },
    { keys: ['T'], desc: '切换主题面板' },
    { keys: ['N'], desc: '切换备注面板' },
    { keys: ['E'], desc: '切换编辑模式' },
    { keys: ['Esc'], desc: '退出全屏' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-xl max-w-sm w-full mx-4 animate-scale-in p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Keyboard className="w-5 h-5 text-primary" />
            <h3 className="text-subheading text-foreground">键盘快捷键</h3>
          </div>
          <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-2.5">
          {shortcuts.map((s, i) => (
            <div key={i} className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{s.desc}</span>
              <div className="flex items-center gap-1">
                {s.keys.map((key) => (
                  <kbd key={key} className="px-2 py-1 rounded-md border border-border bg-secondary text-foreground text-xs font-mono min-w-[28px] text-center">
                    {key}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ========== MAIN COMPONENT ========== */
export function PreviewPage() {
  const navigate = useNavigate()
  const { toast } = useToast()

  /* ---- Zustand store (targeted selectors) ---- */
  const storeProject = useProjectStore(s => s.project)
  const storeSections = useProjectStore(selectStoreSections)

  // Build slides reactively from store sections; fallback to mock if store is empty
  const slides = useMemo<PreviewSlide[]>(() => {
    if (storeSections.length > 0) {
      return sectionsToSlides(storeSections)
    }
    return createPreviewSlides()
  }, [storeSections])
  const [currentSlide, setCurrentSlide] = useState(0)

  // Clamp currentSlide when slides array shrinks (e.g. sections edited in another page)
  useEffect(() => {
    setCurrentSlide(i => Math.min(i, Math.max(0, slides.length - 1)))
  }, [slides.length])
  const [selectedTheme, setSelectedTheme] = useState(() => {
    // Match store theme if available
    if (storeProject?.theme) {
      const match = THEMES.find(t => t.id === storeProject.theme.id)
      if (match) return match
    }
    return THEMES[0]
  })

  // Compute effective theme: merge template theme colors when a project template is set
  const projectTemplateId = storeProject?.templateId || storeProject?.summaryData?.templateId
  const effectiveTheme = useMemo(() => {
    if (projectTemplateId) {
      const tpls = loadTemplates()
      const tpl = tpls.find(t => t.id === projectTemplateId)
      if (tpl) {
        const tplTheme = getTemplateThemeConfig(tpl.analysis)
        return {
          ...selectedTheme,
          primary: tplTheme.primary,
          bg: tplTheme.bg,
          text: tplTheme.text,
          fontHeading: tplTheme.fontHeading,
          fontBody: tplTheme.fontBody,
        }
      }
    }
    return selectedTheme
  }, [projectTemplateId, selectedTheme])

  const [showThemePanel, setShowThemePanel] = useState(false)
  const [showNotesPanel, setShowNotesPanel] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showExportDialog, setShowExportDialog] = useState(false)
  const [showShortcuts, setShowShortcuts] = useState(false)

  const slide = slides[currentSlide]

  const prev = useCallback(() => setCurrentSlide(i => Math.max(0, i - 1)), [])
  const next = useCallback(() => setCurrentSlide(i => Math.min(slides.length - 1, i + 1)), [slides.length])

  // Global keyboard handling
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't handle if dialog is open
      if (showExportDialog || showShortcuts) return
      // Don't handle if in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      switch (e.key) {
        case 'ArrowLeft':
          setCurrentSlide(i => Math.max(0, i - 1))
          break
        case 'ArrowRight':
          setCurrentSlide(i => Math.min(slides.length - 1, i + 1))
          break
        case 'Home':
          setCurrentSlide(0)
          break
        case 'End':
          setCurrentSlide(slides.length - 1)
          break
        case 'f':
        case 'F':
          setIsFullscreen(v => !v)
          break
        case 't':
        case 'T':
          if (!isFullscreen) setShowThemePanel(v => !v)
          break
        case 'n':
        case 'N':
          if (!isFullscreen) setShowNotesPanel(v => !v)
          break
        case 'e':
        case 'E':
          setIsEditing(v => !v)
          break
        case 'Escape':
          if (isFullscreen) setIsFullscreen(false)
          break
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [slides.length, isFullscreen, showExportDialog, showShortcuts])

  // Toast on theme change
  const setTheme = useProjectStore(s => s.setTheme)
  const handleThemeChange = (theme: typeof THEMES[number]) => {
    setSelectedTheme(theme)
    // Sync to global store
    setTheme({ id: theme.id, name: theme.name, primary: theme.primary, bg: theme.bg, text: theme.text })
    toast({ type: 'info', title: `主题已切换为「${theme.name}」` })
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Navbar />

      {/* Sub-header */}
      {!isFullscreen && (
        <div className="pt-16 border-b border-border shrink-0">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 text-muted-foreground hover:text-foreground">
                <ArrowLeft className="w-4 h-4" />
                返回大纲
              </Button>
              <div className="w-px h-5 bg-border" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">PPT 预览</h2>
                <p className="text-micro text-muted-foreground">第 {currentSlide + 1} / {slides.length} 页</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setShowThemePanel(v => !v)} className={cn("gap-1.5", showThemePanel && "bg-accent")}>
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">主题</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setShowNotesPanel(v => !v)} className={cn("gap-1.5", showNotesPanel && "bg-accent")}>
                <StickyNote className="w-4 h-4" />
                <span className="hidden sm:inline">备注</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsEditing(v => !v)} className={cn("gap-1.5", isEditing && "bg-accent")}>
                <Edit3 className="w-4 h-4" />
                <span className="hidden sm:inline">编辑</span>
              </Button>
              <div className="w-px h-5 bg-border mx-1" />
              <Button variant="ghost" size="sm" onClick={() => setShowShortcuts(true)} className="gap-1.5" title="快捷键">
                <Keyboard className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setIsFullscreen(true)} className="gap-1.5">
                <Maximize2 className="w-4 h-4" />
                <span className="hidden sm:inline">全屏</span>
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowExportDialog(true)} className="gap-1.5">
                <Download className="w-4 h-4" />
                导出
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        {/* Slide thumbnails */}
        {!isFullscreen && (
          <aside className="w-48 border-r border-border overflow-y-auto p-3 space-y-2 shrink-0 hidden md:block">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => setCurrentSlide(i)}
                className={cn(
                  "w-full aspect-[16/10] rounded-lg border-2 overflow-hidden cursor-pointer transition-all duration-200 p-2 flex flex-col items-center justify-center text-center",
                  i === currentSlide
                    ? "border-primary shadow-glow-primary"
                    : "border-border hover:border-muted-foreground/30"
                )}
                style={{ backgroundColor: effectiveTheme.bg }}
              >
                <p className="text-micro font-medium truncate w-full" style={{ color: effectiveTheme.text, fontSize: '8px' }}>
                  {s.title}
                </p>
                <p className="text-micro mt-0.5 truncate w-full" style={{ color: effectiveTheme.text, fontSize: '6px', opacity: 0.6 }}>
                  {i + 1}
                </p>
              </button>
            ))}
          </aside>
        )}

        {/* Main slide preview */}
        <main className="flex-1 flex flex-col items-center justify-center p-6 relative">
          {/* Slide */}
          <div
            className={cn(
              "w-full max-w-4xl aspect-[16/10] rounded-xl shadow-2xl overflow-hidden relative transition-all duration-500",
              isFullscreen && "max-w-none rounded-none h-full"
            )}
            style={{
              backgroundColor: effectiveTheme.bg,
              ...(slide.image?.position === 'background' ? {
                backgroundImage: `linear-gradient(${effectiveTheme.bg}CC, ${effectiveTheme.bg}CC), url(${getPicsumUrl(slide.image, 1280, 720)})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              } : {})
            }}
          >
            {/* Top accent bar */}
            <div className="absolute top-0 left-0 right-0 h-1" style={{ background: `linear-gradient(90deg, ${effectiveTheme.primary}, ${effectiveTheme.primary}88)` }} />

            {/* Decorative side element */}
            <div className="absolute left-0 top-1 bottom-0 w-1 opacity-20" style={{ backgroundColor: effectiveTheme.primary }} />

            {/* Slide number badge */}
            <div className="absolute top-4 right-5 px-2 py-0.5 rounded text-xs font-mono" style={{ color: effectiveTheme.text, opacity: 0.25 }}>
              {String(currentSlide + 1).padStart(2, '0')}
            </div>

            {/* Content area */}
            <div className="absolute inset-0 flex flex-col p-10 pl-14">
              {slide.type === 'title' ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <h1 className="text-4xl font-bold mb-5 tracking-tight" style={{ color: effectiveTheme.text }}>
                    {slide.title}
                  </h1>
                  <div className="w-16 h-0.5 rounded-full mb-5" style={{ backgroundColor: effectiveTheme.primary }} />
                  <p className="text-lg whitespace-pre-line leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.6 }}>
                    {slide.content}
                  </p>
                </div>
              ) : slide.type === 'summary' ? (
                <div className="flex-1 flex flex-col">
                  <h2 className="text-2xl font-bold mb-2 tracking-tight" style={{ color: effectiveTheme.text }}>
                    {slide.title}
                  </h2>
                  <div className="w-10 h-0.5 rounded-full mb-6" style={{ backgroundColor: effectiveTheme.primary }} />
                  <div className="flex-1 flex items-center gap-6">
                    {slide.image && slide.image.position !== 'background' && slide.image.position !== 'center' ? (
                      <>
                        {slide.image.position === 'left' && (
                          <div className="flex-shrink-0 w-[45%]">
                            <img
                              src={getPicsumUrl(slide.image)}
                              alt={slide.image.description}
                              className="w-full rounded-lg object-cover"
                              style={{ aspectRatio: '16/10' }}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          </div>
                        )}
                        <div className="space-y-3 w-full max-w-2xl">
                          {slide.content.split('\n').map((line, i) => (
                            <div key={i} className="flex items-start gap-3 px-4 py-2.5 rounded-lg" style={{ backgroundColor: `${effectiveTheme.primary}10` }}>
                              <p className="text-base leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>
                                {line}
                              </p>
                            </div>
                          ))}
                        </div>
                        {(slide.image.position === 'right' || !slide.image.position) && (
                          <div className="flex-shrink-0 w-[45%]">
                            <img
                              src={getPicsumUrl(slide.image)}
                              alt={slide.image.description}
                              className="w-full rounded-lg object-cover"
                              style={{ aspectRatio: '16/10' }}
                              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                            />
                          </div>
                        )}
                      </>
                    ) : slide.image && slide.image.position === 'center' ? (
                      <div className="flex-1 flex flex-col items-center">
                        <div className="space-y-3 w-full max-w-2xl mb-4">
                          {slide.content.split('\n').map((line, i) => (
                            <div key={i} className="flex items-start gap-3 px-4 py-2.5 rounded-lg" style={{ backgroundColor: `${effectiveTheme.primary}10` }}>
                              <p className="text-base leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>
                                {line}
                              </p>
                            </div>
                          ))}
                        </div>
                        <div className="flex-1 flex items-center justify-center">
                          <img
                            src={getPicsumUrl(slide.image, 600, 340)}
                            alt={slide.image.description}
                            className="max-w-[60%] rounded-lg object-cover"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3 w-full max-w-2xl">
                        {slide.content.split('\n').map((line, i) => (
                          <div key={i} className="flex items-start gap-3 px-4 py-2.5 rounded-lg" style={{ backgroundColor: `${effectiveTheme.primary}10` }}>
                            <p className="text-base leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>
                              {line}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex-1 flex flex-col">
                  <h2 className="text-2xl font-bold mb-2 tracking-tight" style={{ color: effectiveTheme.text }}>
                    {slide.title}
                  </h2>
                  <div className="w-10 h-0.5 rounded-full mb-6" style={{ backgroundColor: effectiveTheme.primary }} />

                  <div className="flex-1 flex items-center">
                    {slide.type === 'data' ? (
                      <div className="grid grid-cols-2 gap-4 w-full">
                        {slide.content.split('\n').map((line, i) => {
                          const parts = line.split('：')
                          return (
                            <div key={i} className="px-5 py-4 rounded-xl" style={{ backgroundColor: `${effectiveTheme.primary}08`, border: `1px solid ${effectiveTheme.primary}15` }}>
                              {parts.length > 1 ? (
                                <>
                                  <p className="text-xs font-medium mb-1.5 uppercase tracking-wider" style={{ color: effectiveTheme.primary, opacity: 0.8 }}>
                                    {parts[0]}
                                  </p>
                                  <p className="text-base font-semibold" style={{ color: effectiveTheme.text }}>
                                    {parts.slice(1).join('：')}
                                  </p>
                                </>
                              ) : (
                                <p className="text-base" style={{ color: effectiveTheme.text, opacity: 0.9 }}>{line}</p>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    ) : (
                      <>
                        {slide.image && slide.image.position !== 'background' && slide.image.position !== 'center' ? (
                          <div className="flex-1 flex items-center gap-6">
                            {slide.image.position === 'left' && (
                              <div className="flex-shrink-0 w-[45%]">
                                <img
                                  src={getPicsumUrl(slide.image)}
                                  alt={slide.image.description}
                                  className="w-full rounded-lg object-cover"
                                  style={{ aspectRatio: '16/10' }}
                                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                                />
                              </div>
                            )}
                            <div className="flex-1 space-y-3">
                              {slide.content.split('\n').map((line, i) => (
                                <div key={i} className="flex items-start gap-3">
                                  <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: effectiveTheme.primary }} />
                                  <p className="text-base leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>
                                    {line}
                                  </p>
                                </div>
                              ))}
                            </div>
                            {(slide.image.position === 'right' || !slide.image.position) && (
                              <div className="flex-shrink-0 w-[45%]">
                                <img
                                  src={getPicsumUrl(slide.image)}
                                  alt={slide.image.description}
                                  className="w-full rounded-lg object-cover"
                                  style={{ aspectRatio: '16/10' }}
                                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                                />
                              </div>
                            )}
                          </div>
                        ) : slide.image && slide.image.position === 'center' ? (
                          <div className="flex-1 flex flex-col">
                            <div className="space-y-2 mb-4">
                              {slide.content.split('\n').map((line, i) => (
                                <div key={i} className="flex items-start gap-3">
                                  <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: effectiveTheme.primary }} />
                                  <p className="text-sm leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>{line}</p>
                                </div>
                              ))}
                            </div>
                            <div className="flex-1 flex items-center justify-center">
                              <img
                                src={getPicsumUrl(slide.image, 600, 340)}
                                alt={slide.image.description}
                                className="max-w-[60%] rounded-lg object-cover"
                                onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3 w-full">
                            {slide.content.split('\n').map((line, i) => (
                              <div key={i} className="flex items-start gap-3">
                                <div className="w-2 h-2 rounded-full mt-2 shrink-0" style={{ backgroundColor: effectiveTheme.primary }} />
                                <p className="text-base leading-relaxed" style={{ color: effectiveTheme.text, opacity: 0.9 }}>
                                  {line}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer bar */}
            <div className="absolute bottom-0 left-0 right-0 h-8 flex items-center justify-between px-6" style={{ backgroundColor: `${effectiveTheme.primary}08` }}>
              <p className="text-xs font-medium" style={{ color: effectiveTheme.text, opacity: 0.3 }}>AI-PPT Gen</p>
              <p className="text-xs" style={{ color: effectiveTheme.text, opacity: 0.3 }}>{currentSlide + 1} / {slides.length}</p>
            </div>

            {/* Editing overlay */}
            {isEditing && (
              <div className="absolute inset-0 border-2 border-dashed border-primary/50 rounded-xl flex items-start justify-end p-3">
                <span className="text-micro bg-primary text-primary-foreground px-2 py-1 rounded">编辑模式</span>
              </div>
            )}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-4 mt-6">
            <Button variant="outline" size="icon" onClick={prev} disabled={currentSlide === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="flex gap-1" role="tablist" aria-label="幻灯片导航">
              {slides.map((_, i) => (
                <button
                  key={i}
                  role="tab"
                  aria-selected={i === currentSlide}
                  aria-label={`第 ${i + 1} 页幻灯片`}
                  onClick={() => setCurrentSlide(i)}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all duration-200 cursor-pointer",
                    i === currentSlide
                      ? "w-6 bg-primary"
                      : "bg-muted-foreground/30 hover:bg-muted-foreground/50"
                  )}
                />
              ))}
            </div>
            <Button variant="outline" size="icon" onClick={next} disabled={currentSlide === slides.length - 1}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Fullscreen controls */}
          {isFullscreen && (
            <div className="absolute top-4 right-4 flex items-center gap-2">
              <button
                onClick={() => setIsFullscreen(false)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card/80 text-card-foreground text-caption border border-border hover:bg-card transition-all cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5" />
                退出全屏
                <kbd className="text-[10px] text-muted-foreground ml-1">ESC</kbd>
              </button>
            </div>
          )}
        </main>

        {/* Theme panel */}
        {showThemePanel && !isFullscreen && (
          <aside className="w-64 border-l border-border p-5 overflow-y-auto shrink-0 animate-fade-in">
            <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-4">主题切换</h3>
            <div className="space-y-3">
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => handleThemeChange(theme)}
                  className={cn(
                    "w-full flex items-center gap-3 p-3 rounded-xl border transition-all duration-200 cursor-pointer",
                    selectedTheme.id === theme.id
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-muted-foreground/30"
                  )}
                >
                  <div
                    className="w-10 h-7 rounded-md border border-border/50 overflow-hidden flex items-center justify-center"
                    style={{ backgroundColor: theme.bg }}
                  >
                    <div className="w-4 h-0.5 rounded-full" style={{ backgroundColor: theme.primary }} />
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-medium text-foreground">{theme.name}</p>
                  </div>
                  {selectedTheme.id === theme.id && (
                    <Check className="w-4 h-4 text-primary ml-auto" />
                  )}
                </button>
              ))}
            </div>

            {/* Keyboard hint */}
            <div className="mt-6 p-3 rounded-lg bg-secondary/50">
              <p className="text-micro text-muted-foreground">
                按 <kbd className="px-1 py-0.5 rounded bg-card border border-border text-[10px] font-mono">T</kbd> 切换主题面板
              </p>
            </div>
          </aside>
        )}

        {/* Notes panel */}
        {showNotesPanel && !isFullscreen && (
          <aside className="w-72 border-l border-border p-5 overflow-y-auto shrink-0 animate-fade-in">
            <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-4">演讲者备注</h3>
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-sm font-medium text-foreground mb-1">{slide.title}</p>
                <p className="text-caption text-muted-foreground">
                  {currentSlide === 0 ? '简短自我介绍，30秒内进入正题。' :
                   currentSlide === 1 ? '快速过一遍目录，让听众有预期。' :
                   currentSlide === slides.length - 1 ? '准备几个可能的提问并预设答案。' :
                   '保持节奏，每页不超过60秒。关注听众反应。'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm font-medium text-primary mb-1">💡 演讲提示</p>
                <p className="text-caption text-muted-foreground">
                  {slide.type === 'data' ? '用手势引导听众关注关键数据点，先说结论再解释原因。' :
                   slide.type === 'title' ? '保持眼神接触，声音洪亮有力。' :
                   '每个要点之间稍作停顿，让听众消化信息。'}
                </p>
              </div>

              {/* Keyboard hint */}
              <div className="p-3 rounded-lg bg-secondary/50">
                <p className="text-micro text-muted-foreground">
                  按 <kbd className="px-1 py-0.5 rounded bg-card border border-border text-[10px] font-mono">N</kbd> 切换备注面板
                </p>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Export Dialog */}
      <ExportDialog
        open={showExportDialog}
        onClose={() => setShowExportDialog(false)}
        slides={slides}
        theme={selectedTheme}
        sections={storeSections}
        projectTemplateId={storeProject?.templateId || storeProject?.summaryData?.templateId}
      />

      {/* Keyboard Shortcuts */}
      <KeyboardShortcuts
        open={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  )
}
