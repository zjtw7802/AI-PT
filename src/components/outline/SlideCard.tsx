import { useState, useEffect, memo } from 'react'
import { cn } from '@/lib/utils'
import {
  GripVertical, Edit3, Check, X, Plus, Trash2,
  Copy, Type, StickyNote, FileText, Shapes,
} from 'lucide-react'
import { type SlideItem, type StoryPhase, type SlideIconConfig, SLIDE_ICONS, SLIDE_TYPE_LABELS } from './types'
import { IconBrowser } from './IconBrowser'
import { getIconUrl } from '@/lib/icon-loader'

interface SlideCardProps {
  sectionId: string
  slide: SlideItem
  absoluteIndex: number
  phase: StoryPhase
  isDragOver: boolean
  onDragStart: (e: React.DragEvent, sectionId: string, slideId: string) => void
  onDragOver: (e: React.DragEvent, slideId: string) => void
  onDragLeave: () => void
  onDrop: (e: React.DragEvent, sectionId: string, slideId: string) => void
  onEditTitle: (sectionId: string, slideId: string, newTitle: string) => void
  onEditPoint: (sectionId: string, slideId: string, pointIndex: number, newText: string) => void
  onAddPoint: (sectionId: string, slideId: string) => void
  onDeletePoint: (sectionId: string, slideId: string, pointIndex: number) => void
  onEditNotes: (sectionId: string, slideId: string, newNotes: string) => void
  onDuplicate: (sectionId: string, slideId: string) => void
  onRequestDelete: (sectionId: string, slideId: string) => void
  onUpdateIcon: (sectionId: string, slideId: string, icon: SlideIconConfig | undefined) => void
}

