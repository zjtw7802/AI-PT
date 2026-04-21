import { useState, useCallback, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  ArrowLeft, Upload, FileText, X, Sparkles, Loader2,
  Check, AlertTriangle, Palette, LayoutList, ArrowRight,
  Eye, EyeOff, FileSearch, Brain, BarChart3, Wand2, CheckCircle2
} from 'lucide-react'

type PageStep = 'upload' | 'diagnosing' | 'report' | 'optimizing' | 'compare'

interface DiagnosticItem {
  category: string
  label: string
  score: number
  afterScore: number
  suggestions: string[]
}

/* ---------- diagnosis phases ---------- */
const DIAGNOSIS_PHASES = [
  { key: 'reading', label: '读取 PPT 内容与结构', icon: FileSearch, duration: 800 },
  { key: 'analyzing', label: '分析视觉样式一致性', icon: Eye, duration: 1000 },
  { key: 'evaluating', label: '评估内容逻辑与信息密度', icon: Brain, duration: 1200 },
  { key: 'scoring', label: '生成评分与改进建议', icon: BarChart3, duration: 800 },
  { key: 'done', label: '诊断完成', icon: CheckCircle2, duration: 400 },
]

/* ---------- optimization phases ---------- */
const OPTIMIZE_PHASES = [
  { key: 'style', label: '优化配色与字体排版', icon: Palette, duration: 1000 },
  { key: 'layout', label: '重构页面布局与层次', icon: LayoutList, duration: 1200 },
  { key: 'logic', label: '梳理内容逻辑与过渡', icon: Brain, duration: 1000 },
  { key: 'polish', label: '精细化视觉润色', icon: Wand2, duration: 800 },
  { key: 'done', label: '优化完成', icon: CheckCircle2, duration: 400 },
]

const MOCK_DIAGNOSTICS: DiagnosticItem[] = [
  {
    category: 'style', label: '配色方案', score: 45, afterScore: 88,
    suggestions: ['颜色过多（使用了7种），建议精简到3种主色', '背景与文字对比度不足'],
  },
  {
    category: 'style', label: '字体排版', score: 60, afterScore: 92,
    suggestions: ['标题层级不明显，建议增大标题字号', '正文行高偏小，阅读体验差'],
  },
  {
    category: 'style', label: '视觉一致性', score: 55, afterScore: 90,
    suggestions: ['各页布局风格不统一', '图标样式混用（线性与实心混用）'],
  },
  {
    category: 'logic', label: '逻辑连贯性', score: 70, afterScore: 85,
    suggestions: ['第3-5页之间缺乏过渡', '结论部分缺少数据支撑'],
  },
  {
    category: 'logic', label: '信息密度', score: 40, afterScore: 82,
    suggestions: ['第4页文字过多（超过200字），建议拆分', '多页只有标题无内容'],
  },
  {
    category: 'logic', label: '重点突出度', score: 55, afterScore: 87,
    suggestions: ['关键数据未用视觉强调', '缺少总结页归纳要点'],
  },
]

