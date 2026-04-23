import { useState, useRef, useEffect, useMemo, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { useProjectStore, selectSections as selectStoreSections } from '@/lib/project-store'
import { useUndoRedo } from '@/lib/use-undo-redo'
import { apiPost, apiStream } from '@/api/client'
import { EP_OUTLINE_REFINE, EP_OUTLINE_GENERATE, EP_OUTLINE_GENERATE_STREAM, EP_OUTLINE_EDIT } from '@/api/endpoints'
import type { OutlineRefineRes, OutlineGenerateRes, OutlineEditRes } from '@/api/types'
import {
  ArrowLeft, ArrowRight, Sparkles, AlertTriangle, Undo2, Redo2, Wand2, X, Send, Loader2, Pencil,
} from 'lucide-react'

import { StoryArc } from '@/components/outline/StoryArc'
import { SectionTimeline } from '@/components/outline/SectionTimeline'
import { StoryGuidePanel } from '@/components/outline/StoryGuidePanel'
import { type Section, uid, createMockOutline } from '@/components/outline/types'

/* ========== COMPONENT ========== */
export function OutlinePage() {
  const navigate = useNavigate()
  const { toast } = useToast()

  /* ---- Zustand store (targeted selectors → avoid full re-renders) ---- */
  const storeProject = useProjectStore(s => s.project)
  const storeSections = useProjectStore(selectStoreSections)
  const setSectionsToStore = useProjectStore(s => s.setSections)
  const createProject = useProjectStore(s => s.createProject)
  const setStatus = useProjectStore(s => s.setStatus)

  // Initialize sections with undo/redo support: prefer store data,
  // fallback to mock outline only when mocks are explicitly enabled (VITE_ENABLE_MOCKS=true)
  // useMemo avoids recreating the mock outline on every render
  const initialSections = useMemo(
    () => storeSections.length > 0
      ? storeSections
      : import.meta.env.VITE_ENABLE_MOCKS === 'true'
        ? createMockOutline()
        : [],
    [] // eslint-disable-line react-hooks/exhaustive-deps -- only compute on mount
  )
  const {
    state: sections,
    setState: setSections,
    undo, redo, canUndo, canRedo,
  } = useUndoRedo<Section[]>(initialSections)

  // Sync sections to store when they change (skip initial mount to avoid echoing back)
  const isInitialMount = useRef(true)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }
    setSectionsToStore(sections)
  }, [sections, setSectionsToStore])

  // Arc collapsed state
  const [arcCollapsed, setArcCollapsed] = useState(false)

  // Outline generation state (for SSE streaming when sections are empty)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateProgress, setGenerateProgress] = useState('')

  // Drag & drop (slides)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  // Drag & drop (sections)
  const [dragOverSectionId, setDragOverSectionId] = useState<string | null>(null)
  const [draggingSectionId, setDraggingSectionId] = useState<string | null>(null)

  // Delete confirm dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ sectionId: string; slideId: string; title: string } | null>(null)
  const [deleteSectionDialogOpen, setDeleteSectionDialogOpen] = useState(false)
  const [pendingSectionDelete, setPendingSectionDelete] = useState<{ sectionId: string; title: string } | null>(null)

  /* ---- Scroll to section from arc click ---- */
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const scrollToSection = (sectionId: string) => {
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, expanded: true } : s
    ))
    requestAnimationFrame(() => {
      sectionRefs.current[sectionId]?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    })
  }

  /* ---- Auto-generate outline on mount if empty but has summary data ---- */
  const generateOutline = async () => {
    if (!storeProject?.summaryData?.theme) return
    setIsGenerating(true)
    setGenerateProgress('正在规划大纲结构...')
    let streamFailed = false

    try {
      const result = await apiStream<OutlineGenerateRes>(
        EP_OUTLINE_GENERATE_STREAM,
        {
          summaryData: storeProject.summaryData,
          style: storeProject.summaryData.style,
        },
        {
          onProgress: (message) => {
            setGenerateProgress(message)
          },
        },
        300_000,
      )

      setSections(result.sections)
    } catch (err) {
      console.warn('Outline streaming failed in OutlinePage, falling back:', err)
      streamFailed = true
    }

    if (streamFailed) {
      try {
        const res = await apiPost<OutlineGenerateRes>(EP_OUTLINE_GENERATE, {
          summaryData: storeProject.summaryData,
          style: storeProject.summaryData.style,
        })
        if (res.ok) {
          setSections(res.data.sections)
        } else {
          toast({ type: 'error', title: '大纲生成失败', description: '服务返回错误，请重试' })
        }
      } catch (err) {
        console.error('Outline generation failed:', err)
        toast({ type: 'error', title: '大纲生成失败，请重试' })
      }
    }

    setIsGenerating(false)
    setGenerateProgress('')
  }

  useEffect(() => {
    if (!storeProject) {
      createProject('blank')
      setStatus('outline')
    } else if (sections.length === 0 && storeProject.summaryData?.theme && !isGenerating) {
      generateOutline()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /* ---- Section add ---- */
  const addSection = () => {
    const newSection: Section = {
      id: uid('sec'),
      title: '新章节',
      expanded: true,
      slides: [{
        id: uid('sl'),
        title: '新增幻灯片',
        type: 'content',
        points: ['要点一'],
        notes: '',
        duration: 30,
      }],
    }
    setSections(prev => [...prev, newSection])
    toast({ type: 'info', title: '已添加新章节' })
  }

  // Stable ref so useCallback closures always see latest sections
  const sectionsRef = useRef(sections)
  sectionsRef.current = sections

  /* ---- Delete slide ---- */
  const requestDeleteSlide = useCallback((sectionId: string, slideId: string) => {
    const section = sectionsRef.current.find(s => s.id === sectionId)
    const slide = section?.slides.find(sl => sl.id === slideId)
    if (!slide) return
    setPendingDelete({ sectionId, slideId, title: slide.title })
    setDeleteDialogOpen(true)
  }, [])

  const confirmDeleteSlide = () => {
    if (!pendingDelete) return
    setSections(prev =>
      prev.map(s =>
        s.id === pendingDelete.sectionId
          ? { ...s, slides: s.slides.filter(sl => sl.id !== pendingDelete.slideId) }
          : s,
      ),
    )
    toast({ type: 'success', title: '幻灯片已删除', description: pendingDelete.title })
    setPendingDelete(null)
  }

  /* ---- Delete section ---- */
  const requestDeleteSection = useCallback((sectionId: string) => {
    const section = sectionsRef.current.find(s => s.id === sectionId)
    if (!section) return
    setPendingSectionDelete({ sectionId, title: section.title })
    setDeleteSectionDialogOpen(true)
  }, [])

  const confirmDeleteSection = () => {
    if (!pendingSectionDelete) return
    setSections(prev => prev.filter(s => s.id !== pendingSectionDelete.sectionId))
    toast({ type: 'success', title: '章节已删除', description: `"${pendingSectionDelete.title}" 及其所有幻灯片` })
    setPendingSectionDelete(null)
  }

  const handleGeneratePPT = () => {
    // Sections are synced to store via useEffect watching `sections`
    setStatus('preview')
    navigate('/preview')
  }

  /* ---- AI Refine ---- */
  const [showRefineDialog, setShowRefineDialog] = useState(false)
  const [refineInstruction, setRefineInstruction] = useState('')
  const [isRefining, setIsRefining] = useState(false)

  const handleRefine = async () => {
    const instruction = refineInstruction.trim()
    if (!instruction) return
    setIsRefining(true)
    try {
      const res = await apiPost<OutlineRefineRes>(EP_OUTLINE_REFINE, {
        sections,
        instruction,
      })
      if (res.ok) {
        setSections(res.data.sections)
        setShowRefineDialog(false)
        setRefineInstruction('')
        toast({
          type: 'success',
          title: 'AI 优化完成',
          description: res.data.changesSummary || '大纲已更新，可通过 Ctrl+Z 撤销',
        })
      } else {
        toast({
          type: 'error',
          title: '优化失败',
          description: res.error?.message || '请稍后再试',
        })
      }
    } catch {
      toast({ type: 'error', title: '优化失败', description: '网络错误，请稍后再试' })
    } finally {
      setIsRefining(false)
    }
  }

  /* ---- AI Edit ---- */
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editInstruction, setEditInstruction] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editPreview, setEditPreview] = useState<{ interpretation: string; changes: string[]; sections: Section[] } | null>(null)

  const handleEditSubmit = async () => {
    const instruction = editInstruction.trim()
    if (!instruction) return
    setIsEditing(true)
    try {
      const res = await apiPost<OutlineEditRes>(EP_OUTLINE_EDIT, {
        sections,
        editInstruction: instruction,
      })
      if (res.ok) {
        setEditPreview({
          interpretation: res.data.interpretation,
          changes: res.data.changes,
          sections: res.data.sections,
        })
      } else {
        toast({
          type: 'error',
          title: '解析失败',
          description: res.error?.message || '请稍后再试',
        })
      }
    } catch {
      toast({ type: 'error', title: '解析失败', description: '网络错误，请稍后再试' })
    } finally {
      setIsEditing(false)
    }
  }

  const handleEditConfirm = () => {
    if (!editPreview) return
    setSections(editPreview.sections)
    setShowEditDialog(false)
    setEditInstruction('')
    setEditPreview(null)
    toast({
      type: 'success',
      title: '编辑已应用',
      description: editPreview.changes.join('；') || '大纲已更新，可通过 Ctrl+Z 撤销',
    })
  }

  const handleEditCancel = () => {
    setShowEditDialog(false)
    setEditInstruction('')
    setEditPreview(null)
  }

  /* ========== RENDER ========== */
  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Navbar />

      {/* Sub-header */}
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={() => navigate(-1)} className="gap-1.5">
              <ArrowLeft className="w-4 h-4" />
              返回上一步
            </Button>
            <div className="w-px h-5 bg-border" />
            <div>
              <h2 className="text-sm font-semibold text-foreground">故事线编排</h2>
              <p className="text-micro text-muted-foreground">用叙事弧线组织你的演示结构，让表达更有说服力</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Undo / Redo */}
            <div className="flex items-center gap-1 mr-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={undo}
                disabled={!canUndo}
                className="h-8 w-8"
                title="撤销 (Ctrl+Z)"
              >
                <Undo2 className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={redo}
                disabled={!canRedo}
                className="h-8 w-8"
                title="重做 (Ctrl+Y)"
              >
                <Redo2 className="w-4 h-4" />
              </Button>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowRefineDialog(true)}
              className="gap-1.5"
              disabled={isRefining}
            >
              <Wand2 className="w-4 h-4" />
              AI 优化
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowEditDialog(true)}
              className="gap-1.5"
              disabled={isEditing}
            >
              <Pencil className="w-4 h-4" />
              AI 编辑
            </Button>
            <Button variant="premium" size="default" onClick={handleGeneratePPT} className="gap-2">
            <Sparkles className="w-4 h-4" />
            生成 PPT
            <ArrowRight className="w-4 h-4" />
          </Button>
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="flex-1 overflow-hidden flex relative">
        {/* Main storyline */}
        <main className="flex-1 overflow-y-auto pb-24">
          {/* ===== Sticky Story Arc (collapsible) ===== */}
          <StoryArc
            sections={sections}
            collapsed={arcCollapsed}
            onToggleCollapse={() => setArcCollapsed(v => !v)}
            onAddSection={addSection}
            onScrollToSection={scrollToSection}
          />

          {/* ===== Scrollable content below sticky arc ===== */}
          <div className="px-6 pt-6">
            <div className="max-w-3xl mx-auto">
              {isGenerating && sections.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-24 text-center animate-fade-in">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
                    <Sparkles className="w-7 h-7 text-primary animate-pulse" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground mb-1.5">
                    {generateProgress || '正在生成大纲...'}
                  </h3>
                  <p className="text-caption text-muted-foreground max-w-xs">
                    AI 正在根据你的描述构建演示结构，请稍候...
                  </p>
                </div>
              ) : (
                <SectionTimeline
                  sections={sections}
                  setSections={setSections}
                  dragOverId={dragOverId}
                  setDragOverId={setDragOverId}
                  dragOverSectionId={dragOverSectionId}
                  setDragOverSectionId={setDragOverSectionId}
                  draggingSectionId={draggingSectionId}
                  setDraggingSectionId={setDraggingSectionId}
                  sectionRefs={sectionRefs}
                  onRequestDeleteSlide={requestDeleteSlide}
                  onRequestDeleteSection={requestDeleteSection}
                  onAddSection={addSection}
                />
              )}
            </div>
          </div>
        </main>

        {/* Floating Generate CTA */}
        {sections.length > 0 && (
          <div className="absolute bottom-0 left-0 right-0 xl:right-72 flex justify-center pb-5 pointer-events-none z-20">
            <button
              onClick={handleGeneratePPT}
              className="pointer-events-auto group flex items-center gap-3 px-8 py-3.5 rounded-2xl bg-gradient-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 hover:brightness-110 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              <span className="text-sm">生成 PPT</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        )}

        {/* Right panel - Story Guide */}
        <StoryGuidePanel
          sections={sections}
          onScrollToSection={scrollToSection}
        />
      </div>

      {/* Delete slide dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setPendingDelete(null) }}
        onConfirm={confirmDeleteSlide}
        title="删除幻灯片"
        description={`确定要删除「${pendingDelete?.title}」吗？删除后可通过撤销 (Ctrl+Z) 恢复。`}
        confirmLabel="删除"
        variant="danger"
        icon={
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
        }
      />

      {/* Delete section dialog */}
      <ConfirmDialog
        open={deleteSectionDialogOpen}
        onClose={() => { setDeleteSectionDialogOpen(false); setPendingSectionDelete(null) }}
        onConfirm={confirmDeleteSection}
        title="删除整个章节"
        description={`确定要删除「${pendingSectionDelete?.title}」章节吗？该章节下的所有幻灯片都将被删除，删除后可通过撤销 (Ctrl+Z) 恢复。`}
        confirmLabel="删除章节"
        variant="danger"
        icon={
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
        }
      />

      {/* AI Refine Dialog */}
      {showRefineDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in" onClick={() => !isRefining && setShowRefineDialog(false)} />
          <div className="relative bg-card border border-border rounded-2xl shadow-xl max-w-md w-full mx-4 animate-scale-in">
            <div className="flex items-center justify-between px-6 pt-6 pb-3">
              <div className="flex items-center gap-2">
                <Wand2 className="w-5 h-5 text-primary" />
                <h3 className="text-subheading text-foreground">AI 优化大纲</h3>
              </div>
              <button
                onClick={() => !isRefining && setShowRefineDialog(false)}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                disabled={isRefining}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="px-6 pb-4">
              <p className="text-caption text-muted-foreground mb-3">
                描述你想要的优化方向，AI 会智能调整大纲内容。优化后可通过 Ctrl+Z 撤销。
              </p>
              <textarea
                value={refineInstruction}
                onChange={e => setRefineInstruction(e.target.value)}
                placeholder="例如：第三章多加数据分析内容、增加一个总结章节、将内容精简到 8 页以内..."
                className="w-full h-28 px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                disabled={isRefining}
                onKeyDown={e => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault()
                    handleRefine()
                  }
                }}
                autoFocus
              />
              <p className="text-micro text-muted-foreground mt-1.5">Ctrl+Enter 快速提交</p>
            </div>
            <div className="flex items-center gap-3 px-6 pb-6">
              <Button variant="outline" className="flex-1" onClick={() => setShowRefineDialog(false)} disabled={isRefining}>
                取消
              </Button>
              <Button
                variant="premium"
                className="flex-1 gap-2"
                onClick={handleRefine}
                disabled={isRefining || !refineInstruction.trim()}
              >
                {isRefining ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    优化中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    开始优化
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* AI Edit Dialog */}
      {showEditDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in" onClick={() => !isEditing && handleEditCancel()} />
          <div className="relative bg-card border border-border rounded-2xl shadow-xl max-w-md w-full mx-4 animate-scale-in">
            <div className="flex items-center justify-between px-6 pt-6 pb-3">
              <div className="flex items-center gap-2">
                <Pencil className="w-5 h-5 text-primary" />
                <h3 className="text-subheading text-foreground">
                  {editPreview ? '确认修改' : 'AI 编辑大纲'}
                </h3>
              </div>
              <button
                onClick={() => !isEditing && handleEditCancel()}
                className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                disabled={isEditing}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!editPreview ? (
              <>
                <div className="px-6 pb-4">
                  <p className="text-caption text-muted-foreground mb-3">
                    描述你想要的具体修改，支持增删页面、修改内容、调整类型等。修改后可通过 Ctrl+Z 撤销。
                  </p>
                  <textarea
                    value={editInstruction}
                    onChange={e => setEditInstruction(e.target.value)}
                    placeholder="例如：把第3页改成图表页展示销售数据、删除第5页、在第一章后面加一页..."
                    className="w-full h-28 px-3 py-2.5 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground/50 resize-none focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
                    disabled={isEditing}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                        e.preventDefault()
                        handleEditSubmit()
                      }
                    }}
                    autoFocus
                  />
                  <p className="text-micro text-muted-foreground mt-1.5">Ctrl+Enter 快速提交</p>
                </div>
                <div className="flex items-center gap-3 px-6 pb-6">
                  <Button variant="outline" className="flex-1" onClick={handleEditCancel} disabled={isEditing}>
                    取消
                  </Button>
                  <Button
                    variant="premium"
                    className="flex-1 gap-2"
                    onClick={handleEditSubmit}
                    disabled={isEditing || !editInstruction.trim()}
                  >
                    {isEditing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        解析中...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        解析指令
                      </>
                    )}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="px-6 pb-4 space-y-3">
                  <div className="rounded-xl bg-secondary/50 px-3 py-2.5">
                    <p className="text-micro text-muted-foreground mb-0.5">理解</p>
                    <p className="text-sm text-foreground">{editPreview.interpretation}</p>
                  </div>
                  <div>
                    <p className="text-micro text-muted-foreground mb-1.5">变更内容</p>
                    <ul className="space-y-1.5">
                      {editPreview.changes.map((change, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-foreground">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          <span>{change}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="flex items-center gap-3 px-6 pb-6">
                  <Button variant="outline" className="flex-1" onClick={() => setEditPreview(null)}>
                    重新输入
                  </Button>
                  <Button
                    variant="premium"
                    className="flex-1 gap-2"
                    onClick={handleEditConfirm}
                  >
                    <Sparkles className="w-4 h-4" />
                    应用修改
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
