import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { useProjectStore } from '@/lib/project-store'
import { Clock, FileText, MessageSquareText, Palette, ArrowRight, History, Sparkles } from 'lucide-react'

const TYPE_INFO: Record<string, { icon: typeof FileText; gradient: string; label: string }> = {
  document: { icon: FileText, gradient: 'bg-gradient-document', label: '文档驱动' },
  guided: { icon: MessageSquareText, gradient: 'bg-gradient-guided', label: '引导创建' },
  'ppt-optimize': { icon: Palette, gradient: 'bg-gradient-beautify', label: '美化升级' },
  template: { icon: FileText, gradient: 'bg-gradient-document', label: '模板创建' },
  blank: { icon: FileText, gradient: 'bg-gradient-document', label: '空白创建' },
}

function formatRelativeTime(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime()
  if (isNaN(diff) || diff < 0) return '刚刚'
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return '刚刚'
  if (mins < 60) return `${mins}分钟前`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}小时前`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}天前`
  const weeks = Math.floor(days / 7)
  if (weeks < 4) return `${weeks}周前`
  return `${Math.floor(days / 30)}个月前`
}

export function RecentProjects() {
  const navigate = useNavigate()
  const recentProjects = useProjectStore(s => s.recentProjects)
  const loadProject = useProjectStore(s => s.loadProject)

  // Show up to 5 most recent
  const items = recentProjects.slice(0, 5)

  const handleOpen = (projectId: string) => {
    const loaded = loadProject(projectId)
    if (loaded) {
      // Navigate to the appropriate page based on project status
      const project = recentProjects.find(p => p.id === projectId)
      if (project) {
        switch (project.status) {
          case 'collecting':
            navigate(project.source === 'guided' ? '/create/guided' : '/create/document')
            break
          case 'outline':
            navigate('/outline')
            break
          case 'preview':
          case 'exported':
            navigate('/preview')
            break
          default:
            navigate('/outline')
        }
      }
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">最近项目</h3>
        </div>
        <button
          onClick={() => navigate('/history')}
          className="flex items-center gap-0.5 text-micro text-muted-foreground hover:text-primary transition-colors cursor-pointer"
        >
          全部 <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Project list */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-1.5">
        {items.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-caption text-muted-foreground/50">暂无项目</p>
          </div>
        ) : (
          items.map((project) => {
            const info = TYPE_INFO[project.source] ?? TYPE_INFO.guided
            const Icon = info.icon
            const slideCount = project.sections.reduce((acc, s) => acc + s.slides.length, 0)
            return (
              <button
                key={project.id}
                onClick={() => handleOpen(project.id)}
                className={cn(
                  "w-full flex items-start gap-3 p-3 rounded-xl text-left",
                  "hover:bg-accent/50 transition-all duration-200 cursor-pointer group"
                )}
              >
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", info.gradient)}>
                  <Icon className="w-3.5 h-3.5 text-primary-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground group-hover:text-primary transition-colors truncate leading-snug">
                    {project.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground/60">
                    <span>{info.label}</span>
                    <span>·</span>
                    <span>{slideCount} 页</span>
                    <span>·</span>
                    <Clock className="w-3 h-3" />
                    <span>{formatRelativeTime(project.updatedAt)}</span>
                  </div>
                </div>
              </button>
            )
          })
        )}
      </div>

      {/* Quick create hint */}
      <div className="px-4 pb-4 pt-2 border-t border-border">
        <button
          onClick={() => navigate('/create/guided')}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-border text-caption text-muted-foreground hover:text-primary hover:border-primary/30 hover:bg-primary/5 transition-all cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          新建项目
        </button>
      </div>
    </div>
  )
}
