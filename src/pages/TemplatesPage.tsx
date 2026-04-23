import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { cn } from '@/lib/utils'
import {
  loadTemplates, saveTemplate, deleteTemplate,
  setDefaultTemplate, clearDefaultTemplate,
} from '@/lib/store'
import { parsePPTXTemplate, validatePPTXFile, type ParseProgress } from '@/lib/pptx-parser'
import type { PPTTemplate, PPTTemplateAnalysis } from '@/lib/types'
import {
  ArrowLeft, Upload, FileText, X, Check, Trash2,
  Star, StarOff, Palette, Type, Layout, Layers,
  Plus, Search, Edit3,
  ChevronRight, Sparkles, CheckCircle2,
  AlertCircle
} from 'lucide-react'

/* ========== HELPER ========== */
function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024).toFixed(1)} KB`
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/* ========== UPLOAD ZONE ========== */
function UploadZone({
  onFileSelected,
  isAnalyzing,
}: {
  onFileSelected: (file: File) => void
  isAnalyzing: boolean
}) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFileSelected(file)
  }, [onFileSelected])

  const handleSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) onFileSelected(file)
    e.target.value = ''
  }, [onFileSelected])

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      onClick={() => !isAnalyzing && inputRef.current?.click()}
      className={cn(
        "relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300",
        isAnalyzing
          ? "border-primary/40 bg-primary/5 cursor-wait"
          : isDragging
            ? "border-primary bg-primary/5 scale-[1.01] cursor-copy"
            : "border-border hover:border-muted-foreground/30 cursor-pointer"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".pptx"
        onChange={handleSelect}
        className="hidden"
        disabled={isAnalyzing}
      />
      <div className="flex flex-col items-center gap-3">
        <div className={cn(
          "w-14 h-14 rounded-2xl flex items-center justify-center transition-all",
          isAnalyzing
            ? "bg-primary/20 animate-pulse"
            : isDragging
              ? "bg-primary/20"
              : "bg-secondary"
        )}>
          <Upload className={cn("w-6 h-6 transition-colors", isDragging || isAnalyzing ? "text-primary" : "text-muted-foreground")} />
        </div>
        <div>
          <p className="text-sm font-medium text-foreground mb-1">
            {isAnalyzing ? '正在解析模板...' : '拖拽 PPT 模板到此处，或点击选择'}
          </p>
          <p className="text-caption text-muted-foreground">
            支持 .pptx 格式（最大 100MB）
          </p>
        </div>
      </div>
    </div>
  )
}

/* ========== ANALYSIS PROGRESS ========== */
function AnalysisProgress({ progress }: { progress: ParseProgress }) {
  const phases = [
    { key: 'reading', label: '读取文件', icon: FileText },
    { key: 'theme', label: '解析主题', icon: Palette },
    { key: 'layouts', label: '分析版式', icon: Layout },
    { key: 'slides', label: '统计幻灯片', icon: Layers },
    { key: 'done', label: '完成', icon: CheckCircle2 },
  ]

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center animate-pulse">
          <Sparkles className="w-4 h-4 text-primary-foreground" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">{progress.message}</p>
          <div className="w-full h-1.5 rounded-full bg-secondary mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-primary transition-all duration-500 ease-out"
              style={{ width: `${progress.progress}%` }}
            />
          </div>
        </div>
        <span className="text-caption font-mono text-primary">{progress.progress}%</span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {phases.map((phase) => {
          const phaseIdx = phases.findIndex(p => p.key === phase.key)
          const currentIdx = phases.findIndex(p => p.key === progress.phase)
          const done = phaseIdx < currentIdx
          const active = phaseIdx === currentIdx
          const Icon = phase.icon
          return (
            <div key={phase.key} className={cn(
              "flex flex-col items-center gap-1 py-2 rounded-lg transition-all text-center",
              done && "opacity-60",
              active && "bg-primary/10",
              !done && !active && "opacity-30"
            )}>
              <div className={cn(
                "w-6 h-6 rounded-md flex items-center justify-center",
                done ? "bg-primary/20 text-primary" : active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
              )}>
                {done ? <Check className="w-3 h-3" /> : <Icon className="w-3 h-3" />}
              </div>
              <span className="text-[10px] text-muted-foreground">{phase.label}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ========== ANALYSIS RESULT / SAVE FORM ========== */
function AnalysisResult({
  analysis,
  fileName,
  fileSize,
  onSave,
  onCancel,
}: {
  analysis: PPTTemplateAnalysis
  fileName: string
  fileSize: number
  onSave: (data: { name: string; description: string; company: string; tags: string[] }) => void
  onCancel: () => void
}) {
  const [name, setName] = useState(fileName.replace(/\.pptx?$/i, ''))
  const [description, setDescription] = useState('')
  const [company, setCompany] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [tags, setTags] = useState<string[]>([])

  const addTag = () => {
    const t = tagInput.trim()
    if (t && !tags.includes(t)) {
      setTags([...tags, t])
      setTagInput('')
    }
  }

  const primaryColor = analysis.colors.find(c => c.usage === 'primary')
  const bgColor = analysis.colors.find(c => c.usage === 'background')

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Success banner */}
      <div className="flex items-center gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
        <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center shrink-0">
          <Check className="w-5 h-5 text-primary-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">模板解析成功</p>
          <p className="text-caption text-muted-foreground truncate">{fileName} · {formatFileSize(fileSize)} · {analysis.slideCount} 页幻灯片</p>
        </div>
      </div>

      {/* Style Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Color Palette */}
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" />
            配色方案
            <span className="text-micro text-muted-foreground font-normal ml-auto">{analysis.themeName}</span>
          </h3>

          {/* Large color preview */}
          <div className="flex gap-2">
            {analysis.colors.filter(c => c.usage === 'primary' || c.usage === 'accent').slice(0, 6).map((color, i) => (
              <div key={i} className="flex-1 flex flex-col items-center gap-1.5">
                <div
                  className="w-full aspect-square rounded-xl border border-border shadow-sm transition-transform hover:scale-105"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="text-[9px] text-muted-foreground font-mono">{color.hex}</span>
              </div>
            ))}
          </div>

          {/* All colors as list */}
          <div className="space-y-1.5">
            {analysis.colors.map((color, i) => (
              <div key={i} className="flex items-center gap-2.5 py-1">
                <div className="w-5 h-5 rounded-md border border-border shrink-0" style={{ backgroundColor: color.hex }} />
                <span className="text-caption text-foreground flex-1">{color.name}</span>
                <span className="text-[10px] font-mono text-muted-foreground">{color.hex}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right column: Fonts + Layouts + Preview */}
        <div className="space-y-4">
          {/* Fonts */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Type className="w-4 h-4 text-primary" />
              字体方案
            </h3>
            {analysis.fonts.length > 0 ? (
              <div className="space-y-2">
                {analysis.fonts.map((font, i) => (
                  <div key={i} className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-secondary/50">
                    <span className="text-sm text-foreground" style={{ fontFamily: font.name }}>{font.name}</span>
                    <span className="text-micro text-muted-foreground px-2 py-0.5 rounded-full bg-secondary">
                      {font.usage === 'heading' ? '标题' : '正文'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-caption text-muted-foreground">未检测到自定义字体</p>
            )}
          </div>

          {/* Layouts */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Layout className="w-4 h-4 text-primary" />
              版式结构
              <span className="text-micro text-muted-foreground font-normal ml-auto">
                {analysis.layouts.length} 种 · {analysis.masterCount} 个母版
              </span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {analysis.layouts.slice(0, 12).map((layout, i) => (
                <span key={i} className="text-[11px] px-2.5 py-1 rounded-lg bg-secondary text-muted-foreground">
                  {layout.type}{layout.placeholders && layout.placeholders.length > 0 ? ` (${layout.placeholders.length}个占位符)` : ''}
                </span>
              ))}
              {analysis.layouts.length > 12 && (
                <span className="text-[11px] px-2.5 py-1 rounded-lg bg-secondary text-muted-foreground">
                  +{analysis.layouts.length - 12} 更多
                </span>
              )}
            </div>
          </div>

          {/* Mini slide preview mockup */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div
              className="aspect-video p-6 flex flex-col justify-center items-center relative"
              style={{ backgroundColor: bgColor?.hex || '#fff' }}
            >
              <div
                className="absolute top-0 left-0 right-0 h-1"
                style={{ backgroundColor: primaryColor?.hex || '#4472C4' }}
              />
              <div
                className="text-lg font-bold mb-2"
                style={{
                  color: analysis.colors.find(c => c.usage === 'text')?.hex || '#000',
                  fontFamily: analysis.fonts.find(f => f.usage === 'heading')?.name,
                }}
              >
                标题文本预览
              </div>
              <div
                className="text-xs opacity-60"
                style={{
                  color: analysis.colors.find(c => c.usage === 'text')?.hex || '#000',
                  fontFamily: analysis.fonts.find(f => f.usage === 'body')?.name,
                }}
              >
                正文内容预览 · 按模板风格生成
              </div>
              <div className="flex gap-2 mt-3">
                {analysis.colors.filter(c => c.usage === 'primary' || c.usage === 'accent').slice(0, 4).map((c, i) => (
                  <div key={i} className="w-3 h-3 rounded-full" style={{ backgroundColor: c.hex }} />
                ))}
              </div>
              <div className="absolute bottom-2 right-3 text-[9px] opacity-25" style={{ color: analysis.colors.find(c => c.usage === 'text')?.hex || '#000' }}>
                模板风格预览
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 固定元素 */}
      {analysis.fixedElements && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            固定元素
          </h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {/* Logo */}
            {analysis.fixedElements.logo && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <div className="w-8 h-8 rounded border border-border overflow-hidden flex-shrink-0">
                  <img
                    src={analysis.fixedElements.logo.imageData}
                    alt="Logo"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span>Logo</span>
              </div>
            )}

            {/* 页眉 */}
            {analysis.fixedElements.headerFooter?.headerText && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span className="truncate">页眉: {analysis.fixedElements.headerFooter.headerText}</span>
              </div>
            )}

            {/* 页脚 */}
            {analysis.fixedElements.headerFooter?.footerText && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span className="truncate">页脚: {analysis.fixedElements.headerFooter.footerText}</span>
              </div>
            )}

            {/* 日期 */}
            {analysis.fixedElements.headerFooter?.dateText && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span className="truncate">日期: {analysis.fixedElements.headerFooter.dateText}</span>
              </div>
            )}

            {/* 页码 */}
            {analysis.fixedElements.headerFooter?.showSlideNumber && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span>页码</span>
              </div>
            )}

            {/* 开头页 */}
            {analysis.fixedElements.coverSlide && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span>开头页 ({analysis.fixedElements.coverSlide.elements.length} 个元素)</span>
              </div>
            )}

            {/* 结束页 */}
            {analysis.fixedElements.closingSlide && (
              <div className="flex items-center gap-2 p-2 rounded-lg bg-secondary/50">
                <Check className="w-3 h-3 text-primary flex-shrink-0" />
                <span>结束页 ({analysis.fixedElements.closingSlide.elements.length} 个元素)</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Save Form */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-primary" />
          保存模板信息
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-caption font-medium text-foreground">模板名称 <span className="text-destructive">*</span></label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例：公司年度汇报模板"
              className={cn(
                "w-full h-10 px-3.5 rounded-xl text-sm border outline-none transition-all",
                "bg-secondary text-foreground placeholder:text-muted-foreground",
                name.trim() ? "border-border focus:border-primary" : "border-destructive/30"
              )}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-caption font-medium text-foreground">所属公司/团队</label>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="例：XXX 科技有限公司"
              className="w-full h-10 px-3.5 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary outline-none transition-all placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-caption font-medium text-foreground">描述</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="简要描述这个模板的用途和风格特点..."
            rows={2}
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary outline-none transition-all resize-none placeholder:text-muted-foreground"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-caption font-medium text-foreground">标签</label>
          <div className="flex items-center gap-2">
            <input
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
              placeholder="输入标签，按回车添加"
              className="flex-1 h-9 px-3 rounded-lg text-sm bg-secondary text-foreground border border-border focus:border-primary outline-none transition-all placeholder:text-muted-foreground"
            />
            <Button variant="ghost" size="sm" onClick={addTag} disabled={!tagInput.trim()}>
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1">
              {tags.map((tag) => (
                <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-medium">
                  {tag}
                  <button onClick={() => setTags(tags.filter(t => t !== tag))} className="hover:text-destructive transition-colors cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button
            variant="premium"
            size="lg"
            onClick={() => onSave({ name: name.trim(), description, company, tags })}
            disabled={!name.trim()}
            className="flex-1 gap-2"
          >
            <Check className="w-4 h-4" />
            保存模板
          </Button>
          <Button variant="ghost" size="lg" onClick={onCancel}>
            取消
          </Button>
        </div>
      </div>
    </div>
  )
}

/* ========== TEMPLATE CARD ========== */
function TemplateCard({
  template,
  isSelected,
  onClick,
}: {
  template: PPTTemplate
  isSelected: boolean
  onClick: () => void
}) {
  const primaryColor = template.analysis.colors.find(c => c.usage === 'primary')?.hex || '#4472C4'
  const bgColor = template.analysis.colors.find(c => c.usage === 'background')?.hex || '#fff'
  const textColor = template.analysis.colors.find(c => c.usage === 'text')?.hex || '#000'

  return (
    <button
      onClick={onClick}
      className={cn(
        "group relative rounded-xl border overflow-hidden text-left transition-all duration-200 cursor-pointer",
        isSelected
          ? "border-primary ring-2 ring-primary/20 shadow-lg"
          : "border-border hover:border-muted-foreground/30 hover:shadow-md"
      )}
    >
      {/* Mini preview */}
      <div className="aspect-[16/10] relative overflow-hidden" style={{ backgroundColor: bgColor }}>
        <div className="absolute top-0 left-0 right-0 h-0.5" style={{ backgroundColor: primaryColor }} />
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 p-4">
          <div className="text-xs font-bold" style={{ color: textColor }}>Aa</div>
          <div className="flex gap-1.5">
            {template.analysis.colors.filter(c => c.usage === 'primary' || c.usage === 'accent').slice(0, 5).map((c, i) => (
              <div key={i} className="w-3 h-3 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
            ))}
          </div>
        </div>
        {template.isDefault && (
          <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
            <Star className="w-3 h-3 text-primary-foreground fill-current" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3 space-y-1">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-foreground truncate flex-1">{template.name}</p>
        </div>
        <p className="text-[11px] text-muted-foreground truncate">
          {template.company || template.originalFileName}
        </p>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span>{template.analysis.slideCount} 页</span>
          <span>·</span>
          <span>{template.analysis.colors.length} 色</span>
          <span>·</span>
          <span>已使用 {template.usageCount} 次</span>
        </div>
      </div>
    </button>
  )
}

/* ========== TEMPLATE DETAIL PANEL ========== */
function TemplateDetail({
  template,
  onDelete,
  onSetDefault,
  onClearDefault,
  onUse,
  onClose,
  onEdit,
}: {
  template: PPTTemplate
  onDelete: () => void
  onSetDefault: () => void
  onClearDefault: () => void
  onUse: () => void
  onClose?: () => void
  onEdit?: (updates: Partial<PPTTemplate>) => void
}) {
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState(template.name)
  const [editDescription, setEditDescription] = useState(template.description || '')
  const [editCompany, setEditCompany] = useState(template.company || '')
  const [editTagInput, setEditTagInput] = useState('')
  const [editTags, setEditTags] = useState<string[]>([...template.tags])

  const primaryColor = template.analysis.colors.find(c => c.usage === 'primary')?.hex || '#4472C4'
  const bgColor = template.analysis.colors.find(c => c.usage === 'background')?.hex || '#fff'
  const textColor = template.analysis.colors.find(c => c.usage === 'text')?.hex || '#000'

  const addEditTag = () => {
    const t = editTagInput.trim()
    if (t && !editTags.includes(t)) {
      setEditTags([...editTags, t])
      setEditTagInput('')
    }
  }

  const handleSaveEdit = () => {
    if (!editName.trim()) return
    onEdit?.({
      name: editName.trim(),
      description: editDescription,
      company: editCompany,
      tags: editTags,
      updatedAt: new Date().toISOString(),
    })
    setIsEditing(false)
  }

  const startEditing = () => {
    setEditName(template.name)
    setEditDescription(template.description || '')
    setEditCompany(template.company || '')
    setEditTags([...template.tags])
    setIsEditing(true)
  }

  return (
    <div className="h-full flex flex-col overflow-y-auto">
      {/* 移动端关闭按钮头部 */}
      {onClose && (
        <div className="flex items-center justify-between p-4 border-b border-border md:hidden">
          <span className="font-semibold">模板详情</span>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {isEditing ? (
        /* 编辑表单 */
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Edit3 className="w-4 h-4 text-primary" />
            编辑模板信息
          </h3>
          <div>
            <label className="text-xs text-muted-foreground">模板名称</label>
            <input
              className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-background text-sm"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">所属公司/团队</label>
            <input
              className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-background text-sm"
              value={editCompany}
              onChange={(e) => setEditCompany(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">描述</label>
            <textarea
              className="w-full mt-1 px-3 py-2 rounded-lg border border-border bg-background text-sm resize-none"
              rows={3}
              value={editDescription}
              onChange={(e) => setEditDescription(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">标签</label>
            <div className="flex items-center gap-2 mt-1">
              <input
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm"
                value={editTagInput}
                onChange={(e) => setEditTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addEditTag())}
                placeholder="输入标签，按回车添加"
              />
              <Button variant="ghost" size="sm" onClick={addEditTag} disabled={!editTagInput.trim()}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
            {editTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {editTags.map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-medium">
                    {tag}
                    <button onClick={() => setEditTags(editTags.filter(t => t !== tag))} className="hover:text-destructive transition-colors cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-2 pt-2">
            <Button size="sm" onClick={handleSaveEdit} disabled={!editName.trim()}>保存</Button>
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>取消</Button>
          </div>
        </div>
      ) : (
        <>
          {/* Preview */}
          <div className="aspect-video relative overflow-hidden shrink-0" style={{ backgroundColor: bgColor }}>
            <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: primaryColor }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6">
              <div
                className="text-xl font-bold"
                style={{
                  color: textColor,
                  fontFamily: template.analysis.fonts.find(f => f.usage === 'heading')?.name,
                }}
              >
                {template.name}
              </div>
              <div
                className="text-xs opacity-50"
                style={{
                  color: textColor,
                  fontFamily: template.analysis.fonts.find(f => f.usage === 'body')?.name,
                }}
              >
                {template.company || '按此模板风格生成演示文稿'}
              </div>
              <div className="flex gap-2 mt-2">
                {template.analysis.colors.filter(c => c.usage === 'primary' || c.usage === 'accent').slice(0, 6).map((c, i) => (
                  <div key={i} className="w-4 h-4 rounded-full border border-black/10" style={{ backgroundColor: c.hex }} />
                ))}
              </div>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 p-5 space-y-5">
            <div>
              <h2 className="text-subheading font-semibold text-foreground">{template.name}</h2>
              {template.description && (
                <p className="text-caption text-muted-foreground mt-1">{template.description}</p>
              )}
            </div>

            {/* Meta */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: '幻灯片', value: `${template.analysis.slideCount} 页` },
                { label: '配色数', value: `${template.analysis.colors.length} 种` },
                { label: '版式', value: `${template.analysis.layouts.length} 种` },
                { label: '母版', value: `${template.analysis.masterCount} 个` },
                { label: '使用次数', value: `${template.usageCount} 次` },
                { label: '文件大小', value: formatFileSize(template.fileSize) },
              ].map((item) => (
                <div key={item.label} className="px-3 py-2 rounded-lg bg-secondary/50">
                  <p className="text-[10px] text-muted-foreground">{item.label}</p>
                  <p className="text-sm font-medium text-foreground">{item.value}</p>
                </div>
              ))}
            </div>

            {/* Colors */}
            <div className="space-y-2">
              <h3 className="text-caption font-semibold text-foreground flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-primary" />
                配色方案
              </h3>
              <div className="space-y-1">
                {template.analysis.colors.map((color, i) => (
                  <div key={i} className="flex items-center gap-2 py-0.5">
                    <div className="w-4 h-4 rounded border border-border shrink-0" style={{ backgroundColor: color.hex }} />
                    <span className="text-[11px] text-foreground flex-1">{color.name}</span>
                    <span className="text-[10px] font-mono text-muted-foreground">{color.hex}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Fonts */}
            {template.analysis.fonts.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-caption font-semibold text-foreground flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-primary" />
                  字体方案
                </h3>
                {template.analysis.fonts.map((font, i) => (
                  <div key={i} className="flex items-center justify-between py-1 px-2.5 rounded-lg bg-secondary/50">
                    <span className="text-caption text-foreground">{font.name}</span>
                    <span className="text-micro text-muted-foreground">{font.usage === 'heading' ? '标题' : '正文'}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Tags */}
            {template.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {template.tags.map((tag) => (
                  <span key={tag} className="text-[11px] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {/* Dates */}
            <div className="text-[10px] text-muted-foreground space-y-0.5 pt-2 border-t border-border">
              <p>创建于 {formatDate(template.createdAt)}</p>
              <p>文件 {template.originalFileName}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="p-4 border-t border-border space-y-2 shrink-0">
            <Button variant="premium" size="default" onClick={onUse} className="w-full gap-2">
              <Sparkles className="w-4 h-4" />
              使用此模板创建 PPT
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={template.isDefault ? onClearDefault : onSetDefault}
                className="flex-1 gap-1.5 text-muted-foreground hover:text-foreground"
              >
                {template.isDefault ? <StarOff className="w-3.5 h-3.5" /> : <Star className="w-3.5 h-3.5" />}
                {template.isDefault ? '取消默认' : '设为默认'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={startEditing}
                className="gap-1.5 text-muted-foreground hover:text-foreground"
              >
                <Edit3 className="w-3.5 h-3.5" />
                编辑
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDeleteConfirmOpen(true)}
                className="gap-1.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="w-3.5 h-3.5" />
                删除
              </Button>
            </div>
          </div>
        </>
      )}

      {/* 删除确认对话框 */}
      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={() => {
          onDelete()
          setDeleteConfirmOpen(false)
        }}
        title="确认删除模板？"
        description={`将永久删除模板"${template.name}"，此操作不可撤销。`}
        variant="danger"
        confirmLabel="删除"
      />
    </div>
  )
}

/* ========== EMPTY STATE ========== */
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mb-4">
        <FileText className="w-7 h-7 text-muted-foreground" />
      </div>
      <h3 className="text-subheading font-semibold text-foreground mb-2">还没有上传模板</h3>
      <p className="text-caption text-muted-foreground max-w-sm">
        上传你公司的 PPT 模板文件，系统会自动解析配色、字体和版式风格，后续创建 PPT 时可一键套用
      </p>
    </div>
  )
}

/* ========== MAIN PAGE ========== */
export function TemplatesPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [templates, setTemplates] = useState<PPTTemplate[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [parseProgress, setParseProgress] = useState<ParseProgress | null>(null)
  const [analysisResult, setAnalysisResult] = useState<{ analysis: PPTTemplateAnalysis; fileName: string; fileSize: number } | null>(null)
  const [view, setView] = useState<'list' | 'upload'>('list')

  useEffect(() => {
    setTemplates(loadTemplates())
  }, [])

  const selectedTemplate = templates.find(t => t.id === selectedId)

  const filteredTemplates = useMemo(() => templates.filter(t =>
    !search || t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.company.toLowerCase().includes(search.toLowerCase()) ||
    t.tags.some(tag => tag.includes(search))
  ), [templates, search])

  const handleFileSelected = async (file: File) => {
    const validation = validatePPTXFile(file)
    if (!validation.valid) {
      toast({ type: 'error', title: '文件无效', description: validation.error })
      return
    }

    setIsAnalyzing(true)
    setParseProgress({ phase: 'reading', progress: 0, message: '准备解析...' })
    setView('upload')

    try {
      const analysis = await parsePPTXTemplate(file, (p) => {
        setParseProgress(p)
      })

      setAnalysisResult({ analysis, fileName: file.name, fileSize: file.size })
      toast({ type: 'success', title: '模板解析完成', description: `提取了 ${analysis.colors.length} 种配色和 ${analysis.layouts.length} 种版式` })
    } catch (err) {
      toast({ type: 'error', title: '解析失败', description: '文件格式可能不正确，请确保是有效的 .pptx 文件' })
      setView('list')
    } finally {
      setIsAnalyzing(false)
      setParseProgress(null)
    }
  }

  const handleSaveTemplate = (data: { name: string; description: string; company: string; tags: string[] }) => {
    if (!analysisResult) return

    const template: PPTTemplate = {
      id: 'tpl_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: data.name,
      description: data.description,
      company: data.company,
      originalFileName: analysisResult.fileName,
      fileSize: analysisResult.fileSize,
      analysis: analysisResult.analysis,
      tags: data.tags,
      isDefault: templates.length === 0, // First template is default
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      usageCount: 0,
    }

    saveTemplate(template)
    setTemplates(loadTemplates())
    setAnalysisResult(null)
    setView('list')
    setSelectedId(template.id)
    toast({ type: 'success', title: '模板已保存', description: templates.length === 0 ? '已设为默认模板' : undefined })
  }

  const handleDelete = (id: string) => {
    deleteTemplate(id)
    setTemplates(loadTemplates())
    setSelectedId(null)
    toast({ type: 'success', title: '模板已删除' })
  }

  const handleSetDefault = (id: string) => {
    setDefaultTemplate(id)
    setTemplates(loadTemplates())
    toast({ type: 'success', title: '已设为默认模板' })
  }

  const handleClearDefault = () => {
    clearDefaultTemplate()
    setTemplates(loadTemplates())
    toast({ type: 'info', title: '已取消默认模板' })
  }

  const handleEdit = (id: string, updates: Partial<PPTTemplate>) => {
    const template = templates.find(t => t.id === id)
    if (template) {
      saveTemplate({ ...template, ...updates })
      setTemplates(loadTemplates())
      toast({ type: 'success', title: '模板已更新' })
    }
  }

  const handleUseTemplate = (template: PPTTemplate) => {
    navigate('/create/guided', {
      state: {
        initialGoal: `使用「${template.name}」模板风格创建演示文稿`,
        templateId: template.id,
      }
    })
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Navbar />

      {/* Sub-header */}
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
              返回
            </Button>
            <div className="w-px h-5 bg-border" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">公司模板库</h2>
              <p className="text-micro text-muted-foreground">上传公司 PPT 模板，按模板风格生成演示文稿</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {view === 'list' && (
              <>
                <div className="relative hidden sm:block">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="搜索模板..."
                    className="h-8 pl-8 pr-3 rounded-lg text-caption bg-secondary text-foreground border border-border focus:border-primary outline-none transition-all w-44 placeholder:text-muted-foreground"
                  />
                </div>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => { setView('upload'); setAnalysisResult(null) }}
                  className="gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  上传模板
                </Button>
              </>
            )}
            {view === 'upload' && !isAnalyzing && !analysisResult && (
              <Button variant="ghost" size="sm" onClick={() => setView('list')} className="gap-1.5 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
                取消上传
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Upload view */}
        {view === 'upload' && (
          <div className="flex-1 overflow-y-auto px-6 py-8">
            <div className="max-w-4xl mx-auto space-y-6">
              {!analysisResult && (
                <>
                  <div className="text-center mb-2">
                    <h1 className="text-heading text-foreground mb-2">上传公司 PPT 模板</h1>
                    <p className="text-body text-muted-foreground">上传后系统将自动解析配色、字体和版式风格</p>
                  </div>
                  <UploadZone onFileSelected={handleFileSelected} isAnalyzing={isAnalyzing} />
                  {isAnalyzing && parseProgress && (
                    <AnalysisProgress progress={parseProgress} />
                  )}

                  {/* Tips */}
                  {!isAnalyzing && (
                    <div className="rounded-xl border border-border bg-card p-5">
                      <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-primary" />
                        模板上传说明
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {[
                          { title: '支持格式', desc: '.pptx（PowerPoint 2007+），暂不支持 .ppt 旧格式' },
                          { title: '自动解析', desc: '系统会提取主题配色、字体方案、版式结构' },
                          { title: '风格复用', desc: '解析后可在创建 PPT 时一键套用模板风格' },
                          { title: '本地存储', desc: '模板信息保存在浏览器本地，不会上传到服务器' },
                        ].map((tip) => (
                          <div key={tip.title} className="flex items-start gap-2.5">
                            <ChevronRight className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                            <div>
                              <p className="text-caption font-medium text-foreground">{tip.title}</p>
                              <p className="text-micro text-muted-foreground">{tip.desc}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {analysisResult && (
                <AnalysisResult
                  analysis={analysisResult.analysis}
                  fileName={analysisResult.fileName}
                  fileSize={analysisResult.fileSize}
                  onSave={handleSaveTemplate}
                  onCancel={() => { setAnalysisResult(null); setView('list') }}
                />
              )}
            </div>
          </div>
        )}

        {/* List view */}
        {view === 'list' && (
          <>
            {/* Template grid */}
            <div className="flex-1 overflow-y-auto p-6">
              {templates.length === 0 ? (
                <EmptyState />
              ) : filteredTemplates.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-sm text-muted-foreground">没有找到匹配的模板</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Stats */}
                  <div className="flex items-center gap-4 text-caption text-muted-foreground">
                    <span>共 {templates.length} 个模板</span>
                    {templates.some(t => t.isDefault) && (
                      <>
                        <span>·</span>
                        <span className="text-primary">
                          <Star className="w-3 h-3 inline mr-1" />
                          默认：{templates.find(t => t.isDefault)?.name}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {/* Upload card */}
                    <button
                      onClick={() => { setView('upload'); setAnalysisResult(null) }}
                      className="group rounded-xl border-2 border-dashed border-border hover:border-primary/30 transition-all duration-200 cursor-pointer flex flex-col items-center justify-center gap-2 py-10"
                    >
                      <div className="w-10 h-10 rounded-xl bg-secondary group-hover:bg-primary/10 flex items-center justify-center transition-colors">
                        <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                      <span className="text-caption text-muted-foreground group-hover:text-primary transition-colors">上传新模板</span>
                    </button>

                    {filteredTemplates.map((t) => (
                      <TemplateCard
                        key={t.id}
                        template={t}
                        isSelected={selectedId === t.id}
                        onClick={() => setSelectedId(selectedId === t.id ? null : t.id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Detail panel */}
            {selectedTemplate && (
              <>
                {/* 移动端遮罩层 */}
                <div
                  className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm md:hidden"
                  onClick={() => setSelectedId(null)}
                />
                {/* 详情面板：移动端为底部弹出，桌面端为侧边栏 */}
                <aside className="fixed bottom-0 left-0 right-0 z-50 max-h-[80vh] overflow-y-auto rounded-t-2xl border-t border-border bg-card md:static md:z-auto md:max-h-none md:rounded-none md:border-t-0 md:border-l md:w-80 xl:w-96 shrink-0 animate-fade-in">
                  <TemplateDetail
                    template={selectedTemplate}
                    onDelete={() => handleDelete(selectedTemplate.id)}
                    onSetDefault={() => handleSetDefault(selectedTemplate.id)}
                    onClearDefault={handleClearDefault}
                    onUse={() => handleUseTemplate(selectedTemplate)}
                    onClose={() => setSelectedId(null)}
                    onEdit={(updates) => handleEdit(selectedTemplate.id, updates)}
                  />
                </aside>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}
