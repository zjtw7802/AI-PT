import { cn } from '@/lib/utils'

interface SummaryData {
  theme?: string
  audience?: string
  duration?: string
  keyPoints?: string[]
  style?: string
}

interface LivePreviewPanelProps {
  data: SummaryData
}

export function LivePreviewPanel({ data }: LivePreviewPanelProps) {
  const hasTheme = Boolean(data.theme)

  return (
    <div className="h-full flex flex-col">
      <div className="px-5 py-4 border-b border-border">
        <h3 className="text-sm font-semibold text-foreground">实时预览</h3>
        <p className="text-micro text-muted-foreground mt-0.5">随着信息完善动态更新</p>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {/* Cover slide preview */}
        <div className="space-y-2">
          <p className="text-micro text-muted-foreground font-medium">封面页</p>
          <div className="aspect-[16/10] rounded-lg border border-border overflow-hidden bg-[hsl(228,24%,8%)] relative flex flex-col items-center justify-center p-4">
            <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-primary" />
            {hasTheme ? (
              <>
                <p className="text-sm font-bold text-foreground text-center leading-tight">{data.theme}</p>
                {data.audience && (
                  <p className="text-micro text-muted-foreground mt-1.5">面向：{data.audience}</p>
                )}
                {data.duration && (
                  <p className="text-micro text-muted-foreground mt-0.5">{data.duration}</p>
                )}
              </>
            ) : (
              <div className="space-y-2 w-full px-4">
                <div className="h-2 bg-muted rounded-full w-3/4 mx-auto" />
                <div className="h-1.5 bg-muted/50 rounded-full w-1/2 mx-auto" />
              </div>
            )}
          </div>
        </div>

        {/* Structure preview */}
        <div className="space-y-2">
          <p className="text-micro text-muted-foreground font-medium">预计结构</p>
          <div className="space-y-1.5">
            {[
              { name: '封面', always: true },
              { name: '目录', always: hasTheme },
              { name: '背景分析', always: hasTheme },
              { name: '核心内容', always: Boolean(data.keyPoints?.length) },
              { name: '数据展示', always: Boolean(data.keyPoints?.length) },
              { name: '总结展望', always: hasTheme },
              { name: '谢谢 & Q&A', always: true },
            ].map((item, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center gap-2 px-3 py-1.5 rounded-lg text-micro transition-all duration-300",
                  item.always
                    ? "bg-secondary text-foreground"
                    : "bg-secondary/30 text-muted-foreground/50"
                )}
              >
                <span className="w-4 text-center text-muted-foreground">{i + 1}</span>
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Style preview */}
        {data.style && (
          <div className="space-y-2">
            <p className="text-micro text-muted-foreground font-medium">演示风格</p>
            <div className="px-3 py-2 rounded-lg bg-primary/10 border border-primary/20 text-caption text-primary">
              {data.style}
            </div>
          </div>
        )}

        {/* Collected info summary */}
        {hasTheme && (
          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-micro text-muted-foreground font-medium">已收集信息</p>
            <div className="space-y-1.5">
              {data.theme && (
                <div className="text-micro">
                  <span className="text-muted-foreground">主题：</span>
                  <span className="text-foreground">{data.theme}</span>
                </div>
              )}
              {data.audience && (
                <div className="text-micro">
                  <span className="text-muted-foreground">对象：</span>
                  <span className="text-foreground">{data.audience}</span>
                </div>
              )}
              {data.duration && (
                <div className="text-micro">
                  <span className="text-muted-foreground">时长：</span>
                  <span className="text-foreground">{data.duration}</span>
                </div>
              )}
              {data.keyPoints && data.keyPoints.length > 0 && (
                <div className="text-micro">
                  <span className="text-muted-foreground">重点：</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {data.keyPoints.map((p, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-secondary text-foreground text-micro">{p}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}