import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  ArrowLeft, FileText, MessageSquareText, Palette, Clock,
  Trash2, Eye, Search, SlidersHorizontal, Plus,
  ArrowUpDown, ArrowDownAZ, CalendarDays, Sparkles,
  AlertTriangle, FolderOpen
} from 'lucide-react'

/* ---------- types ---------- */
interface HistoryItem {
  id: string
  title: string
  type: 'document' | 'guided' | 'beautify'
  createdAt: string
  timestamp: number // for sorting
  slideCount: number
  status: 'completed' | 'draft'
  theme: string
}

type SortBy = 'date-desc' | 'date-asc' | 'name-asc' | 'slides-desc'

const TYPE_MAP = {
  document: { label: '文档驱动', icon: FileText, gradient: 'bg-gradient-document' },
  guided: { label: '引导创建', icon: MessageSquareText, gradient: 'bg-gradient-guided' },
  beautify: { label: '美化升级', icon: Palette, gradient: 'bg-gradient-beautify' },
}

const SORT_OPTIONS: { value: SortBy; label: string; icon: typeof Clock }[] = [
  { value: 'date-desc', label: '最近创建', icon: CalendarDays },
  { value: 'date-asc', label: '最早创建', icon: CalendarDays },
  { value: 'name-asc', label: '名称排序', icon: ArrowDownAZ },
  { value: 'slides-desc', label: '页数最多', icon: SlidersHorizontal },
]

const MOCK_HISTORY: HistoryItem[] = [
  { id: '1', title: 'Q1 财务分析汇报', type: 'guided', createdAt: '2026-04-21 15:30', timestamp: 1745219400, slideCount: 13, status: 'completed', theme: '商务蓝' },
  { id: '2', title: '年度预算规划方案', type: 'document', createdAt: '2026-04-20 10:15', timestamp: 1745114100, slideCount: 18, status: 'completed', theme: '简约白' },
  { id: '3', title: '新产品发布会演示', type: 'guided', createdAt: '2026-04-18 16:45', timestamp: 1744964700, slideCount: 22, status: 'draft', theme: '活力橙' },
  { id: '4', title: '部门年终总结', type: 'beautify', createdAt: '2026-04-15 09:00', timestamp: 1744682400, slideCount: 15, status: 'completed', theme: '科技灰' },
  { id: '5', title: '投资人路演 Deck', type: 'guided', createdAt: '2026-04-12 14:20', timestamp: 1744442400, slideCount: 20, status: 'completed', theme: '商务蓝' },
  { id: '6', title: '团队季度 OKR 复盘', type: 'document', createdAt: '2026-04-10 11:30', timestamp: 1744259400, slideCount: 10, status: 'draft', theme: '简约白' },
]

