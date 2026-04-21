import { useMemo } from 'react'
import { cn } from '@/lib/utils'
import { LayoutTemplate, Clock, FileText, ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { type Section, getStoryPhase, formatDuration, smoothLine } from './types'

interface StoryArcProps {
  sections: Section[]
  collapsed: boolean
  onToggleCollapse: () => void
  onAddSection: () => void
  onScrollToSection: (sectionId: string) => void
}

const ARC_PAD_X = 25
const NODE_SPACING = 55

export function StoryArc({
  sections,
  collapsed,
  onToggleCollapse,
  onAddSection,
  onScrollToSection,
}: StoryArcProps) {
  const totalSlides = sections.reduce((acc, s) => acc + s.slides.length, 0)
  const totalDuration = sections.reduce((acc, s) => acc + s.slides.reduce((a, sl) => a + sl.duration, 0), 0)

  const sectionIds = sections.map(s => s.id).join(',')

  const svgWidth = useMemo(() => {
    const minW = 400
    const needed = ARC_PAD_X * 2 + Math.max(1, sections.length - 1) * NODE_SPACING
    return Math.max(minW, needed)
  }, [sections.length])

  const arcPoints = useMemo(() => {
    const padY = 12, h = 50
    const w = svgWidth - ARC_PAD_X * 2
    return sections.map((s, i) => {
      const phase = getStoryPhase(i, sections.length)
      return {
        id: s.id,
        x: ARC_PAD_X + (sections.length === 1 ? w / 2 : (i / (sections.length - 1)) * w),
        y: padY + h * (1 - phase.intensity),
      }
    })
    // Only s.id and sections.length are read inside; sectionIds (joined ids string) captures both.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionIds, svgWidth])

  const linePath = useMemo(() => smoothLine(arcPoints), [arcPoints])

  const areaPath = useMemo(() => {
    if (arcPoints.length < 2) return ''
    const bottomY = 68
    return `${linePath}L${arcPoints[arcPoints.length - 1].x},${bottomY}L${arcPoints[0].x},${bottomY}Z`
  }, [arcPoints, linePath])

  return (
    <div className={cn(
      "sticky top-0 z-20 bg-background/95 backdrop-blur-sm px-6 shadow-[0_2px_8px_-2px_hsl(var(--foreground)/0.06)] transition-all duration-300",
      collapsed ? "pt-2 pb-2" : "pt-4 pb-2"
    )}>
      <div className="max-w-3xl mx-auto">
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">

          {/* Header row (always visible) */}
          <div className="flex items-center justify-between px-5 py-2.5">
            <button
              onClick={onToggleCollapse}
              className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity"
            >
              {collapsed
                ? <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                : <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />}
              <span className="text-sm font-semibold text-foreground">叙事弧线</span>
              {collapsed && (
                <span className="text-micro text-muted-foreground/60">点击展开</span>
              )}
            </button>
            <div className="flex items-center gap-4 text-micro text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <LayoutTemplate className="w-3.5 h-3.5" />
                {totalSlides} 张
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {formatDuration(totalDuration)}
              </span>
              <span className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                {sections.length} 章节
              </span>
              <div className="w-px h-3.5 bg-border" />
              <button
                onClick={onAddSection}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-micro font-medium text-primary hover:bg-primary/10 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                添加章节
              </button>
            </div>
          </div>

          {/* Expandable content: SVG + labels */}
          <div
            className="transition-all duration-300 overflow-hidden"
            style={{ maxHeight: collapsed ? 0 : 200, opacity: collapsed ? 0 : 1 }}
          >
            {/* Horizontally scrollable when many sections */}
            <div className="overflow-x-auto overflow-y-hidden px-3 pb-1" style={{ scrollbarWidth: 'thin' }}>
              <div style={{ minWidth: svgWidth }}>
                {/* SVG curve + labels (all in SVG for pixel-perfect alignment) */}
                <svg viewBox={`0 0 ${svgWidth} 105`} className="w-full" style={{ height: 115 }}>
                  <defs>
                    <linearGradient id="arc-gradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.12" />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                    </linearGradient>
                    <style>{`
                      .arc-path { transition: d 0.4s ease-out; }
                      .arc-node { transition: cx 0.4s ease-out, cy 0.4s ease-out; }
                      .arc-node-enter { animation: arcPop 0.45s ease-out; }
                      @keyframes arcPop {
                        0%   { r: 0; opacity: 0; }
                        60%  { r: 13; opacity: 1; }
                        100% { r: 10; opacity: 1; }
                      }
                      .arc-label { transition: x 0.4s ease-out; }
                    `}</style>
                  </defs>
                  {[0.25, 0.5, 0.75].map(r => (
                    <line key={r} x1="20" y1={12 + 50 * (1 - r)} x2={svgWidth - 20} y2={12 + 50 * (1 - r)} stroke="hsl(var(--border))" strokeWidth="0.5" strokeDasharray="4 4" />
                  ))}
                  {arcPoints.length >= 2 && <path className="arc-path" d={areaPath} fill="url(#arc-gradient)" />}
                  {arcPoints.length >= 2 && (
                    <path className="arc-path" d={linePath} fill="none" stroke="hsl(var(--primary))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  {arcPoints.map((p, i) => {
                    const phase = getStoryPhase(i, sections.length)
                    return (
                      <g key={p.id} className="cursor-pointer" onClick={() => onScrollToSection(sections[i].id)}>
                        <circle cx={p.x} cy={p.y} r="18" fill="transparent" className="arc-node" />
                        <circle cx={p.x} cy={p.y} r="14" fill={`hsl(var(${phase.colorVar}))`} opacity="0.08" className="arc-node" />
                        <circle cx={p.x} cy={p.y} r="10" fill="hsl(var(--card))" stroke={`hsl(var(${phase.colorVar}))`} strokeWidth="2" className="arc-node arc-node-enter" />
                        <text x={p.x} y={p.y + 1} textAnchor="middle" dominantBaseline="central" className="arc-node" style={{ fontSize: '9px', pointerEvents: 'none' }}>{phase.emoji}</text>
                        {/* Phase label + section title directly below node */}
                        <text className="arc-label" x={p.x} y={82} textAnchor="middle" style={{ fontSize: '9px', fontWeight: 600, fill: `hsl(var(${phase.colorVar}))`, pointerEvents: 'none' }}>{phase.label}</text>
                        <text className="arc-label" x={p.x} y={96} textAnchor="middle" style={{ fontSize: '9px', fill: 'hsl(var(--muted-foreground))', opacity: 0.5, pointerEvents: 'none' }}>{sections[i].title}</text>
                      </g>
                    )
                  })}
                  <text x="12" y="16" fill="hsl(var(--muted-foreground))" style={{ fontSize: '7px' }} opacity="0.4">高</text>
                  <text x="12" y="64" fill="hsl(var(--muted-foreground))" style={{ fontSize: '7px' }} opacity="0.4">低</text>
                </svg>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