export const SlideCard = memo(function SlideCard({
  sectionId,
  slide,
  absoluteIndex,
  phase,
  isDragOver,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onEditTitle,
  onEditPoint,
  onAddPoint,
  onDeletePoint,
  onEditNotes,
  onDuplicate,
  onRequestDelete,
  onUpdateIcon,
}: SlideCardProps) {
  const Icon = SLIDE_ICONS[slide.type] || FileText

  /* --- local editing states --- */
  const [editingTitle, setEditingTitle] = useState(false)
  const [editTitle, setEditTitle] = useState('')

  const [editingPointIdx, setEditingPointIdx] = useState<number | null>(null)
  const [editPointText, setEditPointText] = useState('')

  const [editingNotes, setEditingNotes] = useState(false)
  const [editNotesText, setEditNotesText] = useState('')

  const [iconBrowserOpen, setIconBrowserOpen] = useState(false)

  // Reset point editing state when points array changes (e.g. a point is deleted mid-edit)
  useEffect(() => {
    if (editingPointIdx !== null && editingPointIdx >= slide.points.length) {
      setEditingPointIdx(null)
    }
  }, [slide.points.length, editingPointIdx])

  const startEditTitle = () => {
    setEditingTitle(true)
    setEditTitle(slide.title)
  }

  const saveTitle = () => {
    if (!editTitle.trim()) return
    onEditTitle(sectionId, slide.id, editTitle.trim())
    setEditingTitle(false)
  }

  const startEditPoint = (idx: number, text: string) => {
    setEditingPointIdx(idx)
    setEditPointText(text)
  }

  const savePoint = (idx: number) => {
    if (!editPointText.trim()) return
    onEditPoint(sectionId, slide.id, idx, editPointText.trim())
    setEditingPointIdx(null)
  }

  const startEditNotes = () => {
    setEditingNotes(true)
    setEditNotesText(slide.notes)
  }

  const saveNotes = () => {
    onEditNotes(sectionId, slide.id, editNotesText.trim())
    setEditingNotes(false)
  }

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, sectionId, slide.id)}
      onDragOver={(e) => onDragOver(e, slide.id)}
      onDragLeave={onDragLeave}
      onDrop={(e) => onDrop(e, sectionId, slide.id)}
      className={cn(
        "group relative rounded-xl border p-3.5 transition-all duration-200",
        isDragOver
          ? "border-primary bg-primary/5 shadow-md"
          : "border-border bg-card hover:border-muted-foreground/20 hover:shadow-sm"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Left: drag handle + icon */}
        <div className="flex items-center gap-1.5 shrink-0 mt-0.5">
          <div className="cursor-grab opacity-0 group-hover:opacity-50 transition-opacity">
            <GripVertical className="w-3.5 h-3.5 text-muted-foreground" />
          </div>
          {/* Icon button */}
          <button
            onClick={() => setIconBrowserOpen(true)}
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer",
              slide.icon
                ? "hover:bg-secondary"
                : "opacity-0 group-hover:opacity-100 hover:bg-secondary text-muted-foreground/60 hover:text-muted-foreground"
            )}
            title="选择图标"
            aria-label="选择图标"
          >
            {slide.icon ? (
              <img
                src={getIconUrl(slide.icon.library, slide.icon.name)}
                alt={slide.icon.name}
                width={20}
                height={20}
                className="object-contain"
              />
            ) : (
              <Shapes className="w-4 h-4" />
            )}
          </button>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center relative group/type"
            style={{ backgroundColor: `hsl(var(${phase.colorVar}) / 0.08)` }}
          >
            <Icon className="w-4 h-4" style={{ color: `hsl(var(${phase.colorVar}))` }} />
            <div className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-1 rounded bg-foreground text-background text-[10px] font-medium opacity-0 group-hover/type:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-20">
              {SLIDE_TYPE_LABELS[slide.type]}
            </div>
          </div>
        </div>

        {/* Center: content */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          {editingTitle ? (
            <div className="flex items-center gap-2">
              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTitle()
                  if (e.key === 'Escape') setEditingTitle(false)
                }}
                autoFocus
                className="flex-1 h-7 px-2 rounded text-sm bg-secondary text-foreground border border-primary outline-none"
              />
              <button onClick={saveTitle} className="text-primary hover:text-primary/80 cursor-pointer">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => setEditingTitle(false)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <p
              className="text-sm font-medium text-foreground cursor-pointer hover:text-primary transition-colors inline-flex items-center gap-1.5"
              onClick={startEditTitle}
              title="点击编辑标题"
            >
              <span className="text-[10px] text-muted-foreground/40 tabular-nums font-normal">#{absoluteIndex}</span>
              {slide.title}
              <Edit3 className="w-3 h-3 opacity-0 group-hover:opacity-40" />
            </p>
          )}

          {/* Points */}
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {slide.points.map((pt, i) => {
              // Composite key: slide-scoped + content hash to force remount on shift
              const key = `${slide.id}-pt-${i}-${pt.slice(0, 8)}`
              if (editingPointIdx === i) {
                return (
                  <div key={key} className="flex items-center gap-1">
                    <input
                      value={editPointText}
                      onChange={(e) => setEditPointText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') savePoint(i)
                        if (e.key === 'Escape') setEditingPointIdx(null)
                      }}
                      autoFocus
                      className="h-6 px-2 rounded text-micro bg-secondary text-foreground border border-primary outline-none min-w-[80px]"
                    />
                    <button onClick={() => savePoint(i)} className="text-primary cursor-pointer">
                      <Check className="w-3 h-3" />
                    </button>
                    <button onClick={() => setEditingPointIdx(null)} className="text-muted-foreground cursor-pointer">
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )
              }
              return (
                <span
                  key={key}
                  className="group/point inline-flex items-center gap-1 px-2 py-0.5 rounded text-micro bg-secondary text-muted-foreground hover:bg-primary/10 hover:text-primary cursor-pointer transition-colors"
                  onClick={() => startEditPoint(i, pt)}
                >
                  {pt}
                  <button
                    onClick={(e) => { e.stopPropagation(); onDeletePoint(sectionId, slide.id, i) }}
                    className="opacity-0 group-hover/point:opacity-100 text-muted-foreground hover:text-destructive transition-opacity cursor-pointer"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </span>
              )
            })}
            <button
              onClick={() => onAddPoint(sectionId, slide.id)}
              className="px-2 py-0.5 rounded text-micro border border-dashed border-border text-muted-foreground hover:text-primary hover:border-primary/30 transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3 inline" />
            </button>
          </div>

          {/* Notes */}
          {editingNotes ? (
            <div className="mt-1.5 flex items-center gap-1">
              <StickyNote className="w-3 h-3 text-muted-foreground shrink-0" />
              <input
                value={editNotesText}
                onChange={(e) => setEditNotesText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveNotes()
                  if (e.key === 'Escape') setEditingNotes(false)
                }}
                autoFocus
                className="flex-1 h-6 px-2 rounded text-micro bg-secondary text-foreground border border-primary outline-none"
                placeholder="输入备注..."
              />
              <button onClick={saveNotes} className="text-primary cursor-pointer">
                <Check className="w-3 h-3" />
              </button>
              <button onClick={() => setEditingNotes(false)} className="text-muted-foreground cursor-pointer">
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <p
              className="mt-1.5 text-micro text-muted-foreground/60 italic cursor-pointer hover:text-muted-foreground transition-colors"
              onClick={startEditNotes}
              title="点击编辑备注"
            >
              {slide.notes ? `💡 ${slide.notes}` : '+ 添加备注'}
            </p>
          )}
        </div>

        {/* Right: duration + actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          <span className="text-micro text-muted-foreground tabular-nums mr-1">{slide.duration}s</span>
          <button
            onClick={startEditTitle}
            className="w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-secondary transition-all text-muted-foreground hover:text-foreground cursor-pointer"
            title="编辑标题"
            aria-label="编辑标题"
          >
            <Type className="w-3 h-3" />
          </button>
          <button
            onClick={() => onDuplicate(sectionId, slide.id)}
            className="w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-secondary transition-all text-muted-foreground hover:text-foreground cursor-pointer"
            title="复制幻灯片"
            aria-label="复制幻灯片"
          >
            <Copy className="w-3 h-3" />
          </button>
          <button
            onClick={() => onRequestDelete(sectionId, slide.id)}
            className="w-6 h-6 rounded-md flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-destructive/10 transition-all text-muted-foreground hover:text-destructive cursor-pointer"
            title="删除幻灯片"
            aria-label="删除幻灯片"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Icon Browser Dialog */}
      <IconBrowser
        open={iconBrowserOpen}
        onClose={() => setIconBrowserOpen(false)}
        onSelect={(icon) => {
          onUpdateIcon(sectionId, slide.id, icon ?? undefined)
          setIconBrowserOpen(false)
        }}
        currentIcon={slide.icon}
      />
    </div>
  )
})