/* ========== COMPONENT ========== */
export function HistoryPage() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'document' | 'guided' | 'beautify'>('all')
  const [sortBy, setSortBy] = useState<SortBy>('date-desc')
  const [showSortMenu, setShowSortMenu] = useState(false)
  const [items, setItems] = useState(MOCK_HISTORY)

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<HistoryItem | null>(null)

  const filtered = useMemo(() => {
    let result = items.filter(item => {
      if (filter !== 'all' && item.type !== filter) return false
      if (search && !item.title.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })

    // Sort
    switch (sortBy) {
      case 'date-desc':
        result.sort((a, b) => b.timestamp - a.timestamp)
        break
      case 'date-asc':
        result.sort((a, b) => a.timestamp - b.timestamp)
        break
      case 'name-asc':
        result.sort((a, b) => a.title.localeCompare(b.title, 'zh'))
        break
      case 'slides-desc':
        result.sort((a, b) => b.slideCount - a.slideCount)
        break
    }

    return result
  }, [items, filter, search, sortBy])

  const requestDelete = (item: HistoryItem) => {
    setPendingDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = () => {
    if (!pendingDelete) return
    setItems(prev => prev.filter(it => it.id !== pendingDelete.id))
    toast({ type: 'success', title: '已删除', description: pendingDelete.title })
    setPendingDelete(null)
  }

  const currentSortLabel = SORT_OPTIONS.find(s => s.value === sortBy)?.label || '最近创建'

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-16 container mx-auto px-6 py-8 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4" />
              首页
            </Button>
            <div className="w-px h-5 bg-border" />
            <h1 className="text-heading text-foreground">历史记录</h1>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-caption text-muted-foreground">{items.length} 个项目</p>
          </div>
        </div>

        {/* Search & Filter & Sort */}
        <div className="flex items-center gap-3 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索项目名称..."
              className="w-full h-10 pl-10 pr-4 rounded-xl text-sm bg-secondary text-foreground border border-border focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all placeholder:text-muted-foreground"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <span className="text-micro">清除</span>
              </button>
            )}
          </div>

          {/* Type filter */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-secondary border border-border">
            {([['all', '全部'], ['document', '文档'], ['guided', '引导'], ['beautify', '美化']] as const).map(([val, label]) => (
              <button
                key={val}
                onClick={() => setFilter(val)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-caption font-medium transition-all duration-200 cursor-pointer",
                  filter === val
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Sort dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowSortMenu(v => !v)}
              className={cn(
                "flex items-center gap-1.5 px-3 h-10 rounded-xl border text-caption font-medium transition-all cursor-pointer",
                showSortMenu ? "border-primary bg-primary/5 text-primary" : "border-border bg-secondary text-muted-foreground hover:text-foreground"
              )}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{currentSortLabel}</span>
            </button>
            {showSortMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowSortMenu(false)} />
                <div className="absolute right-0 top-full mt-1 w-44 rounded-xl border border-border bg-card shadow-lg z-50 py-1 animate-scale-in">
                  {SORT_OPTIONS.map((opt) => {
                    const Icon = opt.icon
                    return (
                      <button
                        key={opt.value}
                        onClick={() => { setSortBy(opt.value); setShowSortMenu(false) }}
                        className={cn(
                          "w-full flex items-center gap-2.5 px-3 py-2 text-sm transition-colors cursor-pointer",
                          sortBy === opt.value
                            ? "text-primary bg-primary/5"
                            : "text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {opt.label}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Results info */}
        {search && (
          <p className="text-caption text-muted-foreground mb-4">
            找到 {filtered.length} 个匹配"{search}"的项目
          </p>
        )}

        {/* List */}
        {filtered.length === 0 ? (
          <div className="text-center py-20 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center mx-auto">
              <FolderOpen className="w-8 h-8 text-muted-foreground/40" />
            </div>
            <div>
              <p className="text-body font-medium text-foreground mb-1">
                {search ? '没有找到匹配的项目' : items.length === 0 ? '还没有任何项目' : '当前筛选无结果'}
              </p>
              <p className="text-caption text-muted-foreground">
                {search
                  ? '尝试修改搜索关键词或清除筛选条件'
                  : items.length === 0
                    ? '创建你的第一个 AI 演示文稿'
                    : '尝试切换到「全部」查看所有项目'}
              </p>
            </div>
            {items.length === 0 && (
              <Button variant="premium" onClick={() => navigate('/')} className="gap-2 mt-2">
                <Sparkles className="w-4 h-4" />
                开始创建
              </Button>
            )}
            {search && (
              <Button variant="outline" onClick={() => { setSearch(''); setFilter('all') }} className="gap-2 mt-2">
                清除筛选条件
              </Button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => {
              const typeInfo = TYPE_MAP[item.type]
              const Icon = typeInfo.icon
              return (
                <div
                  key={item.id}
                  className="group flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:shadow-md hover:border-border/80 transition-all duration-200 cursor-pointer"
                  onClick={() => navigate('/preview')}
                >
                  {/* Type icon */}
                  <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0", typeInfo.gradient)}>
                    <Icon className="w-5 h-5 text-primary-foreground" />
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <h3 className="text-sm font-semibold text-foreground truncate">{item.title}</h3>
                      {item.status === 'draft' && (
                        <span className="px-1.5 py-0.5 rounded text-micro bg-warning/10 text-warning border border-warning/20 shrink-0">
                          草稿
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-micro text-muted-foreground">
                      <span>{typeInfo.label}</span>
                      <span>•</span>
                      <span>{item.slideCount} 页</span>
                      <span>•</span>
                      <span>{item.theme}</span>
                    </div>
                  </div>

                  {/* Time */}
                  <div className="flex items-center gap-1.5 text-micro text-muted-foreground shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    {item.createdAt}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate('/preview') }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground cursor-pointer"
                      title="查看预览"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); requestDelete(item) }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive cursor-pointer"
                      title="删除项目"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Create new CTA at bottom */}
        {items.length > 0 && (
          <div className="mt-8 text-center">
            <Button variant="outline" onClick={() => navigate('/')} className="gap-2">
              <Plus className="w-4 h-4" />
              创建新的演示文稿
            </Button>
          </div>
        )}
      </main>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onClose={() => { setDeleteDialogOpen(false); setPendingDelete(null) }}
        onConfirm={confirmDelete}
        title="删除项目"
        description={`确定要删除「${pendingDelete?.title}」吗？此操作不可撤销。`}
        confirmLabel="删除"
        variant="danger"
        icon={
          <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-destructive" />
          </div>
        }
      />
    </div>
  )
}
