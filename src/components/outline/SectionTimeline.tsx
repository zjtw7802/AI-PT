import { useState, useCallback, useMemo, useRef } from 'react'
import { cn } from '@/lib/utils'
import {
  ChevronDown, ChevronRight, ChevronUp, Plus,
  Trash2, Edit3, Check, X,
} from 'lucide-react'
import { type Section, type SlideItem, type SlideIconConfig, getStoryPhase, formatDuration, uid } from './types'
import { SlideCard } from './SlideCard'
import { useToast } from '@/components/ui/toast'

interface SectionTimelineProps {
  sections: Section[]
  setSections: React.Dispatch<React.SetStateAction<Section[]>>
  dragOverId: string | null
  setDragOverId: (id: string | null) => void
  dragOverSectionId: string | null
  setDragOverSectionId: (id: string | null) => void
  draggingSectionId: string | null
  setDraggingSectionId: (id: string | null) => void
  sectionRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>
  onRequestDeleteSlide: (sectionId: string, slideId: string) => void
  onRequestDeleteSection: (sectionId: string) => void
  onAddSection: () => void
}

export function SectionTimeline({
  sections,
  setSections,
  dragOverId,
  setDragOverId,
  dragOverSectionId,
  setDragOverSectionId,
  draggingSectionId,
  setDraggingSectionId,
  sectionRefs,
  onRequestDeleteSlide,
  onRequestDeleteSection,
  onAddSection,
}: SectionTimelineProps) {
  const { toast } = useToast()
  // Stable ref so useCallback closures always see latest toast
  const toastRef = useRef(toast)
  toastRef.current = toast

  /* --- Section title editing --- */
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null)
  const [editSectionTitle, setEditSectionTitle] = useState('')

  const startEditSection = (section: Section) => {
    setEditingSectionId(section.id)
    setEditSectionTitle(section.title)
  }

  const saveEditSection = (sectionId: string) => {
    if (!editSectionTitle.trim()) {
      toast({ type: 'warning', title: '章节标题不能为空' })
      return
    }
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, title: editSectionTitle.trim() } : s
    ))
    setEditingSectionId(null)
    toast({ type: 'success', title: '章节标题已更新' })
  }

  const toggleSection = (sectionId: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, expanded: !s.expanded } : s
    ))
  }

  /* ---- Section reorder (button) ---- */
  const moveSectionUp = (index: number) => {
    if (index <= 0) return
    setSections(prev => {
      const next = [...prev]
      ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
      return next
    })
    toast({ type: 'info', title: '章节已上移' })
  }

  const moveSectionDown = (index: number) => {
    setSections(prev => {
      if (index >= prev.length - 1) return prev
      const next = [...prev]
      ;[next[index], next[index + 1]] = [next[index + 1], next[index]]
      return next
    })
    toast({ type: 'info', title: '章节已下移' })
  }

  /* ---- Section drag & drop ---- */
  const handleSectionDragStart = (e: React.DragEvent, sectionId: string) => {
    e.dataTransfer.setData('application/section', sectionId)
    e.dataTransfer.effectAllowed = 'move'
    setDraggingSectionId(sectionId)
  }

  const handleSectionDragEnd = () => {
    setDraggingSectionId(null)
    setDragOverSectionId(null)
  }

  const handleSectionDragOver = (e: React.DragEvent, sectionId: string) => {
    if (!e.dataTransfer.types.includes('application/section')) return
    e.preventDefault()
    e.stopPropagation()
    e.dataTransfer.dropEffect = 'move'
    if (sectionId !== draggingSectionId) {
      setDragOverSectionId(sectionId)
    }
  }

  const handleSectionDrop = (e: React.DragEvent, targetSectionId: string) => {
    const srcSectionId = e.dataTransfer.getData('application/section')
    if (!srcSectionId) return
    e.preventDefault()
    e.stopPropagation()
    setDragOverSectionId(null)
    setDraggingSectionId(null)

    if (srcSectionId === targetSectionId) return

    setSections(prev => {
      const srcIdx = prev.findIndex(s => s.id === srcSectionId)
      const tgtIdx = prev.findIndex(s => s.id === targetSectionId)
      if (srcIdx < 0 || tgtIdx < 0) return prev
      const next = [...prev]
      const [moved] = next.splice(srcIdx, 1)
      next.splice(tgtIdx, 0, moved)
      return next
    })
    toast({ type: 'info', title: '章节已移动' })
  }

  const handleSlideDragLeave = useCallback(() => setDragOverId(null), [setDragOverId])

  /* ---- Slide drag & drop ---- */
  const handleDragStart = useCallback((e: React.DragEvent, sectionId: string, slideId: string) => {
    e.dataTransfer.setData('text/plain', JSON.stringify({ sectionId, slideId }))
    e.dataTransfer.effectAllowed = 'move'
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, slideId: string) => {
    if (e.dataTransfer.types.includes('application/section')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverId(slideId)
  }, [setDragOverId])

  const handleDrop = useCallback((e: React.DragEvent, targetSectionId: string, targetSlideId: string) => {
    e.preventDefault()
    setDragOverId(null)
    try {
      const { sectionId: srcSec, slideId: srcSlide } = JSON.parse(e.dataTransfer.getData('text/plain'))
      if (srcSlide === targetSlideId) return

      setSections(prev => {
        let draggedSlide: SlideItem | null = null
        const withoutDragged = prev.map(s => {
          if (s.id === srcSec) {
            const slide = s.slides.find(sl => sl.id === srcSlide)
            if (slide) draggedSlide = slide
            return { ...s, slides: s.slides.filter(sl => sl.id !== srcSlide) }
          }
          return s
        })
        if (!draggedSlide) return prev
        return withoutDragged.map(s => {
          if (s.id === targetSectionId) {
            const idx = s.slides.findIndex(sl => sl.id === targetSlideId)
            const newSlides = [...s.slides]
            newSlides.splice(idx, 0, draggedSlide!)
            return { ...s, slides: newSlides }
          }
          return s
        })
      })
      toastRef.current({ type: 'info', title: '幻灯片已移动' })
    } catch { /* ignore invalid drops */ }
  }, [setDragOverId])

  /* ---- Slide operations ---- */
  const duplicateSlide = useCallback((sectionId: string, slideId: string) => {
    const newId = uid('dup')
    setSections(prev => {
      const section = prev.find(s => s.id === sectionId)
      const slide = section?.slides.find(sl => sl.id === slideId)
      if (!slide) return prev
      const newSlide: SlideItem = { ...slide, id: newId, title: slide.title + '（副本）' }
      return prev.map(s =>
        s.id === sectionId
          ? {
            ...s, slides: (() => {
              const idx = s.slides.findIndex(sl => sl.id === slideId)
              const newSlides = [...s.slides]
              newSlides.splice(idx + 1, 0, newSlide)
              return newSlides
            })()
          }
          : s
      )
    })
    toastRef.current({ type: 'success', title: '幻灯片已复制' })
  }, [])

  const addSlide = useCallback((sectionId: string) => {
    const newSlide: SlideItem = {
      id: uid('sl'),
      title: '新增幻灯片',
      type: 'content',
      points: ['要点一', '要点二'],
      notes: '',
      duration: 30,
    }
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? { ...s, slides: [...s.slides, newSlide], expanded: true }
        : s
    ))
    toastRef.current({ type: 'info', title: '已添加新幻灯片' })
  }, [])

  const editSlideTitle = useCallback((sectionId: string, slideId: string, newTitle: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? { ...s, slides: s.slides.map(sl => sl.id === slideId ? { ...sl, title: newTitle } : sl) }
        : s
    ))
    toastRef.current({ type: 'success', title: '标题已更新' })
  }, [])

  const editSlidePoint = useCallback((sectionId: string, slideId: string, pointIndex: number, newText: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s, slides: s.slides.map(sl =>
            sl.id === slideId
              ? { ...sl, points: sl.points.map((p, i) => i === pointIndex ? newText : p) }
              : sl
          )
        }
        : s
    ))
  }, [])

  const addPoint = useCallback((sectionId: string, slideId: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s, slides: s.slides.map(sl =>
            sl.id === slideId
              ? { ...sl, points: [...sl.points, '新要点'] }
              : sl
          )
        }
        : s
    ))
  }, [])

  const deletePoint = useCallback((sectionId: string, slideId: string, pointIndex: number) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? {
          ...s, slides: s.slides.map(sl =>
            sl.id === slideId
              ? { ...sl, points: sl.points.filter((_, i) => i !== pointIndex) }
              : sl
          )
        }
        : s
    ))
  }, [])

  const editSlideNotes = useCallback((sectionId: string, slideId: string, newNotes: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? { ...s, slides: s.slides.map(sl => sl.id === slideId ? { ...sl, notes: newNotes } : sl) }
        : s
    ))
    toastRef.current({ type: 'success', title: '备注已更新' })
  }, [])

  const updateSlideIcon = useCallback((sectionId: string, slideId: string, icon: SlideIconConfig | undefined) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId
        ? { ...s, slides: s.slides.map(sl => sl.id === slideId ? { ...sl, icon } : sl) }
        : s
    ))
    if (icon) {
      toastRef.current({ type: 'success', title: '图标已设置' })
    } else {
      toastRef.current({ type: 'info', title: '图标已移除' })
    }
  }, [])

  /* Pre-compute slide offsets: O(n) instead of O(n²) per-section loop */
  const globalSlideOffsets = useMemo(() => {
    const offsets: number[] = []
    let total = 0
    for (const section of sections) {
      offsets.push(total)
      total += section.slides.length
    }
    return offsets
  }, [sections])

  if (sections.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
          <Plus className="w-7 h-7 text-primary" />
        </div>
        <h3 className="text-sm font-semibold text-foreground mb-1.5">还没有章节</h3>
        <p className="text-caption text-muted-foreground mb-6 max-w-xs">点击下方按钮添加第一个章节，开始构建你的演示故事线</p>
        <button
          onClick={onAddSection}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-primary text-primary-foreground font-medium shadow-sm hover:brightness-110 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          添加第一个章节
        </button>
      </div>
    )
  }

  return (
    <div className="relative pl-7">
      {/* Timeline spine */}
      <div className="absolute left-[19px] top-4 bottom-4 w-[2px] rounded-full bg-gradient-to-b from-primary/30 via-border to-primary/30" />

      {sections.map((section, sectionIndex) => {
        const phase = getStoryPhase(sectionIndex, sections.length)
        const sectionDuration = section.slides.reduce((a, sl) => a + sl.duration, 0)
        const globalSlideIndex = globalSlideOffsets[sectionIndex]
        const isLast = sectionIndex === sections.length - 1
        const isFirst = sectionIndex === 0
        const isSectionDragOver = dragOverSectionId === section.id && draggingSectionId !== section.id

        return (
          <div
            key={section.id}
            ref={el => { sectionRefs.current[section.id] = el }}
            onDragOver={(e) => handleSectionDragOver(e, section.id)}
            onDragLeave={() => setDragOverSectionId(null)}
            onDrop={(e) => handleSectionDrop(e, section.id)}
            className={cn(
              "relative transition-all duration-200",
              !isLast && "pb-8",
              draggingSectionId === section.id && "opacity-40",
              isSectionDragOver && "translate-y-1",
            )}
          >
            {/* Section drop indicator (top line) */}
            {isSectionDragOver && (
              <div className="absolute -top-1 left-12 right-0 h-0.5 rounded-full bg-primary z-20 animate-pulse" />
            )}

            {/* Timeline node - also section drag handle */}
            <div
              draggable
              onDragStart={(e) => handleSectionDragStart(e, section.id)}
              onDragEnd={handleSectionDragEnd}
              className="absolute -left-[5px] w-12 h-12 rounded-full border-[2.5px] bg-card flex items-center justify-center text-lg z-10 shadow-sm transition-transform hover:scale-110 cursor-grab active:cursor-grabbing"
              style={{ borderColor: `hsl(var(${phase.colorVar}))` }}
              title="拖拽移动章节"
              aria-label="拖拽移动章节"
            >
              {phase.emoji}
            </div>

            {/* Section content */}
            <div className="ml-14">
              {/* Phase badge + meta + reorder buttons */}
              <div className="flex items-center gap-2 mb-1 group/section-header">
                <span
                  className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                  style={{
                    color: `hsl(var(${phase.colorVar}))`,
                    backgroundColor: `hsl(var(${phase.colorVar}) / 0.1)`,
                  }}
                >
                  {phase.label}
                </span>
                <span className="text-micro text-muted-foreground">
                  {section.slides.length} 页 · {formatDuration(sectionDuration)}
                </span>

                {/* Reorder + edit + delete buttons */}
                {editingSectionId !== section.id && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover/section-header:opacity-100 transition-opacity">
                    <button
                      onClick={() => moveSectionUp(sectionIndex)}
                      disabled={isFirst}
                      className={cn(
                        "w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer",
                        isFirst
                          ? "text-muted-foreground/30 cursor-not-allowed"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      )}
                      title="上移章节"
                      aria-label="上移章节"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => moveSectionDown(sectionIndex)}
                      disabled={isLast}
                      className={cn(
                        "w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer",
                        isLast
                          ? "text-muted-foreground/30 cursor-not-allowed"
                          : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                      )}
                      title="下移章节"
                      aria-label="下移章节"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-3.5 bg-border mx-0.5" />
                    <button
                      onClick={() => startEditSection(section)}
                      className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-secondary transition-all text-muted-foreground hover:text-foreground cursor-pointer"
                      title="编辑章节名"
                      aria-label="编辑章节名"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => onRequestDeleteSection(section.id)}
                      className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-destructive/10 transition-all text-muted-foreground hover:text-destructive cursor-pointer"
                      title="删除章节"
                      aria-label="删除章节"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>

              {/* Section title - editable */}
              {editingSectionId === section.id ? (
                <div className="flex items-center gap-2 mb-2">
                  <input
                    value={editSectionTitle}
                    onChange={(e) => setEditSectionTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEditSection(section.id)
                      if (e.key === 'Escape') setEditingSectionId(null)
                    }}
                    autoFocus
                    className="h-7 px-2 rounded text-sm bg-secondary text-foreground border border-primary outline-none"
                  />
                  <button onClick={() => saveEditSection(section.id)} className="text-primary hover:text-primary/80 cursor-pointer">
                    <Check className="w-4 h-4" />
                  </button>
                  <button onClick={() => setEditingSectionId(null)} className="text-muted-foreground hover:text-foreground cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => toggleSection(section.id)}
                  className="flex items-center gap-1.5 cursor-pointer mb-0.5"
                >
                  {section.expanded
                    ? <ChevronDown className="w-4 h-4 text-muted-foreground" />
                    : <ChevronRight className="w-4 h-4 text-muted-foreground" />}
                  <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
                </button>
              )}

              {/* Narrative hint */}
              <p className="text-micro text-muted-foreground/50 italic mb-3 pl-0.5">{phase.tip}</p>

              {/* Slides */}
              {section.expanded && (
                <div className="space-y-2">
                  {section.slides.map((slide, slideIndex) => {
                    const absoluteIndex = globalSlideIndex + slideIndex + 1
                    return (
                      <SlideCard
                        key={slide.id}
                        sectionId={section.id}
                        slide={slide}
                        absoluteIndex={absoluteIndex}
                        phase={phase}
                        isDragOver={dragOverId === slide.id}
                        onDragStart={handleDragStart}
                        onDragOver={handleDragOver}
                        onDragLeave={handleSlideDragLeave}
                        onDrop={handleDrop}
                        onEditTitle={editSlideTitle}
                        onEditPoint={editSlidePoint}
                        onAddPoint={addPoint}
                        onDeletePoint={deletePoint}
                        onEditNotes={editSlideNotes}
                        onDuplicate={duplicateSlide}
                        onRequestDelete={onRequestDeleteSlide}
                        onUpdateIcon={updateSlideIcon}
                      />
                    )
                  })}

                  {/* Add slide */}
                  <button
                    onClick={() => addSlide(section.id)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-border text-caption text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加幻灯片
                  </button>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
