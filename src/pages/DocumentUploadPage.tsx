import { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { loadTemplates, getDefaultTemplate } from '@/lib/store'
import { consumeFiles } from '@/lib/file-transfer'
import { apiUpload, apiPost } from '@/api/client'
import { EP_DOC_ANALYZE, EP_DOC_TO_OUTLINE } from '@/api/endpoints'
import type { DocumentAnalyzeRes, DocumentToOutlineRes } from '@/api/types'
import { useProjectStore } from '@/lib/project-store'
import type { PPTTemplate } from '@/lib/types'
import {
  ArrowLeft, Upload, FileText, X, Check, ArrowRight,
  Sparkles, Users, Clock, Target, MessageSquare,
  FileSearch, Brain, LayoutList, CheckCircle2, Palette
} from 'lucide-react'

/* ---------- types ---------- */
interface UploadedFile {
  name: string
  size: string
  type: string
}

type PageStep = 'upload' | 'analyzing' | 'config'
type AnalysisPhase = 'reading' | 'extracting' | 'structuring' | 'done'

const ANALYSIS_PHASES: { key: AnalysisPhase; label: string; icon: typeof FileSearch; duration: number }[] = [
  { key: 'reading', label: '读取文档内容', icon: FileSearch, duration: 800 },
  { key: 'extracting', label: '提取关键信息与数据', icon: Brain, duration: 1200 },
  { key: 'structuring', label: '梳理逻辑结构', icon: LayoutList, duration: 1000 },
  { key: 'done', label: '分析完成', icon: CheckCircle2, duration: 500 },
]

/* ========== COMPONENT ========== */
export function DocumentUploadPage() {
  const navigate = useNavigate()
  const { toast } = useToast()

  /* ---- Zustand store ---- */
  const createProject = useProjectStore(s => s.createProject)
  const setSections = useProjectStore(s => s.setSections)
  const setSummaryData = useProjectStore(s => s.setSummaryData)
  const setProjectStatus = useProjectStore(s => s.setStatus)
  const setProjectName = useProjectStore(s => s.setName)

  const [step, setStep] = useState<PageStep>('upload')
  const [files, setFiles] = useState<UploadedFile[]>([])
  const rawFilesRef = useRef<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [analysisPhase, setAnalysisPhase] = useState<AnalysisPhase>('reading')
  const [analysisProgress, setAnalysisProgress] = useState(0)
  const [analysisResult, setAnalysisResult] = useState<DocumentAnalyzeRes | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [config, setConfig] = useState({
    theme: '',
    audience: '',
    duration: '15',
    keyPoints: '',
    style: 'formal',
    templateId: '',
  })
  const [templates, setTemplates] = useState<PPTTemplate[]>([])
  useEffect(() => {
    const tpls = loadTemplates()
    setTemplates(tpls)
    const defaultTpl = getDefaultTemplate()
    if (defaultTpl) {
      setConfig(prev => ({ ...prev, templateId: defaultTpl.id }))
    }
  }, [])
  // Consume files stashed by HomePage (drag-drop / file-select)
  useEffect(() => {
    const stashed = consumeFiles()
    if (stashed.length === 0) return
    const valid = stashed.filter(f => /\.(docx?|pdf|txt|md)$/i.test(f.name))
    const incoming = valid.map(f => ({
        name: f.name,
        size: f.size >= 1024 * 1024
          ? `${(f.size / 1024 / 1024).toFixed(1)} MB`
          : `${(f.size / 1024).toFixed(1)} KB`,
        type: f.name.split('.').pop()?.toUpperCase() || 'FILE',
      }))
    if (incoming.length > 0) {
      setFiles(incoming)
      rawFilesRef.current = valid
      toast({ type: 'success', title: `已添加 ${incoming.length} 个文件` })
    } else {
      toast({ type: 'warning', title: '不支持的文件格式', description: '请上传 .docx / .pdf / .txt / .md 文件' })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [extractedSummary, setExtractedSummary] = useState<string[]>([])
  const analysisTimers = useRef<ReturnType<typeof setTimeout>[]>([])
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      analysisTimers.current.forEach(t => clearTimeout(t))
      if (progressTimerRef.current) clearInterval(progressTimerRef.current)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const allDropped = Array.from(e.dataTransfer.files)
    const valid = allDropped.filter(f => /\.(docx?|pdf|txt|md)$/i.test(f.name))
    if (valid.length === 0) {
      toast({ type: 'warning', title: '不支持的文件格式', description: '请上传 .docx / .pdf / .txt / .md 文件' })
      return
    }
    const droppedMeta = valid.map(f => ({
      name: f.name,
      size: f.size >= 1024 * 1024
        ? `${(f.size / 1024 / 1024).toFixed(1)} MB`
        : `${(f.size / 1024).toFixed(1)} KB`,
      type: f.name.split('.').pop()?.toUpperCase() || 'FILE',
    }))
    setFiles(prev => [...prev, ...droppedMeta])
    rawFilesRef.current = [...rawFilesRef.current, ...valid]
    toast({ type: 'success', title: `已添加 ${valid.length} 个文件` })
  }, [toast])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return
    const rawArr = Array.from(e.target.files).filter(f => /\.(docx?|pdf|txt|md)$/i.test(f.name))
    if (rawArr.length === 0) {
      toast({ type: 'warning', title: '不支持的文件格式', description: '请上传 .docx / .pdf / .txt / .md 文件' })
      e.target.value = ''
      return
    }
    const selected = rawArr.map(f => ({
      name: f.name,
      size: f.size >= 1024 * 1024
        ? `${(f.size / 1024 / 1024).toFixed(1)} MB`
        : `${(f.size / 1024).toFixed(1)} KB`,
      type: f.name.split('.').pop()?.toUpperCase() || 'FILE',
    }))
    setFiles(prev => [...prev, ...selected])
    rawFilesRef.current = [...rawFilesRef.current, ...rawArr]
    toast({ type: 'success', title: `已添加 ${selected.length} 个文件` })
    e.target.value = ''
  }, [toast])

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
    rawFilesRef.current = rawFilesRef.current.filter((_, i) => i !== index)
    toast({ type: 'info', title: '已移除文件' })
  }

  /* Multi-phase analysis via EP_DOC_ANALYZE */
  const handleAnalyze = async () => {
    if (isAnalyzing) return

    // Clear any previous timers
    analysisTimers.current.forEach(t => clearTimeout(t))
    analysisTimers.current = []

    setIsAnalyzing(true)
    setStep('analyzing')
    setAnalysisPhase('reading')
    setAnalysisProgress(0)

    // Create project in store only if one doesn't exist yet
    if (!useProjectStore.getState().project) {
      createProject('document')
    }

    const advancePhase = (phase: AnalysisPhase, progress: number) =>
      new Promise<void>(resolve => {
        setAnalysisPhase(phase)
        setAnalysisProgress(progress)
        setTimeout(resolve, 400)
      })

    try {
      await advancePhase('reading', 15)

      // Start a slow progress timer while waiting for LLM response
      progressTimerRef.current = setInterval(() => {
        setAnalysisProgress(prev => Math.min(prev + 5, 85))
      }, 5000)

      const res = await apiUpload<DocumentAnalyzeRes>(
        EP_DOC_ANALYZE,
        rawFilesRef.current[0],
        undefined,     // meta
        'file',        // fieldName
        300_000,       // 5 minutes timeout for LLM analysis
      )

      if (progressTimerRef.current) {
        clearInterval(progressTimerRef.current)
        progressTimerRef.current = null
      }

      // Quickly advance to completion
      await advancePhase('extracting', 50)
      await advancePhase('structuring', 80)
      await advancePhase('done', 100)

      if (res.ok) {
        setAnalysisResult(res.data)
        setExtractedSummary(res.data.summary ?? [])
        setConfig(prev => ({
          ...prev,
          theme: files[0]?.name.replace(/\.\w+$/, '') || '基于文档的智能分析报告',
          keyPoints: res.data.keyPoints?.join('、') || '',
        }))
        setStep('config')
        toast({ type: 'success', title: '文档分析完成', description: '已提取关键信息，请确认汇报参数' })
      } else {
        toast({ type: 'error', title: '文档分析失败', description: '服务返回错误，请重试' })
        setStep('upload')
      }
    } catch (err) {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current)
      console.error('Document analysis failed:', err)
      toast({ type: 'error', title: '文档分析失败，请重试' })
      setStep('upload')
    } finally {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current)
      setIsAnalyzing(false)
    }
  }

  const configValid = config.theme.trim() && config.audience

  const handleGenerate = async () => {
    if (!configValid) {
      toast({ type: 'warning', title: '请完善必填项', description: '汇报主题和汇报对象为必填' })
      return
    }

    if (!analysisResult) {
      toast({ type: 'error', title: '文档分析未完成', description: '请先完成文档分析' })
      return
    }

    setIsGenerating(true)
    try {
      const res = await apiPost<DocumentToOutlineRes>(EP_DOC_TO_OUTLINE, {
        analysis: analysisResult,
        config: {
          audience: config.audience,
          duration: config.duration,
          style: config.style,
          templateId: config.templateId,
        },
      }, 300_000) // 5 minutes timeout for LLM outline generation

      if (res.ok) {
        setSections(res.data.sections)
        if (res.data.summaryData) setSummaryData(res.data.summaryData)
        // Persist templateId into project store for cross-page flow
        if (config.templateId) {
          useProjectStore.getState().mergeSummaryData({ templateId: config.templateId })
        }
        setProjectName(config.theme)
        setProjectStatus('outline')
        navigate('/outline')
      } else {
        toast({ type: 'error', title: '大纲生成失败', description: '服务返回错误，请重试' })
      }
    } catch (err) {
      console.error('Outline generation failed:', err)
      toast({ type: 'error', title: '大纲生成失败，请重试' })
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      {/* Top bar */}
      <div className="pt-16 border-b border-border shrink-0">
        <div className="container mx-auto px-6 py-3 flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4" />
            返回
          </Button>
          <div className="w-px h-5 bg-border" />
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-foreground">文档驱动生成</h2>
            <p className="text-micro text-muted-foreground">上传文档 → AI 分析 → 配置参数 → 生成 PPT</p>
          </div>
          {/* Step indicator */}
          <div className="hidden sm:flex items-center gap-2">
            {['上传', '分析', '配置'].map((s, i) => {
              const stepIdx = ['upload', 'analyzing', 'config'].indexOf(step)
              const done = i < stepIdx
              const current = i === stepIdx
              return (
                <div key={s} className="flex items-center gap-2">
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center text-micro font-medium transition-all",
                    done && "bg-gradient-primary text-primary-foreground",
                    current && "bg-primary/10 text-primary border border-primary",
                    !done && !current && "bg-secondary text-muted-foreground"
                  )}>
                    {done ? <Check className="w-3 h-3" /> : i + 1}
                  </div>
                  <span className={cn("text-micro hidden md:inline", current ? "text-foreground" : "text-muted-foreground")}>{s}</span>
                  {i < 2 && <div className={cn("w-6 h-px", done ? "bg-primary" : "bg-border")} />}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Main */}
      <main className="flex-1 container mx-auto px-6 py-10 max-w-3xl">
        {/* === UPLOAD === */}
        {step === 'upload' && (
          <div className="space-y-6 animate-slide-up">
            <div className="text-center">
              <h1 className="text-heading text-foreground mb-2">上传你的工作文档</h1>
              <p className="text-body text-muted-foreground">支持 Word、PDF、Markdown、纯文本格式，可上传多个文件</p>
            </div>

            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              aria-label="拖拽文件到此处上传，或按回车选择文件"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); document.getElementById('file-input')?.click() } }}
              className={cn(
                "border-2 border-dashed rounded-2xl p-10 text-center transition-all duration-300 cursor-pointer",
                isDragging ? "border-primary bg-primary/5 scale-[1.01]" : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => document.getElementById('file-input')?.click()}
            >
              <input id="file-input" type="file" multiple accept=".doc,.docx,.pdf,.txt,.md" onChange={handleFileSelect} className="hidden" aria-label="选择文件上传" />
              <Upload className={cn("w-10 h-10 mx-auto mb-3 transition-colors", isDragging ? "text-primary" : "text-muted-foreground")} />
              <p className="text-sm font-medium text-foreground mb-1">拖拽文件到此处，或点击选择</p>
              <p className="text-caption text-muted-foreground">.docx / .pdf / .txt / .md（单文件最大 20MB）</p>
            </div>

            {/* File list */}
            {files.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-foreground">已选文件（{files.length}）</h3>
                  <button onClick={() => { setFiles([]); rawFilesRef.current = []; toast({ type: 'info', title: '已清空全部文件' }) }} className="text-micro text-muted-foreground hover:text-destructive transition-colors cursor-pointer">
                    清空全部
                  </button>
                </div>
                {files.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-xl border border-border bg-card group">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-gradient-document flex items-center justify-center">
                        <FileText className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">{file.name}</p>
                        <p className="text-micro text-muted-foreground">{file.size} · {file.type}</p>
                      </div>
                    </div>
                    <button onClick={() => removeFile(index)} className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-destructive/10 transition-all text-muted-foreground hover:text-destructive cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <Button variant="premium" size="lg" onClick={handleAnalyze} disabled={isAnalyzing} className="w-full mt-4 gap-2">
                  <Sparkles className="w-4 h-4" />
                  开始 AI 分析
                </Button>
              </div>
            )}
          </div>
        )}

        {/* === ANALYZING (multi-step progress) === */}
        {step === 'analyzing' && (
          <div className="flex flex-col items-center py-16 animate-slide-up">
            <div className="w-14 h-14 rounded-2xl bg-gradient-primary flex items-center justify-center mb-6 animate-glow-pulse">
              <Sparkles className="w-7 h-7 text-primary-foreground" />
            </div>
            <h2 className="text-heading text-foreground mb-2">AI 正在分析文档</h2>
            <p className="text-body text-muted-foreground mb-8">
              {analysisPhase === 'reading' ? 'AI 正在深度分析文档内容...' : analysisPhase === 'extracting' ? '正在提取关键信息与数据...' : analysisPhase === 'structuring' ? '正在梳理逻辑结构...' : '分析完成！'}
            </p>

            {/* Progress bar */}
            <div className="w-full max-w-md mb-8">
              <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                <div className="h-full rounded-full bg-gradient-primary transition-all duration-500 ease-out" style={{ width: `${analysisProgress}%` }} />
              </div>
              <p className="text-micro text-muted-foreground mt-2 text-center">{analysisProgress}%</p>
            </div>

            {/* Phase steps */}
            <div className="w-full max-w-sm space-y-3">
              {ANALYSIS_PHASES.map((phase) => {
                const idx = ANALYSIS_PHASES.findIndex(p => p.key === phase.key)
                const currentIdx = ANALYSIS_PHASES.findIndex(p => p.key === analysisPhase)
                const done = idx < currentIdx
                const active = idx === currentIdx
                const Icon = phase.icon
                return (
                  <div key={phase.key} className={cn(
                    "flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-300",
                    active && "bg-primary/10 border border-primary/20",
                    done && "opacity-60",
                    !active && !done && "opacity-30"
                  )}>
                    <div className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center",
                      done ? "bg-primary/20 text-primary" : active ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                    )}>
                      {done ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                    </div>
                    <span className={cn("text-sm", active ? "text-foreground font-medium" : "text-muted-foreground")}>
                      {phase.label}
                    </span>
                    {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary animate-bounce" />}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* === CONFIG === */}
        {step === 'config' && (
          <div className="space-y-8 animate-slide-up">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-micro font-medium mb-3">
                <Check className="w-3.5 h-3.5" />
                文档分析完成
              </div>
              <h1 className="text-heading text-foreground mb-2">确认汇报参数</h1>
              <p className="text-body text-muted-foreground">AI 已建议以下参数，你可以修改调整</p>
            </div>

            {/* Extracted summary */}
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2">
              <p className="text-sm font-medium text-foreground flex items-center gap-2">
                <Brain className="w-4 h-4 text-primary" />
                AI 文档摘要
              </p>
              <ul className="space-y-1.5">
                {extractedSummary.map((s, i) => (
                  <li key={i} className="text-caption text-muted-foreground flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-5 max-w-xl mx-auto">
              {/* Theme */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  汇报主题 <span className="text-destructive">*</span>
                </label>
                <input
                  value={config.theme}
                  onChange={(e) => setConfig(prev => ({ ...prev, theme: e.target.value }))}
                  className={cn(
                    "w-full h-11 px-4 rounded-xl text-sm bg-secondary text-foreground border outline-none transition-all",
                    !config.theme.trim() ? "border-destructive/30 focus:border-destructive" : "border-border focus:border-primary focus:ring-1 focus:ring-primary/20"
                  )}
                />
                {!config.theme.trim() && <p className="text-micro text-destructive">请输入汇报主题</p>}
              </div>

              {/* Audience */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  汇报对象 <span className="text-destructive">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['公司高层', '部门领导', '团队成员', '外部客户'].map((opt) => (
                    <button key={opt} onClick={() => setConfig(prev => ({ ...prev, audience: opt }))}
                      className={cn(
                        "h-10 rounded-xl text-sm border transition-all duration-200 cursor-pointer",
                        config.audience === opt ? "border-primary bg-primary/10 text-primary font-medium" : "border-border bg-card text-card-foreground hover:border-muted-foreground/30"
                      )}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  汇报时长
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {['5', '10', '15', '30'].map((d) => (
                    <button key={d} onClick={() => setConfig(prev => ({ ...prev, duration: d }))}
                      className={cn(
                        "h-10 rounded-xl text-sm border transition-all duration-200 cursor-pointer",
                        config.duration === d ? "border-primary bg-primary/10 text-primary font-medium" : "border-border bg-card text-card-foreground hover:border-muted-foreground/30"
                      )}>
                      {d} 分钟
                    </button>
                  ))}
                </div>
              </div>

              {/* Key Points */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  重点内容 <span className="text-micro text-muted-foreground font-normal">（选填）</span>
                </label>
                <textarea value={config.keyPoints} onChange={(e) => setConfig(prev => ({ ...prev, keyPoints: e.target.value }))} placeholder="描述你希望重点突出的内容..." rows={3}
                  className="w-full px-4 py-3 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all resize-none placeholder:text-muted-foreground" />
              </div>

              {/* Style */}
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                  <MessageSquare className="w-4 h-4 text-muted-foreground" />
                  演示风格
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'formal', label: '正式商务' },
                    { value: 'concise', label: '简洁精炼' },
                    { value: 'data-driven', label: '数据驱动' },
                    { value: 'narrative', label: '叙事故事型' },
                  ].map((opt) => (
                    <button key={opt.value} onClick={() => setConfig(prev => ({ ...prev, style: opt.value }))}
                      className={cn(
                        "h-10 rounded-xl text-sm border transition-all duration-200 cursor-pointer",
                        config.style === opt.value ? "border-primary bg-primary/10 text-primary font-medium" : "border-border bg-card text-card-foreground hover:border-muted-foreground/30"
                      )}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Company Template */}
              {templates.length > 0 && (
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Palette className="w-4 h-4 text-muted-foreground" />
                    公司模板风格 <span className="text-micro text-muted-foreground font-normal">（选填）</span>
                  </label>
                  <div className="space-y-1.5">
                    <button
                      onClick={() => setConfig(prev => ({ ...prev, templateId: '' }))}
                      className={cn(
                        "w-full h-10 rounded-xl text-sm border transition-all duration-200 cursor-pointer text-left px-4",
                        !config.templateId ? "border-primary bg-primary/10 text-primary font-medium" : "border-border bg-card text-card-foreground hover:border-muted-foreground/30"
                      )}
                    >
                      不使用模板，采用系统默认风格
                    </button>
                    {templates.map((tpl) => {
                      const pc = tpl.analysis.colors.find(c => c.usage === 'primary')?.hex || '#4472C4'
                      const accents = tpl.analysis.colors.filter(c => c.usage === 'accent').slice(0, 3)
                      return (
                        <button
                          key={tpl.id}
                          onClick={() => setConfig(prev => ({ ...prev, templateId: tpl.id }))}
                          className={cn(
                            "w-full flex items-center gap-3 h-10 rounded-xl text-sm border transition-all duration-200 cursor-pointer px-4",
                            config.templateId === tpl.id ? "border-primary bg-primary/10 text-primary font-medium" : "border-border bg-card text-card-foreground hover:border-muted-foreground/30"
                          )}
                        >
                          <div className="flex gap-1 shrink-0">
                            <div className="w-3.5 h-3.5 rounded border border-black/10" style={{ backgroundColor: pc }} />
                            {accents.map((c, i) => (
                              <div key={i} className="w-3.5 h-3.5 rounded border border-black/10" style={{ backgroundColor: c.hex }} />
                            ))}
                          </div>
                          <span className="truncate">{tpl.name}</span>
                          {tpl.isDefault && <span className="text-[9px] px-1.5 py-0.5 rounded bg-primary/10 text-primary ml-auto shrink-0">默认</span>}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <Button variant="premium" size="lg" onClick={handleGenerate} className={cn("w-full mt-4 gap-2", (!configValid || isGenerating || !analysisResult) && "opacity-60")} disabled={!configValid || isGenerating || !analysisResult}>
                {isGenerating ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    正在生成大纲...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    生成 PPT 大纲
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}