const ACCEPTED_TYPES = ['.pptx', '.ppt', '.html', '.pdf']
const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/* ========== COMPONENT ========== */
export function BeautifyPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [step, setStep] = useState<PageStep>('upload')
  const [file, setFile] = useState<{ name: string; size: string; rawSize: number } | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [optimizeMode, setOptimizeMode] = useState<'all' | 'style' | 'logic' | 'custom'>('all')
  const [showAfter, setShowAfter] = useState(false)

  // Phase-based progress
  const [diagnosisPhaseIndex, setDiagnosisPhaseIndex] = useState(0)
  const [diagnosisPhaseProgress, setDiagnosisPhaseProgress] = useState(0)
  const [optimizePhaseIndex, setOptimizePhaseIndex] = useState(0)
  const [optimizePhaseProgress, setOptimizePhaseProgress] = useState(0)

  // Animated score counters
  const [animatedScores, setAnimatedScores] = useState<Record<number, number>>({})
  const scoreTimersRef = useRef<ReturnType<typeof setInterval>[]>([])
  const phaseTimersRef = useRef<ReturnType<typeof setTimeout>[]>([])

  const overallScore = Math.round(
    MOCK_DIAGNOSTICS.reduce((acc, d) => acc + d.score, 0) / MOCK_DIAGNOSTICS.length
  )
  const overallAfterScore = Math.round(
    MOCK_DIAGNOSTICS.reduce((acc, d) => acc + d.afterScore, 0) / MOCK_DIAGNOSTICS.length
  )

  const validateFile = useCallback((f: File): boolean => {
    const ext = '.' + f.name.split('.').pop()?.toLowerCase()
    if (!ACCEPTED_TYPES.includes(ext)) {
      toast({ type: 'error', title: '文件格式不支持', description: `仅支持 ${ACCEPTED_TYPES.join(', ')} 格式` })
      return false
    }
    if (f.size > MAX_FILE_SIZE) {
      toast({ type: 'error', title: '文件过大', description: '文件大小不能超过 100MB' })
      return false
    }
    return true
  }, [toast])

  const setFileFromNative = useCallback((f: File) => {
    if (!validateFile(f)) return
    setFile({ name: f.name, size: formatFileSize(f.size), rawSize: f.size })
    toast({ type: 'success', title: '文件已添加', description: f.name })
  }, [validateFile, toast])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) setFileFromNative(f)
  }, [setFileFromNative])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) setFileFromNative(f)
    e.target.value = '' // allow re-select same file
  }, [setFileFromNative])

  const removeFile = useCallback(() => {
    const name = file?.name
    setFile(null)
    if (name) toast({ type: 'info', title: '已移除文件', description: name })
  }, [file, toast])

  /* ---- Diagnosis phase animation ---- */
  const handleDiagnose = () => {
    setStep('diagnosing')
    setDiagnosisPhaseIndex(0)
    setDiagnosisPhaseProgress(0)
  }

  useEffect(() => {
    if (step !== 'diagnosing') return
    if (diagnosisPhaseIndex >= DIAGNOSIS_PHASES.length) {
      const t = setTimeout(() => {
        setStep('report')
        toast({ type: 'success', title: '诊断完成', description: `综合评分 ${overallScore}/100` })
        // Animate score counters
        MOCK_DIAGNOSTICS.forEach((item, idx) => {
          const timer = setInterval(() => {
            setAnimatedScores(prev => {
              const current = prev[idx] ?? 0
              if (current >= item.score) {
                clearInterval(timer)
                return prev
              }
              return { ...prev, [idx]: Math.min(current + 2, item.score) }
            })
          }, 20)
          scoreTimersRef.current.push(timer)
        })
      }, 300)
      phaseTimersRef.current.push(t)
      return
    }

    const phase = DIAGNOSIS_PHASES[diagnosisPhaseIndex]
    const interval = 30
    const steps = phase.duration / interval

    let currentProgress = 0
    const timer = setInterval(() => {
      currentProgress++
      setDiagnosisPhaseProgress(Math.round((currentProgress / steps) * 100))
      if (currentProgress >= steps) {
        clearInterval(timer)
        const t2 = setTimeout(() => {
          setDiagnosisPhaseIndex(prev => prev + 1)
          setDiagnosisPhaseProgress(0)
        }, 200)
        phaseTimersRef.current.push(t2)
      }
    }, interval)

    return () => clearInterval(timer)
  }, [step, diagnosisPhaseIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Optimize phase animation ---- */
  const handleOptimize = () => {
    setStep('optimizing')
    setOptimizePhaseIndex(0)
    setOptimizePhaseProgress(0)
  }

  useEffect(() => {
    if (step !== 'optimizing') return
    if (optimizePhaseIndex >= OPTIMIZE_PHASES.length) {
      const t = setTimeout(() => {
        setStep('compare')
        toast({ type: 'success', title: '优化完成', description: `综合评分 ${overallScore} → ${overallAfterScore}` })
      }, 300)
      phaseTimersRef.current.push(t)
      return
    }

    const phase = OPTIMIZE_PHASES[optimizePhaseIndex]
    const interval = 30
    const steps = phase.duration / interval

    let currentProgress = 0
    const timer = setInterval(() => {
      currentProgress++
      setOptimizePhaseProgress(Math.round((currentProgress / steps) * 100))
      if (currentProgress >= steps) {
        clearInterval(timer)
        const t2 = setTimeout(() => {
          setOptimizePhaseIndex(prev => prev + 1)
          setOptimizePhaseProgress(0)
        }, 200)
        phaseTimersRef.current.push(t2)
      }
    }, interval)

    return () => clearInterval(timer)
  }, [step, optimizePhaseIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup score timers and phase timers
  useEffect(() => {
    return () => {
      scoreTimersRef.current.forEach(t => clearInterval(t))
      phaseTimersRef.current.forEach(t => clearTimeout(t))
    }
  }, [])

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-success'
    if (score >= 60) return 'text-warning'
    if (score >= 50) return 'text-warning'
    return 'text-destructive'
  }

  const getScoreBarColor = (score: number) => {
    if (score >= 80) return 'bg-success'
    if (score >= 60) return 'bg-warning'
    if (score >= 50) return 'bg-warning'
    return 'bg-destructive'
  }

  const currentStepIndex = step === 'upload' ? 0 : step === 'diagnosing' ? 1 : step === 'report' ? 2 : step === 'optimizing' ? 3 : 4
  const STEP_LABELS = ['上传 PPT', 'AI 诊断', '查看报告', '执行优化', '效果对比']

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      {/* Top bar */}
      <div className="pt-16 border-b border-border">
        <div className="container mx-auto px-6 py-4 flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/')}
            className="gap-1.5 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
            返回
          </Button>
          <div className="w-px h-5 bg-border" />
          <div className="flex-1">
            <h2 className="text-sm font-semibold text-foreground">PPT 美化升级</h2>
            <p className="text-micro text-muted-foreground">上传 PPT → AI 诊断 → 选择优化项 → 效果对比</p>
          </div>

          {/* Step indicator */}
          <div className="hidden sm:flex items-center gap-1.5">
            {STEP_LABELS.map((label, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <div className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-micro font-medium transition-all duration-300",
                  i < currentStepIndex && "bg-primary/10 text-primary",
                  i === currentStepIndex && "bg-primary text-primary-foreground",
                  i > currentStepIndex && "bg-secondary text-muted-foreground"
                )}>
                  {i < currentStepIndex ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <span className="w-3 h-3 flex items-center justify-center text-[9px]">{i + 1}</span>
                  )}
                  <span className="hidden md:inline">{label}</span>
                </div>
                {i < STEP_LABELS.length - 1 && (
                  <div className={cn(
                    "w-4 h-px transition-colors duration-300",
                    i < currentStepIndex ? "bg-primary" : "bg-border"
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <main className="flex-1 container mx-auto px-6 py-12 max-w-4xl">
        {/* ========== STEP: Upload ========== */}
        {step === 'upload' && (
          <div className="space-y-8 animate-slide-up max-w-2xl mx-auto">
            <div className="text-center">
              <h1 className="text-heading text-foreground mb-2">上传你的 PPT</h1>
              <p className="text-body text-muted-foreground">AI 将分析样式和内容逻辑，给出优化建议</p>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              role="button"
              tabIndex={0}
              aria-label="拖拽 PPT 文件到此处上传，或按回车选择文件"
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); document.getElementById('ppt-input')?.click() } }}
              className={cn(
                "border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer",
                isDragging
                  ? "border-[hsl(var(--accent-rose))] bg-[hsl(var(--accent-rose)/0.05)] scale-[1.02]"
                  : "border-border hover:border-muted-foreground/30"
              )}
              onClick={() => document.getElementById('ppt-input')?.click()}
            >
              <input
                id="ppt-input"
                type="file"
                accept=".pptx,.ppt,.html,.pdf"
                onChange={handleFileSelect}
                className="hidden"
                aria-label="选择 PPT 文件上传"
              />
              <Upload className={cn(
                "w-12 h-12 mx-auto mb-4 transition-colors",
                isDragging ? "text-[hsl(var(--accent-rose))]" : "text-muted-foreground"
              )} />
              <p className="text-body text-foreground font-medium mb-1">拖拽文件到此处，或点击选择</p>
              <p className="text-caption text-muted-foreground">支持 .pptx / .ppt / .html / .pdf 格式，最大 100MB</p>
            </div>

            {file && (
              <div className="space-y-4 animate-slide-up">
                <div className="flex items-center justify-between p-3 rounded-xl border border-border bg-card">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-beautify flex items-center justify-center">
                      <FileText className="w-5 h-5 text-primary-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">{file.name}</p>
                      <p className="text-micro text-muted-foreground">{file.size}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removeFile() }}
                    className="w-8 h-8 rounded-lg hover:bg-secondary flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <Button variant="premium" size="lg" onClick={handleDiagnose} className="w-full gap-2">
                  <Sparkles className="w-4 h-4" />
                  开始 AI 诊断
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ========== STEP: Diagnosing (multi-phase) ========== */}
        {step === 'diagnosing' && (
          <div className="max-w-lg mx-auto py-16 animate-slide-up">
            <div className="text-center mb-10">
              <div className="w-16 h-16 rounded-2xl bg-gradient-beautify flex items-center justify-center mx-auto mb-6 animate-glow-pulse">
                <Sparkles className="w-8 h-8 text-primary-foreground" />
              </div>
              <h2 className="text-heading text-foreground mb-2">AI 正在诊断</h2>
              <p className="text-body text-muted-foreground">深度分析 PPT 样式、逻辑与信息结构</p>
            </div>

            {/* Phase list */}
            <div className="space-y-3">
              {DIAGNOSIS_PHASES.map((phase, i) => {
                const Icon = phase.icon
                const isActive = i === diagnosisPhaseIndex
                const isDone = i < diagnosisPhaseIndex
                const isFuture = i > diagnosisPhaseIndex

                return (
                  <div
                    key={phase.key}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-xl border transition-all duration-300",
                      isActive && "border-primary/30 bg-primary/5",
                      isDone && "border-success/20 bg-success/5",
                      isFuture && "border-border bg-card opacity-50"
                    )}
                  >
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-300",
                      isDone && "bg-success/10 text-success",
                      isActive && "bg-primary/10 text-primary",
                      isFuture && "bg-secondary text-muted-foreground"
                    )}>
                      {isDone ? <Check className="w-4 h-4" /> : isActive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm font-medium transition-colors",
                        isDone && "text-success",
                        isActive && "text-foreground",
                        isFuture && "text-muted-foreground"
                      )}>{phase.label}</p>
                      {isActive && (
                        <div className="mt-2 w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className="h-full rounded-full bg-primary transition-all duration-100"
                            style={{ width: `${diagnosisPhaseProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    {isDone && (
                      <span className="text-micro text-success shrink-0">完成</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ========== STEP: Report ========== */}
        {step === 'report' && (
          <div className="space-y-8 animate-slide-up">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-micro font-medium mb-4">
                <Check className="w-3.5 h-3.5" />
                诊断完成
              </div>
              <h1 className="text-heading text-foreground mb-2">PPT 诊断报告</h1>

              {/* Overall score circle */}
              <div className="mt-6 inline-flex flex-col items-center">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  {/* Background ring */}
                  <svg className="absolute inset-0 w-28 h-28 -rotate-90" viewBox="0 0 112 112">
                    <circle cx="56" cy="56" r="48" fill="none" stroke="currentColor" strokeWidth="6" className="text-secondary" />
                    <circle
                      cx="56" cy="56" r="48" fill="none"
                      stroke={overallScore >= 70 ? 'hsl(142, 70%, 45%)' : overallScore >= 50 ? 'hsl(38, 92%, 50%)' : 'hsl(0, 84%, 60%)'}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={`${(overallScore / 100) * 301.6} 301.6`}
                      className="transition-all duration-1000"
                    />
                  </svg>
                  <div className={cn("text-display font-bold", getScoreColor(overallScore))}>
                    {overallScore}
                  </div>
                </div>
                <p className="text-caption text-muted-foreground mt-2">综合评分（满分 100）</p>
              </div>
            </div>

            {/* Category summary */}
            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto">
              {['style', 'logic'].map(cat => {
                const catItems = MOCK_DIAGNOSTICS.filter(d => d.category === cat)
                const catScore = Math.round(catItems.reduce((a, d) => a + d.score, 0) / catItems.length)
                return (
                  <div key={cat} className="text-center p-4 rounded-xl border border-border bg-card">
                    <div className="flex items-center justify-center gap-2 mb-2">
                      {cat === 'style' ? <Palette className="w-4 h-4 text-muted-foreground" /> : <LayoutList className="w-4 h-4 text-muted-foreground" />}
                      <span className="text-sm font-medium text-foreground">{cat === 'style' ? '视觉样式' : '内容逻辑'}</span>
                    </div>
                    <span className={cn("text-2xl font-bold", getScoreColor(catScore))}>{catScore}</span>
                  </div>
                )
              })}
            </div>

            {/* Diagnostics grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MOCK_DIAGNOSTICS.map((item, index) => {
                const displayScore = animatedScores[index] ?? 0
                return (
                  <div
                    key={index}
                    className="rounded-xl border border-border bg-card p-5 space-y-3 hover:shadow-md transition-shadow duration-200"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {item.category === 'style' ? (
                          <Palette className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <LayoutList className="w-4 h-4 text-muted-foreground" />
                        )}
                        <span className="text-sm font-medium text-foreground">{item.label}</span>
                        <span className="text-micro text-muted-foreground px-1.5 py-0.5 rounded bg-secondary">
                          {item.category === 'style' ? '样式' : '逻辑'}
                        </span>
                      </div>
                      <span className={cn("text-sm font-bold tabular-nums", getScoreColor(displayScore))}>
                        {displayScore}
                      </span>
                    </div>

                    {/* Score bar */}
                    <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-700", getScoreBarColor(displayScore))}
                        style={{ width: `${displayScore}%` }}
                      />
                    </div>

                    {/* Suggestions */}
                    <div className="space-y-1.5">
                      {item.suggestions.map((s, i) => (
                        <div key={i} className="flex items-start gap-2 text-caption text-muted-foreground">
                          <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0 text-warning" />
                          <span>{s}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Optimize mode selection */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">选择优化方式</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { value: 'all', label: '全面优化', desc: '样式 + 内容', badge: '推荐' },
                  { value: 'style', label: '仅样式', desc: '保留内容逻辑' },
                  { value: 'logic', label: '仅逻辑', desc: '保留视觉样式' },
                  { value: 'custom', label: '自定义', desc: '手动选择项' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setOptimizeMode(opt.value as typeof optimizeMode)}
                    className={cn(
                      "relative p-4 rounded-xl border text-left transition-all duration-200 cursor-pointer",
                      optimizeMode === opt.value
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-border bg-card hover:border-muted-foreground/30"
                    )}
                  >
                    {'badge' in opt && opt.badge && (
                      <span className="absolute -top-2 right-3 text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                        {opt.badge}
                      </span>
                    )}
                    <p className={cn(
                      "text-sm font-medium",
                      optimizeMode === opt.value ? "text-primary" : "text-foreground"
                    )}>{opt.label}</p>
                    <p className="text-micro text-muted-foreground mt-0.5">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <Button variant="premium" size="lg" onClick={handleOptimize} className="w-full gap-2">
              <Sparkles className="w-4 h-4" />
              执行优化
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        )}

        {/* ========== STEP: Optimizing (multi-phase) ========== */}
        {step === 'optimizing' && (
          <div className="max-w-lg mx-auto py-16 animate-slide-up">
            <div className="text-center mb-10">
              <div className="w-16 h-16 rounded-2xl bg-gradient-beautify flex items-center justify-center mx-auto mb-6 animate-glow-pulse">
                <Wand2 className="w-8 h-8 text-primary-foreground" />
              </div>
              <h2 className="text-heading text-foreground mb-2">正在优化 PPT</h2>
              <p className="text-body text-muted-foreground">
                AI 正在应用{optimizeMode === 'all' ? '全面' : optimizeMode === 'style' ? '样式' : optimizeMode === 'logic' ? '逻辑' : '自定义'}优化方案
              </p>
            </div>

            {/* Phase list */}
            <div className="space-y-3">
              {OPTIMIZE_PHASES.map((phase, i) => {
                const Icon = phase.icon
                const isActive = i === optimizePhaseIndex
                const isDone = i < optimizePhaseIndex
                const isFuture = i > optimizePhaseIndex

                return (
                  <div
                    key={phase.key}
                    className={cn(
                      "flex items-center gap-4 p-4 rounded-xl border transition-all duration-300",
                      isActive && "border-[hsl(var(--accent-rose))]/30 bg-[hsl(var(--accent-rose))]/5",
                      isDone && "border-success/20 bg-success/5",
                      isFuture && "border-border bg-card opacity-50"
                    )}
                  >
                    <div className={cn(
                      "w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-300",
                      isDone && "bg-success/10 text-success",
                      isActive && "bg-[hsl(var(--accent-rose))]/10 text-[hsl(var(--accent-rose))]",
                      isFuture && "bg-secondary text-muted-foreground"
                    )}>
                      {isDone ? <Check className="w-4 h-4" /> : isActive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={cn(
                        "text-sm font-medium transition-colors",
                        isDone && "text-success",
                        isActive && "text-foreground",
                        isFuture && "text-muted-foreground"
                      )}>{phase.label}</p>
                      {isActive && (
                        <div className="mt-2 w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[hsl(var(--accent-rose))] transition-all duration-100"
                            style={{ width: `${optimizePhaseProgress}%` }}
                          />
                        </div>
                      )}
                    </div>
                    {isDone && (
                      <span className="text-micro text-success shrink-0">完成</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ========== STEP: Before/After Compare ========== */}
        {step === 'compare' && (
          <div className="space-y-8 animate-slide-up">
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 text-success text-micro font-medium mb-4">
                <CheckCircle2 className="w-3.5 h-3.5" />
                优化完成
              </div>
              <h1 className="text-heading text-foreground mb-2">优化效果对比</h1>
              <p className="text-body text-muted-foreground">查看优化前后的评分变化</p>
            </div>

            {/* Overall score comparison */}
            <div className="flex items-center justify-center gap-8">
              <div className="text-center">
                <p className="text-micro text-muted-foreground mb-2 uppercase tracking-wider">优化前</p>
                <div className={cn("text-4xl font-bold", getScoreColor(overallScore))}>{overallScore}</div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ArrowRight className="w-6 h-6 text-success" />
                <span className="text-micro font-medium text-success">+{overallAfterScore - overallScore}</span>
              </div>
              <div className="text-center">
                <p className="text-micro text-muted-foreground mb-2 uppercase tracking-wider">优化后</p>
                <div className={cn("text-4xl font-bold", getScoreColor(overallAfterScore))}>{overallAfterScore}</div>
              </div>
            </div>

            {/* Toggle view */}
            <div className="flex items-center justify-center">
              <button
                onClick={() => setShowAfter(!showAfter)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-medium transition-all cursor-pointer",
                  showAfter
                    ? "border-success/30 bg-success/10 text-success"
                    : "border-border bg-card text-foreground hover:border-muted-foreground/30"
                )}
              >
                {showAfter ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                {showAfter ? '查看优化前' : '查看优化后'}
              </button>
            </div>

            {/* Detailed comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {MOCK_DIAGNOSTICS.map((item, index) => {
                const displayScore = showAfter ? item.afterScore : item.score
                const improvement = item.afterScore - item.score
                return (
                  <div
                    key={index}
                    className="rounded-xl border border-border bg-card p-5 space-y-3 hover:shadow-md transition-all duration-300"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {item.category === 'style' ? (
                          <Palette className="w-4 h-4 text-muted-foreground" />
                        ) : (
                          <LayoutList className="w-4 h-4 text-muted-foreground" />
                        )}
                        <span className="text-sm font-medium text-foreground">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={cn("text-sm font-bold tabular-nums transition-colors duration-300", getScoreColor(displayScore))}>
                          {displayScore}
                        </span>
                        {showAfter && (
                          <span className="text-micro font-medium text-success bg-success/10 px-1.5 py-0.5 rounded">
                            +{improvement}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Comparison bar */}
                    <div className="relative w-full h-2 rounded-full bg-secondary overflow-hidden">
                      {/* Before score (always visible as background) */}
                      {showAfter && (
                        <div
                          className="absolute h-full rounded-full bg-muted-foreground/20"
                          style={{ width: `${item.score}%` }}
                        />
                      )}
                      <div
                        className={cn(
                          "absolute h-full rounded-full transition-all duration-700",
                          getScoreBarColor(displayScore)
                        )}
                        style={{ width: `${displayScore}%` }}
                      />
                    </div>

                    {/* Improvement note when showing after */}
                    {showAfter && (
                      <div className="flex items-start gap-2 text-caption text-success">
                        <Check className="w-3 h-3 mt-0.5 shrink-0" />
                        <span>
                          {item.label === '配色方案' && '精简为3色方案，对比度达标'}
                          {item.label === '字体排版' && '建立清晰的字体层级，行高优化'}
                          {item.label === '视觉一致性' && '统一布局模板和图标风格'}
                          {item.label === '逻辑连贯性' && '添加章节过渡页，补充数据支撑'}
                          {item.label === '信息密度' && '拆分长文本页，补充空白页内容'}
                          {item.label === '重点突出度' && '数据高亮处理，添加总结页'}
                        </span>
                      </div>
                    )}

                    {/* Original suggestions when showing before */}
                    {!showAfter && (
                      <div className="space-y-1.5">
                        {item.suggestions.map((s, i) => (
                          <div key={i} className="flex items-start gap-2 text-caption text-muted-foreground">
                            <AlertTriangle className="w-3 h-3 mt-0.5 shrink-0 text-warning" />
                            <span>{s}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-3">
              <Button variant="outline" size="lg" onClick={() => setStep('report')} className="flex-1 gap-2">
                <ArrowLeft className="w-4 h-4" />
                返回报告
              </Button>
              <Button
                variant="premium"
                size="lg"
                onClick={() => navigate('/preview', { state: { source: 'beautify' } })}
                className="flex-1 gap-2"
              >
                <Eye className="w-4 h-4" />
                查看优化后的 PPT
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
