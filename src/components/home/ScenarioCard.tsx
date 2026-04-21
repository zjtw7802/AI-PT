import { type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'
import { ArrowRight } from 'lucide-react'

interface ScenarioCardProps {
  title: string
  subtitle: string
  description: string
  icon: ReactNode
  gradient: 'document' | 'guided' | 'beautify'
  route: string
  index: number
  features: string[]
}

const gradientMap = {
  document: {
    iconBg: 'bg-gradient-document',
    border: 'hover:border-[hsl(var(--accent-blue)/0.3)]',
    dot: 'bg-[hsl(var(--accent-blue))]',
    text: 'text-gradient-document',
  },
  guided: {
    iconBg: 'bg-gradient-guided',
    border: 'hover:border-[hsl(var(--accent-violet)/0.3)]',
    dot: 'bg-[hsl(var(--accent-violet))]',
    text: 'text-gradient-guided',
  },
  beautify: {
    iconBg: 'bg-gradient-beautify',
    border: 'hover:border-[hsl(var(--accent-rose)/0.3)]',
    dot: 'bg-[hsl(var(--accent-rose))]',
    text: 'text-gradient-beautify',
  },
}

const delays = ['animate-slide-up-delay-1', 'animate-slide-up-delay-2', 'animate-slide-up-delay-3']

export function ScenarioCard({ title, subtitle, description, icon, gradient, route, index, features }: ScenarioCardProps) {
  const navigate = useNavigate()
  const g = gradientMap[gradient]

  return (
    <div
      onClick={() => navigate(route)}
      className={cn(
        "group relative flex flex-col rounded-2xl border border-border bg-card p-6 cursor-pointer",
        "transition-all duration-300 ease-out",
        "hover:-translate-y-1 hover:shadow-lg",
        g.border,
        delays[index]
      )}
    >
      {/* Header */}
      <div className="flex items-center gap-3 mb-3">
        <div className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
          "transition-transform duration-300 group-hover:scale-110",
          g.iconBg
        )}>
          {icon}
        </div>
        <div>
          <span className={cn("text-micro uppercase tracking-wider", g.text)}>{subtitle}</span>
          <h3 className="text-sm font-semibold text-card-foreground leading-tight">{title}</h3>
        </div>
      </div>

      {/* Description */}
      <p className="text-caption text-muted-foreground mb-4 leading-relaxed">{description}</p>

      {/* Features */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {features.map((f, i) => (
          <span key={i} className="px-2 py-0.5 rounded-md text-micro bg-secondary text-muted-foreground">{f}</span>
        ))}
      </div>

      {/* CTA */}
      <div className="flex items-center gap-1.5 text-caption font-medium text-foreground group-hover:gap-2.5 transition-all mt-auto">
        <span>开始</span>
        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
      </div>
    </div>
  )
}