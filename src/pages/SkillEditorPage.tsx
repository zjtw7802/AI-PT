import { useState, useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { loadSkills, saveSkill } from '@/lib/store'
import { SKILL_CATEGORIES, STYLE_PRESETS } from '@/lib/types'
import type { Skill } from '@/lib/types'
import {
  validateSkillName,
  validateSkillDescription,
  generateSlugName,
  generatePPTSkillContent,
  parseSkillContentMeta,
  generateSkillMd,
} from '@/lib/skill-parser'
import {
  ArrowLeft, Save, X, Eye, Sparkles, FileText,
  ChevronDown, Code, Info, AlertCircle, CheckCircle2,
  Plus, Trash2, Paperclip,
} from 'lucide-react'

const ICON_OPTIONS = [
  'BarChart3', 'Rocket', 'Target', 'TrendingUp',
  'GraduationCap', 'Lightbulb', 'Zap', 'Layers', 'Sparkles',
]

function createEmptySkill(): Skill {
  return {
    id: 'user_' + Date.now(),
    name: '',
    displayName: '',
    description: '',
    content: '',
    attachments: [],
    category: 'scenario',
    icon: 'Sparkles',
    author: 'user',
    tags: [],
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
    usageCount: 0,
  }
}

type EditorTab = 'visual' | 'markdown'

/* ========== COMPONENT ========== */
export function SkillEditorPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { id } = useParams<{ id?: string }>()
  const isEditing = !!id

  const [skill, setSkill] = useState<Skill>(createEmptySkill)
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showPreview, setShowPreview] = useState(false)
  const [editorTab, setEditorTab] = useState<EditorTab>('visual')

  /* ---- Visual editor state (bidirectional sync with content) ---- */
  const [vSections, setVSections] = useState<{ title: string; slideCount: number; description: string }[]>([
    { title: '开篇', slideCount: 2, description: '引入主题与背景' },
    { title: '主体内容', slideCount: 4, description: '核心内容展开' },
    { title: '总结', slideCount: 2, description: '要点总结与展望' },
  ])
  const [vStylePreset, setVStylePreset] = useState('business')
  const [vPromptHints, setVPromptHints] = useState('')
  const [vSamplePoints, setVSamplePoints] = useState<string[]>([])
  const [vSampleInput, setVSampleInput] = useState('')
  const [vDuration, setVDuration] = useState(15)

  // Load existing skill for editing
  useEffect(() => {
    if (id) {
      const existing = loadSkills().find(s => s.id === id)
      if (existing) {
        setSkill(existing)
        // Parse content into visual fields
        if (existing.content) {
          const meta = parseSkillContentMeta(existing.content)
          if (meta.sections.length > 0) setVSections(meta.sections)
          setVStylePreset(meta.stylePreset)
          setVPromptHints(meta.promptHints)
          setVSamplePoints(meta.samplePoints)
          setVDuration(meta.suggestedDuration)
        }
      } else {
        toast({ type: 'error', title: '技能不存在' })
        navigate('/skills')
      }
    }
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ---- Sync visual fields → content when switching to markdown tab ---- */
  const syncVisualToContent = () => {
    const content = generatePPTSkillContent({
      displayName: skill.displayName || '未命名技能',
      sections: vSections,
      stylePreset: vStylePreset,
      promptHints: vPromptHints,
      samplePoints: vSamplePoints,
      suggestedDuration: vDuration,
    })
    setSkill(prev => ({ ...prev, content }))
  }

  /* ---- Sync content → visual fields when switching to visual tab ---- */
  const syncContentToVisual = () => {
    if (skill.content) {
      const meta = parseSkillContentMeta(skill.content)
      if (meta.sections.length > 0) setVSections(meta.sections)
      setVStylePreset(meta.stylePreset)
      setVPromptHints(meta.promptHints)
      setVSamplePoints(meta.samplePoints)
      setVDuration(meta.suggestedDuration)
    }
  }

  const handleTabSwitch = (tab: EditorTab) => {
    if (tab === editorTab) return
    if (tab === 'markdown') syncVisualToContent()
    if (tab === 'visual') syncContentToVisual()
    setEditorTab(tab)
  }

  const updateField = <K extends keyof Skill>(key: K, value: Skill[K]) => {
    setSkill(prev => ({ ...prev, [key]: value }))
    if (errors[key]) setErrors(prev => { const next = { ...prev }; delete next[key]; return next })
  }

  /* ---- Auto slug from displayName ---- */
  const handleDisplayNameChange = (val: string) => {
    updateField('displayName', val)
    if (!isEditing && !skill.name) {
      // Auto-generate slug suggestion
    }
  }

  const autoGenerateSlug = () => {
    if (skill.displayName && !skill.name) {
      updateField('name', generateSlugName(skill.displayName))
    }
  }

  /* ---- Section management ---- */
  const addSection = () => {
    setVSections(prev => [...prev, { title: '新章节', slideCount: 2, description: '' }])
  }

  const updateSection = (index: number, field: string, value: string | number) => {
    setVSections(prev => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  const removeSection = (index: number) => {
    setVSections(prev => prev.filter((_, i) => i !== index))
  }

  /* ---- Tags ---- */
  const addTag = () => {
    if (tagInput.trim() && !skill.tags.includes(tagInput.trim())) {
      updateField('tags', [...skill.tags, tagInput.trim()])
      setTagInput('')
    }
  }

  const removeTag = (tag: string) => {
    updateField('tags', skill.tags.filter(t => t !== tag))
  }

  /* ---- Sample points ---- */
  const addSamplePoint = () => {
    if (vSampleInput.trim()) {
      setVSamplePoints(prev => [...prev, vSampleInput.trim()])
      setVSampleInput('')
    }
  }

  const removeSamplePoint = (index: number) => {
    setVSamplePoints(prev => prev.filter((_, i) => i !== index))
  }

  /* ---- Attachments ---- */
  const addAttachment = () => {
    setSkill(prev => ({
      ...prev,
      attachments: [...prev.attachments, { filename: `reference-${prev.attachments.length + 1}.md`, content: '' }],
    }))
  }

  const updateAttachment = (index: number, field: 'filename' | 'content', value: string) => {
    setSkill(prev => {
      const next = [...prev.attachments]
      next[index] = { ...next[index], [field]: value }
      return { ...prev, attachments: next }
    })
  }

  const removeAttachment = (index: number) => {
    setSkill(prev => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }))
  }

  /* ---- Validation & Save ---- */
  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!skill.displayName.trim()) newErrors.displayName = '请输入技能显示名称'

    const nameCheck = validateSkillName(skill.name)
    if (!nameCheck.valid) newErrors.name = nameCheck.error || '名称格式不正确'

    const descCheck = validateSkillDescription(skill.description)
    if (!descCheck.valid) newErrors.description = descCheck.error || '描述不正确'

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSave = () => {
    // If in visual mode, sync to content first
    if (editorTab === 'visual') {
      syncVisualToContent()
    }

    if (!validate()) {
      toast({ type: 'warning', title: '请完善必填信息', description: '请检查标红的字段' })
      return
    }

    // Build final content from visual if we're in visual mode
    const finalContent = editorTab === 'visual'
      ? generatePPTSkillContent({
          displayName: skill.displayName || '未命名技能',
          sections: vSections,
          stylePreset: vStylePreset,
          promptHints: vPromptHints,
          samplePoints: vSamplePoints,
          suggestedDuration: vDuration,
        })
      : skill.content

    const updated: Skill = {
      ...skill,
      content: finalContent,
      updatedAt: new Date().toISOString().split('T')[0],
    }

    saveSkill(updated)
    toast({ type: 'success', title: isEditing ? '技能已更新' : '技能已创建', description: updated.displayName })
    navigate('/skills')
  }

  /* ---- Computed ---- */
  const totalSlides = vSections.reduce((a, s) => a + s.slideCount, 0)

  const skillMdPreview = useMemo(() => {
    const previewSkill: Skill = {
      ...skill,
      content: editorTab === 'visual'
        ? generatePPTSkillContent({
            displayName: skill.displayName || '未命名技能',
            sections: vSections,
            stylePreset: vStylePreset,
            promptHints: vPromptHints,
            samplePoints: vSamplePoints,
            suggestedDuration: vDuration,
          })
        : skill.content,
    }
    return generateSkillMd(previewSkill)
  }, [skill, vSections, vStylePreset, vPromptHints, vSamplePoints, vDuration, editorTab])

  const nameValidation = skill.name ? validateSkillName(skill.name) : null
  const descValidation = skill.description ? validateSkillDescription(skill.description) : null

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-16 container mx-auto px-6 py-8 max-w-5xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/skills')} className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
              技能广场
            </Button>
            <div className="w-px h-5 bg-border" />
            <h1 className="text-heading text-foreground">{isEditing ? '编辑技能' : '创建新技能'}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setShowPreview(v => !v)} className={cn("gap-1.5", showPreview && "bg-accent")}>
              <Eye className="w-4 h-4" />
              SKILL.md 预览
            </Button>
            <Button variant="premium" size="sm" onClick={handleSave} className="gap-1.5">
              <Save className="w-4 h-4" />
              保存
            </Button>
          </div>
        </div>

        <div className="flex gap-6">
          {/* Main editor */}
          <div className="flex-1 space-y-6">

            {/* ====== Frontmatter Section ====== */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-semibold text-foreground">Frontmatter</h2>
                <span className="text-micro text-muted-foreground ml-1">对应 SKILL.md YAML 头信息</span>
              </div>

              {/* Display Name (Chinese) */}
              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 block">
                  显示名称 <span className="text-destructive">*</span>
                </label>
                <input
                  value={skill.displayName}
                  onChange={(e) => handleDisplayNameChange(e.target.value)}
                  onBlur={autoGenerateSlug}
                  placeholder="中文名称，如：季度 OKR 复盘"
                  className={cn(
                    "w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border outline-none transition-all placeholder:text-muted-foreground",
                    errors.displayName ? "border-destructive" : "border-border focus:border-primary focus:ring-1 focus:ring-primary/20"
                  )}
                />
                {errors.displayName && <p className="text-micro text-destructive mt-1">{errors.displayName}</p>}
              </div>

              {/* Name (slug) */}
              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                  name <span className="text-destructive">*</span>
                  <span className="text-micro text-muted-foreground font-normal">小写字母+数字+连字符，max 64 chars</span>
                </label>
                <div className="relative">
                  <input
                    value={skill.name}
                    onChange={(e) => updateField('name', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                    placeholder="financial-report"
                    className={cn(
                      "w-full h-10 px-4 pr-10 rounded-xl text-sm bg-secondary text-foreground font-mono border outline-none transition-all placeholder:text-muted-foreground",
                      errors.name ? "border-destructive" : "border-border focus:border-primary focus:ring-1 focus:ring-primary/20"
                    )}
                  />
                  {nameValidation && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {nameValidation.valid
                        ? <CheckCircle2 className="w-4 h-4 text-success" />
                        : <AlertCircle className="w-4 h-4 text-destructive" />
                      }
                    </div>
                  )}
                </div>
                {errors.name && <p className="text-micro text-destructive mt-1">{errors.name}</p>}
              </div>

              {/* Description */}
              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                  description <span className="text-destructive">*</span>
                  <span className="text-micro text-muted-foreground font-normal">英文第三人称，描述 WHAT + WHEN</span>
                </label>
                <textarea
                  value={skill.description}
                  onChange={(e) => updateField('description', e.target.value)}
                  placeholder="Generate quarterly OKR review presentations with objective tracking and KR analysis. Use when reviewing OKRs or team performance."
                  rows={3}
                  className={cn(
                    "w-full px-4 py-3 rounded-xl text-sm bg-secondary text-foreground border outline-none transition-all resize-none placeholder:text-muted-foreground",
                    errors.description ? "border-destructive" : "border-border focus:border-primary focus:ring-1 focus:ring-primary/20"
                  )}
                />
                <div className="flex items-center justify-between mt-1">
                  {errors.description
                    ? <p className="text-micro text-destructive">{errors.description}</p>
                    : descValidation && !descValidation.valid
                      ? <p className="text-micro text-warning">{descValidation.error}</p>
                      : <span />
                  }
                  <span className={cn("text-micro", (skill.description.length > 1024) ? "text-destructive" : "text-muted-foreground")}>
                    {skill.description.length}/1024
                  </span>
                </div>
              </div>
            </section>

            {/* ====== Metadata Section ====== */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <h2 className="text-sm font-semibold text-foreground">元数据</h2>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">分类</label>
                  <div className="relative">
                    <select
                      value={skill.category}
                      onChange={(e) => updateField('category', e.target.value as Skill['category'])}
                      className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none appearance-none cursor-pointer"
                    >
                      {Object.entries(SKILL_CATEGORIES).map(([k, v]) => (
                        <option key={k} value={k}>{v.label}</option>
                      ))}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="text-caption font-medium text-foreground mb-1.5 block">图标</label>
                  <div className="flex flex-wrap gap-1.5">
                    {ICON_OPTIONS.map(icon => (
                      <button
                        key={icon}
                        onClick={() => updateField('icon', icon)}
                        className={cn(
                          "w-9 h-9 rounded-lg flex items-center justify-center text-micro transition-all cursor-pointer border",
                          skill.icon === icon
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border bg-secondary text-muted-foreground hover:border-muted-foreground/30"
                        )}
                        title={icon}
                      >
                        {icon.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div>
                <label className="text-caption font-medium text-foreground mb-1.5 block">标签</label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {skill.tags.map(tag => (
                    <span key={tag} className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-caption text-muted-foreground">
                      {tag}
                      <button onClick={() => removeTag(tag)} className="text-muted-foreground hover:text-destructive cursor-pointer">
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                    placeholder="输入标签，按 Enter 添加"
                    className="flex-1 h-8 px-3 rounded-lg text-caption bg-secondary text-foreground border border-border outline-none focus:border-primary placeholder:text-muted-foreground"
                  />
                  <Button variant="outline" size="sm" onClick={addTag} className="h-8">添加</Button>
                </div>
              </div>
            </section>

            {/* ====== Content Section (Tabs: Visual / Markdown) ====== */}
            <section className="rounded-xl border border-border bg-card overflow-hidden">
              {/* Tab bar */}
              <div className="flex items-center border-b border-border bg-secondary/30 px-4">
                <button
                  onClick={() => handleTabSwitch('visual')}
                  className={cn(
                    "px-4 py-3 text-caption font-medium border-b-2 transition-all cursor-pointer flex items-center gap-1.5",
                    editorTab === 'visual'
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  可视化编辑
                </button>
                <button
                  onClick={() => handleTabSwitch('markdown')}
                  className={cn(
                    "px-4 py-3 text-caption font-medium border-b-2 transition-all cursor-pointer flex items-center gap-1.5",
                    editorTab === 'markdown'
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Code className="w-3.5 h-3.5" />
                  Markdown 编辑
                </button>
                <div className="ml-auto flex items-center gap-1 text-micro text-muted-foreground">
                  <Info className="w-3 h-3" />
                  内容对应 SKILL.md 的 body 部分
                </div>
              </div>

              <div className="p-6">
                {editorTab === 'visual' ? (
                  /* ---- Visual Editor ---- */
                  <div className="space-y-5">
                    {/* Template Structure */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-sm font-semibold text-foreground">大纲结构模板</h3>
                          <p className="text-micro text-muted-foreground mt-0.5">定义 PPT 的章节结构和页数分配</p>
                        </div>
                        <div className="flex items-center gap-3 text-caption text-muted-foreground">
                          <span>共 {totalSlides} 页</span>
                          <Button variant="outline" size="sm" onClick={addSection} className="gap-1.5 h-8">
                            <Plus className="w-3.5 h-3.5" />
                            添加章节
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        {vSections.map((sec, i) => (
                          <div key={i} className="flex items-center gap-3 p-3 rounded-lg border border-border bg-secondary/30 group">
                            <span className="w-6 h-6 rounded bg-secondary flex items-center justify-center text-[10px] text-muted-foreground shrink-0">{i + 1}</span>
                            <input
                              value={sec.title}
                              onChange={(e) => updateSection(i, 'title', e.target.value)}
                              className="flex-1 h-8 px-3 rounded-lg text-sm bg-card text-foreground border border-border outline-none focus:border-primary"
                              placeholder="章节标题"
                            />
                            <input
                              value={sec.description}
                              onChange={(e) => updateSection(i, 'description', e.target.value)}
                              className="flex-1 h-8 px-3 rounded-lg text-sm bg-card text-foreground border border-border outline-none focus:border-primary"
                              placeholder="描述（可选）"
                            />
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min={1}
                                max={10}
                                value={sec.slideCount}
                                onChange={(e) => updateSection(i, 'slideCount', Math.max(1, parseInt(e.target.value) || 1))}
                                className="w-14 h-8 px-2 rounded-lg text-sm text-center bg-card text-foreground border border-border outline-none focus:border-primary"
                              />
                              <span className="text-micro text-muted-foreground">页</span>
                            </div>
                            <button
                              onClick={() => removeSection(i)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AI Config */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-caption font-medium text-foreground mb-1.5 block">风格预设</label>
                        <div className="relative">
                          <select
                            value={vStylePreset}
                            onChange={(e) => setVStylePreset(e.target.value)}
                            className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none appearance-none cursor-pointer"
                          >
                            {Object.entries(STYLE_PRESETS).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        </div>
                      </div>

                      <div>
                        <label className="text-caption font-medium text-foreground mb-1.5 block">建议时长（分钟）</label>
                        <input
                          type="number"
                          min={1}
                          max={120}
                          value={vDuration}
                          onChange={(e) => setVDuration(Math.max(1, parseInt(e.target.value) || 15))}
                          className="w-full h-10 px-4 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    {/* Prompt hints */}
                    <div>
                      <label className="text-caption font-medium text-foreground mb-1.5 block">AI Prompt 策略提示</label>
                      <textarea
                        value={vPromptHints}
                        onChange={(e) => setVPromptHints(e.target.value)}
                        placeholder="告诉 AI 在生成内容时应遵循的策略，例如：使用数据驱动的表达方式，多用图表..."
                        rows={3}
                        className="w-full px-4 py-3 rounded-xl text-sm bg-secondary text-foreground border border-border outline-none transition-all resize-none placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/20"
                      />
                    </div>

                    {/* Sample points */}
                    <div>
                      <label className="text-caption font-medium text-foreground mb-1.5 block">示例要点</label>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        {vSamplePoints.map((pt, i) => (
                          <span key={i} className="flex items-center gap-1 px-2 py-0.5 rounded bg-secondary text-caption text-muted-foreground">
                            {pt}
                            <button onClick={() => removeSamplePoint(i)} className="text-muted-foreground hover:text-destructive cursor-pointer">
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          value={vSampleInput}
                          onChange={(e) => setVSampleInput(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSamplePoint())}
                          placeholder="输入示例要点，按 Enter 添加"
                          className="flex-1 h-8 px-3 rounded-lg text-caption bg-secondary text-foreground border border-border outline-none focus:border-primary placeholder:text-muted-foreground"
                        />
                        <Button variant="outline" size="sm" onClick={addSamplePoint} className="h-8">添加</Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* ---- Markdown Editor ---- */
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-2.5 rounded-lg bg-primary/5 border border-primary/10 text-micro text-primary">
                      <Info className="w-3.5 h-3.5 shrink-0" />
                      <span>直接编辑 Markdown 内容。使用 ## Instructions、## Template Structure、## Examples 等标准章节。</span>
                    </div>
                    <textarea
                      value={skill.content}
                      onChange={(e) => updateField('content', e.target.value)}
                      placeholder={`# 技能名称\n\n## Instructions\n\n在这里描述 AI 生成策略...\n\n## Template Structure\n\nTotal slides: 12 | Duration: 15 min | Style: business\n\n### 第一章 (3 slides)\n核心概念讲解\n\n## Examples\n\n- 示例要点1\n- 示例要点2`}
                      rows={20}
                      className="w-full px-4 py-3 rounded-xl text-sm bg-secondary text-foreground font-mono border border-border outline-none transition-all resize-y placeholder:text-muted-foreground focus:border-primary focus:ring-1 focus:ring-primary/20 leading-relaxed"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* ====== Attachments Section ====== */}
            <section className="rounded-xl border border-border bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold text-foreground">附件</h2>
                  <span className="text-micro text-muted-foreground">可选的参考文件</span>
                </div>
                <Button variant="outline" size="sm" onClick={addAttachment} className="gap-1.5 h-8">
                  <Plus className="w-3.5 h-3.5" />
                  添加附件
                </Button>
              </div>

              {skill.attachments.length === 0 ? (
                <p className="text-caption text-muted-foreground text-center py-4">
                  暂无附件。可添加 reference.md、examples.md 等参考文件。
                </p>
              ) : (
                <div className="space-y-3">
                  {skill.attachments.map((att, i) => (
                    <div key={i} className="rounded-lg border border-border p-4 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          value={att.filename}
                          onChange={(e) => updateAttachment(i, 'filename', e.target.value)}
                          className="flex-1 h-8 px-3 rounded-lg text-caption font-mono bg-secondary text-foreground border border-border outline-none focus:border-primary"
                          placeholder="reference.md"
                        />
                        <button
                          onClick={() => removeAttachment(i)}
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <textarea
                        value={att.content}
                        onChange={(e) => updateAttachment(i, 'content', e.target.value)}
                        placeholder="附件内容（Markdown 格式）..."
                        rows={4}
                        className="w-full px-3 py-2 rounded-lg text-caption font-mono bg-secondary text-foreground border border-border outline-none resize-y focus:border-primary placeholder:text-muted-foreground"
                      />
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* ====== Preview Panel ====== */}
          {showPreview && (
            <aside className="w-80 shrink-0 sticky top-24 h-fit hidden xl:block animate-fade-in">
              <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="px-4 py-3 bg-secondary/30 border-b border-border flex items-center gap-2">
                  <Code className="w-3.5 h-3.5 text-muted-foreground" />
                  <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider">SKILL.md Preview</h3>
                </div>
                <div className="p-4">
                  <pre className="text-[11px] leading-relaxed text-muted-foreground font-mono whitespace-pre-wrap break-words max-h-[60vh] overflow-y-auto">
                    {skillMdPreview}
                  </pre>
                </div>
              </div>

              {/* Mini card preview */}
              <div className="mt-4 rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
                <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider">卡片预览</h3>
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{skill.displayName || '未命名技能'}</p>
                    <p className="text-micro text-muted-foreground font-mono">{skill.name || 'skill-name'}</p>
                  </div>
                </div>
                <p className="text-micro text-muted-foreground line-clamp-3">{skill.description || '暂无描述'}</p>
                <div className="flex items-center gap-3 text-micro text-muted-foreground">
                  <span>{totalSlides} 页</span>
                  <span>{vDuration} 分钟</span>
                  <span>{STYLE_PRESETS[vStylePreset] || vStylePreset}</span>
                </div>
                {/* Structure bars */}
                <div className="space-y-1">
                  {vSections.map((sec, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary/40"
                          style={{ width: `${(sec.slideCount / Math.max(totalSlides, 1)) * 100}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-muted-foreground shrink-0 w-16 truncate">{sec.title}</span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </main>
    </div>
  )
}
