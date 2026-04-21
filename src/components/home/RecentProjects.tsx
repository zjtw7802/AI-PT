import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { Clock, FileText, MessageSquareText, Palette, ArrowRight, History, Sparkles } from 'lucide-react'

interface RecentItem {
  id: string
  title: string
  type: 'document' | 'guided' | 'beautify'
  time: string
  slides: number
}

const TYPE_INFO = {
  document: { icon: FileText, gradient: 'bg-gradient-document', label: '文档驱动' },
  guided: { icon: MessageSquareText, gradient: 'bg-gradient-guided', label: '引导创建' },
  beautify: { icon: Palette, gradient: 'bg-gradient-beautify', label: '美化升级' },
}

const RECENT: RecentItem[] = [
  { id: '1', title: 'Q1 财务分析汇报', type: 'guided', time: '1小时前', slides: 13 },
  { id: '2', title: '年度预算规划方案', type: 'document', time: '昨天', slides: 18 },
  { id: '3', title: '新产品发布会演示', type: 'guided', time: '3天前', slides: 22 },
  { id: '4', title: '部门季度复盘', type: 'document', time: '5天前', slides: 15 },
  { id: '5', title: '团队培训课件', type: 'beautify', time: '1周前', slides: 28 },
]

export function RecentProjects() {
  const navigate = useNavigate()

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
        {RECENT.length === 0 ? (
          <div className="text-center py-12">
            <History className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-caption text-muted-foreground/50">暂无项目</p>
          </div>
        ) : (
          RECENT.map((item) => {
            const info = TYPE_INFO[item.type]
            const Icon = info.icon
            return (
              <button
                key={item.id}
                onClick={() => navigate('/preview')}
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
                    {item.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 text-[11px] text-muted-foreground/60">
                    <span>{info.label}</span>
                    <span>·</span>
                    <span>{item.slides} 页</span>
                    <span>·</span>
                    <Clock className="w-3 h-3" />
                    <span>{item.time}</span>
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
