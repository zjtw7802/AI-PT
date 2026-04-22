import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { ScenarioCard } from '@/components/home/ScenarioCard'
import { TemplateGallery } from '@/components/home/TemplateGallery'
import { RecentProjects } from '@/components/home/RecentProjects'
import { stashFiles } from '@/lib/file-transfer'
import { validateFiles, hasFileItems, DOCUMENT_EXTENSIONS, MAX_DOCUMENT_SIZE } from '@/lib/file-validation'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  FileText, MessageSquareText, Palette, Sparkles,
  ArrowRight, Upload, Mic, Paperclip, Zap, History, PanelRightClose, PanelRight
} from 'lucide-react'

/* Module-level constant: avoids re-creating array on every render */
const POPULAR_SKILLS = [
  { name: '财务分析汇报', icon: '📊', tags: ['财务', '数据'], color: 'hsl(230,80%,56%)' },
  { name: '产品发布演示', icon: '🚀', tags: ['产品', '发布'], color: 'hsl(280,70%,56%)' },
  { name: '投资人路演 Deck', icon: '📈', tags: ['融资', '路演'], color: 'hsl(150,60%,40%)' },
] as const

export function HomePage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [smartInput, setSmartInput] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const dragCounterRef = useRef(0)

  const handleSmartSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (smartInput.trim()) {
      navigate('/create/guided', { state: { initialGoal: smartInput.trim() } })
    }
  }

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault()
    dragCounterRef.current = 0
    setIsDragging(false)
    const raw = Array.from(e.dataTransfer.files)
    if (raw.length === 0) return
    const { valid, errors } = validateFiles(raw, DOCUMENT_EXTENSIONS, MAX_DOCUMENT_SIZE)
    errors.forEach(msg => toast({ type: 'error', title: '文件校验失败', description: msg }))
    if (valid.length > 0) {
      stashFiles(valid)
      navigate('/create/document')
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return
    const raw = Array.from(e.target.files)
    const { valid, errors } = validateFiles(raw, DOCUMENT_EXTENSIONS, MAX_DOCUMENT_SIZE)
    errors.forEach(msg => toast({ type: 'error', title: '文件校验失败', description: msg }))
    if (valid.length > 0) {
      stashFiles(valid)
      navigate('/create/document')
    }
  }

  return (
    <div className="min-h-screen bg-background relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-glow pointer-events-none" />
      <div className="absolute top-[10%] left-[5%] w-[600px] h-[600px] rounded-full bg-primary/[0.03] blur-[120px] pointer-events-none" />
      <div className="absolute top-[35%] right-[8%] w-[400px] h-[400px] rounded-full bg-[hsl(var(--accent-violet))]/[0.03] blur-[100px] pointer-events-none" />

      <Navbar />

      {/* Two-column layout from the very top */}
      <div className="relative z-10 pt-16 flex max-w-[1440px] mx-auto min-h-[calc(100vh)]">

        {/* ===== Main content column ===== */}
        <main className="flex-1 min-w-0 overflow-y-auto">

          {/* ---------- Hero ---------- */}
          <section className="pt-14 pb-4 text-center px-8">
            <div className="animate-slide-up">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-border bg-card/50 text-caption text-muted-foreground mb-5">
                <Sparkles className="w-3.5 h-3.5 text-primary" />
                <span>AI 驱动 · 智能生成 · 专业级品质</span>
              </div>
            </div>

            <h1 className="text-display-lg mb-3 animate-slide-up-delay-1">
              <span className="text-foreground">描述需求，</span>
              <span className="text-gradient-primary">即刻生成</span>
            </h1>

            <p className="text-body-lg text-muted-foreground max-w-md mx-auto mb-8 animate-slide-up-delay-2">
              输入汇报主题或拖入工作文档，AI 帮你一步到位
            </p>
          </section>

          {/* ---------- Smart Input ---------- */}
          <div className="px-8 pb-10">
            <div
              className={cn(
                "animate-slide-up-delay-3 max-w-[680px] mx-auto",
                "relative rounded-2xl border-2 transition-all duration-300",
                isDragging
                  ? "border-primary bg-primary/5 shadow-glow-primary scale-[1.02]"
                  : "border-border bg-card hover:border-muted-foreground/20 shadow-lg"
              )}
              onDragEnter={(e) => { e.preventDefault(); if (hasFileItems(e)) { dragCounterRef.current++; setIsDragging(true) } }}
              onDragOver={(e) => { e.preventDefault() }}
              onDragLeave={() => { dragCounterRef.current--; if (dragCounterRef.current <= 0) { dragCounterRef.current = 0; setIsDragging(false) } }}
              onDrop={handleFileDrop}
            >
              <form onSubmit={handleSmartSubmit}>
                <div className="flex items-center gap-3 px-5 py-4">
                  <Sparkles className={cn(
                    "w-5 h-5 shrink-0 transition-colors",
                    smartInput ? "text-primary" : "text-muted-foreground"
                  )} />
                  <input
                    value={smartInput}
                    onChange={(e) => setSmartInput(e.target.value)}
                    placeholder='描述你想做的 PPT，如 "Q1 财务分析汇报" 或直接拖入文档...'
                    className="flex-1 bg-transparent text-body text-foreground placeholder:text-muted-foreground outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!smartInput.trim()}
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 cursor-pointer",
                      smartInput.trim()
                        ? "bg-gradient-primary text-primary-foreground shadow-glow-primary hover:brightness-110"
                        : "bg-secondary text-muted-foreground"
                    )}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Bottom bar: secondary actions */}
                <div className="flex items-center gap-2 px-5 pb-3 pt-0">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-micro text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    上传文档
                  </button>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-micro text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                    onClick={() => navigate('/create/beautify')}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    美化已有PPT
                  </button>
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-micro text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer opacity-50"
                    title="即将推出"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    语音描述
                  </button>
                  <div className="flex-1" />
                  <div className="w-px h-4 bg-border" />
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-micro text-muted-foreground hover:text-primary hover:bg-primary/5 transition-all cursor-pointer"
                    onClick={() => navigate('/templates')}
                    title="上传公司品牌 PPT 模板，按模板风格生成"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    公司模板
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept=".doc,.docx,.pdf,.txt,.md"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
              </form>
            </div>
          </div>

          {/* ---------- Content sections ---------- */}
          <div className="px-8 pb-8">

            {/* ===== 创建方式 ===== */}
            <section className="max-w-4xl mx-auto pb-10">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-subheading text-foreground">选择创建方式</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <ScenarioCard
                  index={0}
                  title="文档驱动"
                  subtitle="上传文档"
                  description="上传工作文档，AI 提炼关键信息自动生成"
                  icon={<FileText className="w-5 h-5 text-primary-foreground" />}
                  gradient="document"
                  route="/create/document"
                  features={['Word / PDF / Markdown', 'AI 智能提取', '自动生成大纲']}
                />
                <ScenarioCard
                  index={1}
                  title="引导创建"
                  subtitle="对话引导"
                  description="AI 智能问答引导你一步步构建完整演示内容"
                  icon={<MessageSquareText className="w-5 h-5 text-primary-foreground" />}
                  gradient="guided"
                  route="/create/guided"
                  features={['AI 智能追问', '实时预览', '演讲者备注']}
                />
                <ScenarioCard
                  index={2}
                  title="美化升级"
                  subtitle="优化已有"
                  description="上传已有 PPT，AI 诊断后全面优化样式与逻辑"
                  icon={<Palette className="w-5 h-5 text-primary-foreground" />}
                  gradient="beautify"
                  route="/create/beautify"
                  features={['AI 诊断评分', '样式+逻辑优化', 'Before/After 对比']}
                />
              </div>
            </section>

            {/* ===== 技能入口 ===== */}
            <section className="max-w-4xl mx-auto pb-8">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-subheading text-foreground">热门技能</h2>
                <button onClick={() => navigate('/skills')} className="text-caption text-primary hover:text-primary/80 transition-colors cursor-pointer flex items-center gap-1">
                  查看全部 <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {POPULAR_SKILLS.map((skill) => (
                  <button
                    key={skill.name}
                    onClick={() => navigate('/create/guided', { state: { initialGoal: `使用「${skill.name}」技能创建演示文稿` } })}
                    className="group flex items-center gap-3 p-4 rounded-xl border border-border bg-card hover:border-primary/20 hover:shadow-md transition-all duration-200 cursor-pointer text-left"
                  >
                    <span className="text-xl">{skill.icon}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate">{skill.name}</p>
                      <div className="flex gap-1.5 mt-1">
                        {skill.tags.map(tag => (
                          <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground">{tag}</span>
                        ))}
                      </div>
                    </div>
                    <Zap className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </section>

            {/* ===== 模板画廊 ===== */}
            <TemplateGallery />

            {/* Footer */}
            <footer className="border-t border-border py-8 text-center mt-4 max-w-4xl mx-auto">
              <p className="text-micro text-muted-foreground/60">
                AI-PPT Gen · 智能演示文稿生成助手 · 本地部署版
              </p>
            </footer>
          </div>
        </main>

        {/* ===== Right sidebar: Recent Projects (collapsible, default collapsed) ===== */}
        <aside
          className={cn(
            "hidden xl:flex shrink-0 border-l border-border bg-card/30 sticky top-16 h-[calc(100vh-4rem)] flex-col transition-all duration-300 overflow-hidden",
            sidebarOpen ? "w-72" : "w-12"
          )}
        >
          {sidebarOpen ? (
            <>
              {/* Collapse button */}
              <div className="flex items-center justify-end px-3 pt-3">
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer"
                  title="收起面板"
                >
                  <PanelRightClose className="w-4 h-4" />
                </button>
              </div>
              <RecentProjects />
            </>
          ) : (
            /* Collapsed: vertical icon strip */
            <div className="flex flex-col items-center pt-4 gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all cursor-pointer"
                title="展开最近项目"
              >
                <History className="w-4 h-4" />
              </button>
              <span className="text-[10px] text-muted-foreground/50 [writing-mode:vertical-lr]">最近项目</span>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
