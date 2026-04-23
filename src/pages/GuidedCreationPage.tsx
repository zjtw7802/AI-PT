import { useState, useCallback, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { StepProgress } from '@/components/shared/StepProgress'
import { LivePreviewPanel } from '@/components/shared/LivePreviewPanel'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { useProjectStore, type SummaryData, type ChatMessage } from '@/lib/project-store'
import { apiPost, apiStream } from '@/api/client'
import { EP_GUIDED_NEXT_STEP, EP_GUIDED_NEXT_STEP_STREAM, EP_OUTLINE_GENERATE, EP_OUTLINE_GENERATE_STREAM } from '@/api/endpoints'
import type { GuidedNextStepReq, GuidedNextStepRes, OutlineGenerateRes } from '@/api/types'
import {
  ArrowLeft, ArrowRight, Sparkles, Send, Bot, User,
  PanelLeftClose, PanelRightClose, PanelLeft, PanelRight,
  RotateCcw
} from 'lucide-react'

/* ---------- types ---------- */
type Message = ChatMessage

/* ---------- constants ---------- */
const STEPS = [
  { id: 'goal', label: '输入目标', description: '描述你的汇报目标' },
  { id: 'theme', label: '细化主题', description: 'AI 帮你细化主题方向' },
  { id: 'audience', label: '汇报对象', description: '确认听众及其关注点' },
  { id: 'duration', label: '时长设置', description: '设定汇报时长' },
  { id: 'details', label: '补充详情', description: '补充关键内容与数据' },
  { id: 'style', label: '演示风格', description: '选择演示风格' },
  { id: 'confirm', label: '信息确认', description: '确认所有信息，准备生成' },
]

/* Step-specific fallback responses (used when API call fails) */
function getFallbackResponse(step: number, input: string): { content: string; options?: string[]; summaryUpdate: Partial<SummaryData>; canAdvance: boolean } {
  switch (step) {
    case 0:
      return {
        content: `"${input}"——这是一个很好的方向。\n\n为了让 PPT 更有针对性，你希望重点突出哪些方面？可以多选或自己描述。`,
        options: ['业绩达成情况', '问题与挑战分析', '未来计划与展望', '数据分析与洞察', '项目进展汇报', '让我自己描述'],
        summaryUpdate: { theme: input },
        canAdvance: true,
      }
    case 1:
      return {
        content: `好的，重点聚焦在"${input}"。\n\n接下来确认一下，这个汇报是面向谁的？不同听众的关注点不同，我会据此调整内容策略和语言风格。`,
        options: ['公司高层 / CEO', '部门领导 / 直属上级', '团队成员 / 同事', '外部客户 / 合作伙伴'],
        summaryUpdate: { keyPoints: [input] },
        canAdvance: true,
      }
    case 2:
      return {
        content: `面向「${input}」的汇报，我会注意用更${input.includes('高层') || input.includes('CEO') ? '凝练、数据导向' : '清晰、详细'}的表达方式。`,
        options: ['5 分钟（精简汇报）', '10 分钟（常规汇报）', '15 分钟（详细汇报）', '30 分钟（深度报告）'],
        summaryUpdate: { audience: input },
        canAdvance: true,
      }
    case 3:
      return {
        content: `${input}，我会合理控制页数和信息密度。`,
        options: ['包含具体数据图表', '展示成功案例', '加入对比分析', '暂时没有，继续下一步'],
        summaryUpdate: { duration: input },
        canAdvance: true,
      }
    case 4:
      return {
        content: `${input === '暂时没有，继续下一步' ? '没问题！' : `已记录："${input}"。`}\n\n最后一个问题——你希望什么样的演示风格？这将决定整体的视觉调性和文案语气。`,
        options: ['正式商务', '简洁精炼', '数据驱动', '叙事故事型'],
        summaryUpdate: input !== '暂时没有，继续下一步' ? { additionalInfo: [input] } : {},
        canAdvance: true,
      }
    case 5:
      return {
        content: `太好了！所有信息已收集完毕 ✅\n\n请查看右侧的「信息汇总」面板，确认所有内容无误。\n\n确认后点击下方的「生成大纲」按钮，我就开始为你规划 PPT 结构。`,
        summaryUpdate: { style: input },
        canAdvance: true,
      }
    default:
      return { content: '信息已更新。', summaryUpdate: {}, canAdvance: true }
  }
}

/** Merge summaryUpdate into existing SummaryData, appending to array fields */
function mergeSummaryUpdate(prev: SummaryData, update: Partial<SummaryData>): SummaryData {
  const merged = { ...prev }
  for (const [key, val] of Object.entries(update)) {
    if (Array.isArray(val) && Array.isArray((prev as Record<string, unknown>)[key])) {
      (merged as Record<string, unknown>)[key] = [...(prev as Record<string, unknown[]>)[key], ...val]
    } else {
      (merged as Record<string, unknown>)[key] = val
    }
  }
  return merged
}

/* ========== constants (module-level) ========== */
const INITIAL_TOPIC_OPTIONS = ['Q1 财务分析汇报', '年度工作总结', '新产品方案介绍', '部门预算规划', '让我自己描述']

function makeInitMessage(): Message {
  return {
    id: 'init',
    role: 'ai',
    content: '你好！我是你的 PPT 创建助手 🎯\n\n请告诉我，你想做一个什么主题的演示文稿？\n\n你可以直接点击下方选项，或自己输入主题：',
    options: INITIAL_TOPIC_OPTIONS,
  }
}

/* ========== COMPONENT ========== */
export function GuidedCreationPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const initialGoal = (location.state as { initialGoal?: string; templateId?: string })?.initialGoal
  const initialTemplateId = (location.state as { initialGoal?: string; templateId?: string })?.templateId

  /* ---- Zustand store (targeted selectors → avoid full re-renders) ---- */
  const storeProject = useProjectStore(s => s.project)
  const createProject = useProjectStore(s => s.createProject)
  const syncSummaryData = useProjectStore(s => s.setSummaryData)
  const syncChatState = useProjectStore(s => s.setChatState)
  const mergeSummaryData = useProjectStore(s => s.mergeSummaryData)
  const setProjectName = useProjectStore(s => s.setName)
  const setProjectStatus = useProjectStore(s => s.setStatus)
  const setSections = useProjectStore(s => s.setSections)

  const [currentStep, setCurrentStep] = useState(0)
  const [messages, setMessages] = useState<Message[]>([makeInitMessage()])
  const [summaryData, setSummaryData] = useState<SummaryData>({})
  const [isLoading, setIsLoading] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateProgress, setGenerateProgress] = useState('')
  const [input, setInput] = useState('')
  const [showLeftPanel, setShowLeftPanel] = useState(true)
  const [showRightPanel, setShowRightPanel] = useState(true)
  const [autoSent, setAutoSent] = useState(false)
  const [typingText, setTypingText] = useState('')
  const [typingMsgId, setTypingMsgId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const typingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Ensure a project exists in the store on mount;
  // if an existing guided project has chat state, restore it.
  useEffect(() => {
    if (!storeProject) {
      createProject('guided')
    } else if (
      storeProject.source === 'guided' &&
      storeProject.chatMessages.length > 0
    ) {
      // Restore chat state from store (e.g. navigated back from OutlinePage)
      setMessages(storeProject.chatMessages)
      setCurrentStep(storeProject.chatStep)
      setSummaryData(storeProject.summaryData)
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Save templateId from location.state into project store
  useEffect(() => {
    if (initialTemplateId) {
      mergeSummaryData({ templateId: initialTemplateId })
    }
  }, [initialTemplateId, mergeSummaryData])

  // Cleanup all timers on unmount
  useEffect(() => {
    return () => {
      timersRef.current.forEach(t => clearTimeout(t))
      if (typingIntervalRef.current) clearInterval(typingIntervalRef.current)
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading, typingText])

  // Auto-send initialGoal from homepage smart input
  useEffect(() => {
    if (initialGoal && !autoSent) {
      setAutoSent(true)
      const t = setTimeout(() => sendMessage(initialGoal), 500)
      timersRef.current.push(t)
    }
  }, [initialGoal, autoSent]) // eslint-disable-line react-hooks/exhaustive-deps

  // Typing animation effect
  const typeMessage = useCallback((fullText: string, options: string[] | undefined, msgId: string) => {
    let index = 0
    setTypingMsgId(msgId)
    setTypingText('')

    // Clear any previous typing interval
    if (typingIntervalRef.current) clearInterval(typingIntervalRef.current)

    const interval = setInterval(() => {
      index++
      if (index <= fullText.length) {
        setTypingText(fullText.slice(0, index))
      } else {
        clearInterval(interval)
        typingIntervalRef.current = null
        setTypingMsgId(null)
        setTypingText('')
        // Now add the complete message with options
        setMessages(prev => [
          ...prev,
          { id: msgId, role: 'ai', content: fullText, options }
        ])
        setIsLoading(false)
        inputRef.current?.focus()
      }
    }, 15) // ~15ms per char, fast but visible

    typingIntervalRef.current = interval
  }, [])

  const sendMessage = useCallback(async (text: string) => {
    if (!text.trim() || isLoading) return
    const userMsg: Message = { id: Date.now().toString(), role: 'user', content: text }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsLoading(true)

    const msgId = 'ai_' + Date.now().toString() + Math.random().toString(36).slice(2, 6)
    const reqBody: GuidedNextStepReq = {
      step: currentStep,
      userInput: text,
      summaryData,
      conversationHistory: [...messages, userMsg],
    }

    let result: GuidedNextStepRes | null = null
    let streamFailed = false

    // 1. Try streaming endpoint first
    try {
      setTypingMsgId(msgId)
      setTypingText('')

      result = await apiStream<GuidedNextStepRes>(
        EP_GUIDED_NEXT_STEP_STREAM,
        reqBody,
        {
          onChunk: (chunk) => {
            setTypingText(prev => prev + chunk)
          },
        },
        300_000,
      )
    } catch (err) {
      console.warn('Streaming failed, falling back:', err)
      streamFailed = true
      setTypingMsgId(null)
      setTypingText('')
    }

    // 2. Fallback to non-streaming
    if (streamFailed || !result) {
      let fallbackResult: GuidedNextStepRes
      try {
        const res = await apiPost<GuidedNextStepRes>(EP_GUIDED_NEXT_STEP, reqBody)
        if (res.ok) {
          fallbackResult = res.data
        } else {
          fallbackResult = getFallbackResponse(currentStep, text)
        }
      } catch {
        fallbackResult = getFallbackResponse(currentStep, text)
      }

      setSummaryData(prev => mergeSummaryUpdate(prev, fallbackResult.summaryUpdate))
      if (fallbackResult.canAdvance) {
        setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1))
      }
      typeMessage(fallbackResult.content, fallbackResult.options, msgId)
      return
    }

    // 3. Streaming succeeded
    setSummaryData(prev => mergeSummaryUpdate(prev, result.summaryUpdate))
    if (result.canAdvance) {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1))
    }

    setTypingMsgId(null)
    setTypingText('')
    setMessages(prev => [
      ...prev,
      { id: msgId, role: 'ai', content: result.content, options: result.options }
    ])
    setIsLoading(false)
    inputRef.current?.focus()
  }, [currentStep, isLoading, typeMessage, summaryData, messages])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    sendMessage(input.trim())
  }

  const handleStepClick = (stepIndex: number) => {
    if (stepIndex >= currentStep) return // Can only go back

    // Cancel any active typing animation
    if (typingIntervalRef.current) {
      clearInterval(typingIntervalRef.current)
      typingIntervalRef.current = null
    }
    setTypingMsgId(null)
    setTypingText('')
    setIsLoading(false)

    // Clear pending sendMessage timeouts to prevent stale closures from corrupting state after truncation
    timersRef.current.forEach(t => clearTimeout(t))
    timersRef.current = []

    // Truncate messages: keep init + 2 messages per completed step before stepIndex.
    // Invariant: messages = [init_ai, (user, ai) x N] — exactly 2 msgs per completed step.
    // If multi-message steps are ever introduced, tag each Message with its stepIndex instead.
    const keepCount = 1 + 2 * stepIndex
    const keptMessages = messages.slice(0, keepCount)
    setMessages(keptMessages)

    // Rebuild summaryData by replaying kept user messages through fallback responses
    let newSummary: SummaryData = {}
    let stepCounter = 0
    for (const msg of keptMessages) {
      if (msg.role === 'user') {
        const { summaryUpdate } = getFallbackResponse(stepCounter, msg.content)
        newSummary = mergeSummaryUpdate(newSummary, summaryUpdate)
        stepCounter++
      }
    }
    setSummaryData(newSummary)
    setCurrentStep(stepIndex)

    const stepLabel = STEPS[stepIndex].label
    toast({
      type: 'info',
      title: `已返回到「${stepLabel}」`,
      description: '之后的回答已清除，请重新回答',
    })
  }

  const isReadyToGenerate = currentStep >= STEPS.length - 1

  const handleGenerate = async () => {
    // Sync final state to the global store before navigating
    syncSummaryData(summaryData)
    syncChatState(messages, currentStep)
    // Auto-name the project from theme if unnamed
    if (summaryData.theme && storeProject?.name === '未命名项目') {
      setProjectName(summaryData.theme)
    }

    setIsGenerating(true)
    setGenerateProgress('正在规划大纲结构...')
    let streamFailed = false

    try {
      const result = await apiStream<OutlineGenerateRes>(
        EP_OUTLINE_GENERATE_STREAM,
        {
          summaryData,
          style: summaryData.style,
        },
        {
          onProgress: (message) => {
            setGenerateProgress(message)
          },
        },
        300_000,
      )

      setSections(result.sections)
      setProjectStatus('outline')
      navigate('/outline')
    } catch (err) {
      console.warn('Outline streaming failed, falling back:', err)
      streamFailed = true
    }

    if (streamFailed) {
      try {
        const res = await apiPost<OutlineGenerateRes>(EP_OUTLINE_GENERATE, {
          summaryData,
          style: summaryData.style,
        }, 300_000)

        if (res.ok) {
          setSections(res.data.sections)
          setProjectStatus('outline')
          navigate('/outline')
        } else {
          toast({ type: 'error', title: '大纲生成失败', description: res.error?.message || '服务返回错误，请重试' })
        }
      } catch (err) {
        console.error('Outline generation failed:', err)
        toast({
          type: 'error',
          title: '大纲生成失败',
          description: err instanceof Error ? err.message : '服务异常，请重试',
        })
      } finally {
        setIsGenerating(false)
        setGenerateProgress('')
      }
      return
    }

    setIsGenerating(false)
    setGenerateProgress('')
  }

  const handleReset = () => {
    setCurrentStep(0)
    setMessages([makeInitMessage()])
    setSummaryData({})
    setInput('')
    setIsLoading(false)
    setTypingMsgId(null)
    setTypingText('')
    // Reset project in store too
    createProject('guided')
    toast({ type: 'info', title: '已重新开始' })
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
              <h2 className="text-sm font-semibold text-foreground">引导式创建</h2>
              <p className="text-micro text-muted-foreground">与 AI 对话，逐步构建演示文稿内容</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleReset} className="gap-1.5 text-muted-foreground hover:text-foreground" title="重新开始">
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">重新开始</span>
            </Button>
            <div className="w-px h-5 bg-border" />
            <Button variant="ghost" size="icon" onClick={() => setShowLeftPanel(v => !v)} className="text-muted-foreground hover:text-foreground hidden lg:flex">
              {showLeftPanel ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => setShowRightPanel(v => !v)} className="text-muted-foreground hover:text-foreground hidden xl:flex">
              {showRightPanel ? <PanelRightClose className="w-4 h-4" /> : <PanelRight className="w-4 h-4" />}
            </Button>
            {isReadyToGenerate && (
              <Button variant="premium" size="default" onClick={handleGenerate} disabled={isGenerating} className="gap-2 ml-2">
                <Sparkles className="w-4 h-4" />
                生成大纲
                <ArrowRight className="w-4 h-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Three-panel layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT: Step progress */}
        {showLeftPanel && (
          <aside className="w-60 border-r border-border p-5 overflow-y-auto hidden lg:block shrink-0 animate-fade-in">
            <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-4">创建步骤</h3>
            <StepProgress
              steps={STEPS}
              currentStep={currentStep}
              onStepClick={handleStepClick}
            />

            {/* Step progress summary */}
            <div className="mt-6 pt-4 border-t border-border">
              <div className="flex items-center justify-between text-micro text-muted-foreground mb-2">
                <span>完成进度</span>
                <span>{Math.round((currentStep / (STEPS.length - 1)) * 100)}%</span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-primary transition-all duration-500"
                  style={{ width: `${(currentStep / (STEPS.length - 1)) * 100}%` }}
                />
              </div>
            </div>
          </aside>
        )}

        {/* CENTER: Chat */}
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
            <div className="max-w-2xl mx-auto space-y-5">
              {messages.map((msg, msgIndex) => {
                // Only the last AI message in the list should have active options
                const isLastAiMsg = msg.role === 'ai' && msg.options &&
                  !messages.slice(msgIndex + 1).some(m => m.role === 'ai')
                return (
                <div key={msg.id} className={cn("flex gap-3 animate-slide-up", msg.role === 'user' && "flex-row-reverse")}>
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                    msg.role === 'ai' ? "bg-gradient-primary" : "bg-secondary"
                  )}>
                    {msg.role === 'ai' ? <Bot className="w-4 h-4 text-primary-foreground" /> : <User className="w-4 h-4 text-secondary-foreground" />}
                  </div>
                  <div className={cn("space-y-2.5 max-w-[85%]", msg.role === 'user' && "flex flex-col items-end")}>
                    <div className={cn(
                      "rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line",
                      msg.role === 'ai'
                        ? "bg-card border border-border text-card-foreground rounded-tl-md"
                        : "bg-primary text-primary-foreground rounded-tr-md"
                    )}>
                      {msg.content}
                    </div>
                    {msg.options && isLastAiMsg && (
                      <div className="flex flex-wrap gap-2">
                        {msg.options.map((opt) => {
                          const isSelfInput = opt === '让我自己描述'
                          return (
                            <button
                              key={opt}
                              onClick={() => {
                                if (isSelfInput) {
                                  inputRef.current?.focus()
                                } else {
                                  sendMessage(opt)
                                }
                              }}
                              disabled={isLoading}
                              className={cn(
                                "px-3.5 py-2 rounded-xl text-caption font-medium border",
                                isSelfInput
                                  ? "border-dashed border-muted-foreground/40 text-muted-foreground hover:border-primary/40 hover:text-primary"
                                  : "border-border bg-card text-card-foreground hover:bg-primary/10 hover:border-primary/30 hover:text-primary",
                                "active:scale-[0.97] transition-all duration-200 cursor-pointer",
                                "disabled:opacity-40 disabled:cursor-not-allowed"
                              )}
                            >
                              {isSelfInput ? '✏️ ' + opt : opt}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
                )
              })}

              {/* Typing animation for AI response */}
              {typingMsgId && (
                <div className="flex gap-3 animate-slide-up">
                  <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div className="space-y-2.5 max-w-[85%]">
                    <div className="rounded-2xl rounded-tl-md px-4 py-3 text-sm leading-relaxed whitespace-pre-line bg-card border border-border text-card-foreground">
                      {typingText}
                      <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
                    </div>
                  </div>
                </div>
              )}

              {/* Loading indicator (before typing starts) */}
              {isLoading && !typingMsgId && (
                <div className="flex gap-3 animate-slide-up">
                  <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4 text-primary-foreground" />
                  </div>
                  <div className="bg-card border border-border rounded-2xl rounded-tl-md px-4 py-3 flex items-center gap-2">
                    <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
                    </div>
                  </div>
                </div>
              )}
              {/* Floating CTA when ready to generate */}
              {isReadyToGenerate && !isLoading && !typingMsgId && (
                <div className="flex justify-center animate-slide-up pt-2 pb-4">
                  <button
                    onClick={handleGenerate}
                    className="group relative flex items-center gap-3 px-8 py-4 rounded-2xl bg-gradient-primary text-primary-foreground font-semibold shadow-glow-primary hover:brightness-110 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer"
                  >
                    {/* Soft glow pulse */}
                    <span className="absolute -inset-1 rounded-2xl bg-primary/10 animate-pulse pointer-events-none" />
                    <Sparkles className="w-5 h-5 relative z-10" />
                    <span className="text-base relative z-10">生成大纲</span>
                    <ArrowRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Input */}
          <div className="border-t border-border px-4 sm:px-8 py-4 shrink-0">
            <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex items-center gap-3">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={currentStep === 0 ? "输入你的汇报主题..." : "输入你的回答，或点击上方选项..."}
                disabled={isLoading}
                className={cn(
                  "flex-1 h-12 px-5 rounded-xl text-sm",
                  "bg-secondary text-foreground placeholder:text-muted-foreground",
                  "border border-border focus:border-primary focus:ring-2 focus:ring-primary/10",
                  "outline-none transition-all duration-200 disabled:opacity-50"
                )}
              />
              <Button type="submit" size="icon" disabled={!input.trim() || isLoading} className="h-12 w-12 rounded-xl shrink-0">
                <Send className="w-4 h-4" />
              </Button>
            </form>
            {/* Keyboard hint */}
            <div className="max-w-2xl mx-auto mt-2 text-center">
              <p className="text-micro text-muted-foreground/50">
                按 Enter 发送 · 点击选项快速回复
              </p>
            </div>
          </div>
        </main>

        {/* RIGHT: Live Preview */}
        {showRightPanel && (
          <aside className="w-80 border-l border-border overflow-y-auto hidden xl:block shrink-0 animate-fade-in">
            <LivePreviewPanel data={summaryData} />
          </aside>
        )}
      </div>

      {/* Generating overlay */}
      {isGenerating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <Sparkles className="h-10 w-10 animate-pulse text-primary" />
            <p className="text-lg font-medium">{generateProgress || '正在生成大纲...'}</p>
            <p className="text-sm text-muted-foreground">AI 正在根据你的描述构建演示结构</p>
          </div>
        </div>
      )}
    </div>
  )
}
