import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import { loadSkills, deleteSkill, exportSkill, exportSkillFilename, importSkill, importSkillFromZip, saveSkill } from '@/lib/store'
import { SKILL_CATEGORIES, STYLE_PRESETS } from '@/lib/types'
import type { Skill } from '@/lib/types'
import { parseSkillContentMeta } from '@/lib/skill-parser'
import {
  ArrowLeft, Search, Plus, Upload, Download, Trash2, Edit3,
  BarChart3, Rocket, Target, TrendingUp, GraduationCap, Lightbulb,
  Zap, Layers, Sparkles, Clock, Tag, AlertTriangle, Copy, FileText
} from 'lucide-react'

/* Icon mapping */
const ICON_MAP: Record<string, typeof BarChart3> = {
  BarChart3, Rocket, Target, TrendingUp, GraduationCap, Lightbulb,
  Zap, Layers, Sparkles,
}

function getIcon(name: string) {
  return ICON_MAP[name] || Sparkles
}

/* ========== COMPONENT ========== */
export function SkillsPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [authorFilter, setAuthorFilter] = useState<'all' | 'system' | 'user'>('all')
  const [skills, setSkills] = useState<Skill[]>(loadSkills)
  const [viewDetail, setViewDetail] = useState<Skill | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<Skill | null>(null)

  const filtered = useMemo(() => {
    return skills.filter(s => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
      if (authorFilter !== 'all' && s.author !== authorFilter) return false
      if (search) {
        const q = search.toLowerCase()
        const matchName = s.displayName.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
        const matchTag = s.tags.some(t => t.includes(search))
        if (!matchName && !matchTag) return false
      }
      return true
    })
  }, [skills, search, categoryFilter, authorFilter])

  const userSkillCount = skills.filter(s => s.author === 'user').length

  const requestDelete = (skill: Skill) => {
    setPendingDelete(skill)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = () => {
    if (!pendingDelete) return
    deleteSkill(pendingDelete.id)
    setSkills(loadSkills())
    toast({ type: 'success', title: '技能已删除', description: pendingDelete.displayName })
    setPendingDelete(null)
    if (viewDetail?.id === pendingDelete.id) setViewDetail(null)
  }

  const handleExport = (skill: Skill) => {
    const md = exportSkill(skill)
    const filename = exportSkillFilename(skill)
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
    toast({ type: 'success', title: '技能已导出', description: filename })
  }

  const handleImport = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.md,.json,.zip'
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) return

      // ZIP skill package
      if (file.name.endsWith('.zip')) {
        try {
          const skill = await importSkillFromZip(file)
          saveSkill(skill)
          setSkills(loadSkills())
          toast({
            type: 'success',
            title: `技能"${skill.displayName}"导入成功`,
            description: skill.attachments.length > 0
              ? `包含 ${skill.attachments.length} 个附件`
              : undefined,
          })
        } catch (err) {
          const isQuotaError = err instanceof Error && err.message.includes('存储空间不足')
          toast({
            type: 'error',
            title: isQuotaError ? '存储空间不足' : 'ZIP 导入失败',
            description: err instanceof Error ? err.message : '请检查 ZIP 包格式',
          })
        }
        return
      }

      // .md / .json (synchronous text import)
      const reader = new FileReader()
      reader.onload = (ev) => {
        const text = ev.target?.result as string
        const skill = importSkill(text)
        if (skill) {
          saveSkill(skill)
          setSkills(loadSkills())
          toast({ type: 'success', title: '技能导入成功', description: skill.displayName || skill.name })
        } else {
          toast({ type: 'error', title: '导入失败', description: '不支持的文件格式。请使用 SKILL.md 标准格式、JSON 格式或 ZIP 技能包。' })
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleUseSkill = (skill: Skill) => {
    navigate('/create/guided', { state: { initialGoal: `使用「${skill.displayName}」技能创建演示文稿`, skill } })
  }

  /** Get parsed meta from skill content (memoized per skill) */
  const getSkillMeta = (skill: Skill) => {
    return parseSkillContentMeta(skill.content)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-16 container mx-auto px-6 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
              首页
            </Button>
            <div className="w-px h-5 bg-border" />
            <div>
              <h1 className="text-heading text-foreground">技能广场</h1>
              <p className="text-caption text-muted-foreground">浏览、创建和管理 PPT 生成技能（SKILL.md 标准）</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleImport} className="gap-1.5">
              <Upload className="w-4 h-4" />
              导入技能
            </Button>
            <Button variant="premium" size="sm" onClick={() => navigate('/skills/create')} className="gap-1.5">
              <Plus className="w-4 h-4" />
              创建技能
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8 max-w-lg">
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{skills.length}</p>
            <p className="text-micro text-muted-foreground">全部技能</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-primary">{skills.filter(s => s.author === 'system').length}</p>
            <p className="text-micro text-muted-foreground">内置技能</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 text-center">
            <p className="text-2xl font-bold text-[hsl(var(--accent-violet))]">{userSkillCount}</p>
            <p className="text-micro text-muted-foreground">我的技能</p>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="flex-1 min-w-[200px] max-w-md relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索技能名称或标签..."
              className="w-full h-10 pl-10 pr-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {[
              ['all', '全部'],
              ...Object.entries(SKILL_CATEGORIES).map(([k, v]) => [k, v.label]),
            ].map(([val, label]) => (
              <button
                key={val}
                onClick={() => setCategoryFilter(val)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-caption font-medium transition-all duration-200 cursor-pointer",
                  categoryFilter === val
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {([['all', '全部'], ['system', '内置'], ['user', '我的']] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setAuthorFilter(val)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-caption font-medium transition-all duration-200 cursor-pointer",
                  authorFilter === val
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-6">
          {/* Skills grid */}
          <div className="flex-1">
            {filtered.length === 0 ? (
              <div className="text-center py-20">
                <Layers className="w-12 h-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-body font-medium text-foreground mb-1">
                  {search ? '没有匹配的技能' : '暂无自定义技能'}
                </p>
                <p className="text-caption text-muted-foreground mb-4">
                  {search ? '尝试修改搜索关键词' : '点击右上角创建你的第一个技能'}
                </p>
                {!search && (
                  <Button variant="outline" onClick={() => navigate('/skills/create')} className="gap-2">
                    <Plus className="w-4 h-4" />
                    创建技能
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filtered.map((skill) => {
                  const Icon = getIcon(skill.icon)
                  const cat = SKILL_CATEGORIES[skill.category]
                  const meta = getSkillMeta(skill)
                  return (
                    <div
                      key={skill.id}
                      className={cn(
                        "group relative rounded-xl border border-border bg-card p-5 cursor-pointer",
                        "hover:shadow-lg hover:border-primary/20 transition-all duration-200",
                        viewDetail?.id === skill.id && "border-primary shadow-glow-primary"
                      )}
                      onClick={() => setViewDetail(skill)}
                    >
                      {/* Header */}
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${cat.color}15`, color: cat.color }}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-foreground truncate">{skill.displayName}</h3>
                            {skill.author === 'system' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary shrink-0">内置</span>
                            )}
                          </div>
                          <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{skill.name}</p>
                        </div>
                      </div>

                      {/* Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border text-muted-foreground" style={{ borderColor: `${cat.color}30`, color: cat.color }}>
                          {cat.label}
                        </span>
                        {skill.tags.slice(0, 3).map((tag) => (
                          <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-full bg-secondary text-muted-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center gap-4 text-micro text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Layers className="w-3 h-3" />
                          {meta.suggestedSlides} 页
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {meta.suggestedDuration} 分钟
                        </span>
                        <span>{STYLE_PRESETS[meta.stylePreset] || meta.stylePreset}</span>
                      </div>

                      {/* Actions */}
                      <div className="absolute top-3 right-3 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {skill.author === 'user' && (
                          <>
                            <button
                              onClick={(e) => { e.stopPropagation(); navigate(`/skills/edit/${skill.id}`) }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                              title="编辑"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); requestDelete(skill) }}
                              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive cursor-pointer"
                              title="删除"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleExport(skill) }}
                          className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                          title="导出为 SKILL.md"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Detail panel */}
          {viewDetail && (() => {
            const detailMeta = getSkillMeta(viewDetail)
            return (
              <aside className="w-80 shrink-0 sticky top-24 h-fit hidden lg:block animate-fade-in">
                <div className="rounded-xl border border-border bg-card p-5 space-y-5">
                  {/* Header */}
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center"
                      style={{
                        backgroundColor: `${SKILL_CATEGORIES[viewDetail.category].color}15`,
                        color: SKILL_CATEGORIES[viewDetail.category].color,
                      }}
                    >
                      {(() => { const I = getIcon(viewDetail.icon); return <I className="w-6 h-6" /> })()}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-foreground">{viewDetail.displayName}</h3>
                      <p className="text-micro text-muted-foreground font-mono">{viewDetail.name}</p>
                      <p className="text-micro text-muted-foreground">
                        {viewDetail.author === 'system' ? '系统内置' : '自定义'} · {SKILL_CATEGORIES[viewDetail.category].label}
                      </p>
                    </div>
                  </div>

                  <p className="text-caption text-muted-foreground">{viewDetail.description}</p>

                  {/* Template structure */}
                  {detailMeta.sections.length > 0 && (
                    <div>
                      <h4 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-2">大纲结构</h4>
                      <div className="space-y-1.5">
                        {detailMeta.sections.map((sec, i) => (
                          <div key={i} className="flex items-center gap-2 text-caption">
                            <span className="w-5 h-5 rounded bg-secondary flex items-center justify-center text-[10px] text-muted-foreground shrink-0">{i + 1}</span>
                            <span className="text-foreground font-medium flex-1">{sec.title}</span>
                            <span className="text-muted-foreground">{sec.slideCount}页</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Prompt hints */}
                  {detailMeta.promptHints && (
                    <div>
                      <h4 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-2">AI 策略提示</h4>
                      <p className="text-caption text-muted-foreground bg-secondary/50 p-3 rounded-lg italic">
                        &ldquo;{detailMeta.promptHints}&rdquo;
                      </p>
                    </div>
                  )}

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5">
                    {viewDetail.tags.map((tag) => (
                      <span key={tag} className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-secondary text-muted-foreground">
                        <Tag className="w-2.5 h-2.5" />
                        {tag}
                      </span>
                    ))}
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-2">
                    <Button variant="premium" className="w-full gap-2" onClick={() => handleUseSkill(viewDetail)}>
                      <Sparkles className="w-4 h-4" />
                      使用此技能
                    </Button>
                    <div className="flex gap-2">
                      <Button variant="outline" className="flex-1 gap-1.5" size="sm" onClick={() => handleExport(viewDetail)}>
                        <FileText className="w-3.5 h-3.5" />
                        .skill.md
                      </Button>
                      {viewDetail.author === 'user' ? (
                        <Button variant="outline" className="flex-1 gap-1.5" size="sm" onClick={() => navigate(`/skills/edit/${viewDetail.id}`)}>
                          <Edit3 className="w-3.5 h-3.5" />
                          编辑
                        </Button>
                      ) : (
                        <Button variant="outline" className="flex-1 gap-1.5" size="sm" onClick={() => {
                          // Duplicate as user skill
                          const dup: Skill = {
                            ...viewDetail,
                            id: 'fork_' + Date.now(),
                            displayName: viewDetail.displayName + '（副本）',
                            name: viewDetail.name + '-copy',
                            author: 'user',
                            usageCount: 0,
                            createdAt: new Date().toISOString().split('T')[0],
                          }
                          saveSkill(dup)
                          setSkills(loadSkills())
                          toast({ type: 'success', title: '已复制为自定义技能' })
                        }}>
                          <Copy className="w-3.5 h-3.5" />
                          复制
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            )
          })()}
        </div>
      </main>

      {/* Delete dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setPendingDelete(null) }}
        onConfirm={confirmDelete}
        title="删除技能"
        description={`确定要删除「${pendingDelete?.displayName}」吗？此操作不可撤销。`}
        confirmLabel="删除"
        variant="danger"
        icon={<div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center"><AlertTriangle className="w-6 h-6 text-destructive" /></div>}
      />
    </div>
  )
}
