import { type Section, getStoryPhase } from './types'

interface StoryGuidePanelProps {
  sections: Section[]
  onScrollToSection: (sectionId: string) => void
}

export function StoryGuidePanel({ sections, onScrollToSection }: StoryGuidePanelProps) {
  return (
    <aside className="w-72 border-l border-border p-5 overflow-y-auto hidden xl:block shrink-0">
      <h3 className="text-micro font-semibold text-muted-foreground uppercase tracking-wider mb-4">故事线指南</h3>
      <div className="space-y-3">
        {/* Story arc concept */}
        <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/10 space-y-2">
          <p className="font-medium text-primary text-sm">📖 叙事弧线</p>
          <p className="text-caption text-muted-foreground leading-relaxed">
            好的演讲像一个故事：先<strong className="text-foreground">吸引注意</strong>，再<strong className="text-foreground">铺设背景</strong>，然后推向<strong className="text-foreground">高潮</strong>，最后<strong className="text-foreground">收束留印</strong>。
          </p>
        </div>

        {/* Phase-specific tips - clickable to jump */}
        {sections.map((s, i) => {
          const phase = getStoryPhase(i, sections.length)
          return (
            <button
              key={s.id}
              onClick={() => onScrollToSection(s.id)}
              className="w-full text-left p-3 rounded-xl bg-secondary/50 space-y-1.5 cursor-pointer hover:bg-primary/5 hover:ring-1 hover:ring-primary/20 transition-all duration-200 group/tip"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm">{phase.emoji}</span>
                <span className="text-sm font-medium text-foreground group-hover/tip:text-primary transition-colors">{s.title}</span>
                <span
                  className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full ml-auto shrink-0"
                  style={{
                    color: `hsl(var(${phase.colorVar}))`,
                    backgroundColor: `hsl(var(${phase.colorVar}) / 0.1)`,
                  }}
                >
                  {phase.label}
                </span>
              </div>
              <p className="text-caption text-muted-foreground leading-relaxed">{phase.tip}</p>
            </button>
          )
        })}

        {/* Time allocation tip */}
        <div className="p-3.5 rounded-xl border border-warning/20 bg-warning/5 space-y-1.5">
          <p className="font-medium text-warning text-sm">⏱️ 时间分配</p>
          <p className="text-caption text-muted-foreground leading-relaxed">
            核心论述占 <strong className="text-foreground">40%</strong>，开场与结尾各 <strong className="text-foreground">10-15%</strong>，其余平均分配。
          </p>
        </div>

        {/* Operation tips */}
        <div className="p-3 rounded-xl bg-secondary/50 space-y-1.5">
          <p className="font-medium text-foreground text-sm">✍️ 快捷操作</p>
          <ul className="text-caption text-muted-foreground space-y-1">
            <li>• 拖拽章节圆形图标调整章节顺序</li>
            <li>• 悬停章节标题可上下移动章节</li>
            <li>• 拖拽卡片左侧手柄调整幻灯片顺序</li>
            <li>• 点击标题 / 要点直接编辑</li>
            <li>• 点击章节名称展开或折叠</li>
          </ul>
        </div>
      </div>
    </aside>
  )
}
