import { useNavigate } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface Template {
  id: string
  name: string
  category: string
  colors: { primary: string; bg: string; accent: string }
  slideCount: number
}

const TEMPLATES: Template[] = [
  { id: 't1', name: '季度财务汇报', category: '财务', colors: { primary: '#4F6BF6', bg: '#0B1120', accent: '#2A3A6E' }, slideCount: 12 },
  { id: 't2', name: '年度工作总结', category: '汇报', colors: { primary: '#8B5CF6', bg: '#0F0A1F', accent: '#3B2D6E' }, slideCount: 15 },
  { id: 't3', name: '产品方案介绍', category: '产品', colors: { primary: '#06B6D4', bg: '#051B20', accent: '#1A4050' }, slideCount: 18 },
  { id: 't4', name: '项目进展汇报', category: '项目', colors: { primary: '#F59E0B', bg: '#1A1208', accent: '#4A3A1A' }, slideCount: 10 },
  { id: 't5', name: '商业计划书', category: '商务', colors: { primary: '#EF4444', bg: '#1A0808', accent: '#4A1A1A' }, slideCount: 20 },
  { id: 't6', name: '培训课件', category: '教育', colors: { primary: '#10B981', bg: '#081A14', accent: '#1A4A3A' }, slideCount: 25 },
]

export function TemplateGallery() {
  const navigate = useNavigate()

  const handleSelect = (template: Template) => {
    navigate('/create/guided', { state: { initialGoal: template.name, templateId: template.id } })
  }

  return (
    <section className="max-w-4xl mx-auto py-8">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-subheading text-foreground">精选模板</h2>
        <button className="text-caption text-muted-foreground hover:text-primary transition-colors cursor-pointer">
          查看全部 →
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            onClick={() => handleSelect(tpl)}
            className="group flex flex-col rounded-xl border border-border overflow-hidden hover:border-muted-foreground/30 transition-all duration-200 hover:-translate-y-1 hover:shadow-md cursor-pointer text-left"
          >
            {/* Mini slide preview */}
            <div
              className="aspect-[16/10] relative flex items-center justify-center p-3"
              style={{ backgroundColor: tpl.colors.bg }}
            >
              {/* Decorative elements */}
              <div className="absolute top-0 left-0 right-0 h-0.5" style={{ backgroundColor: tpl.colors.primary }} />
              <div className="w-full space-y-1.5">
                <div className="h-1.5 rounded-full w-3/4" style={{ backgroundColor: tpl.colors.primary, opacity: 0.8 }} />
                <div className="h-1 rounded-full w-1/2" style={{ backgroundColor: tpl.colors.accent }} />
                <div className="flex gap-1 mt-2">
                  <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: tpl.colors.accent }} />
                  <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: tpl.colors.accent }} />
                  <div className="h-3 w-3 rounded-sm" style={{ backgroundColor: tpl.colors.accent }} />
                </div>
              </div>
              {/* Hover overlay */}
              <div className={cn(
                "absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity",
                "bg-background/60 backdrop-blur-sm"
              )}>
                <span className="text-micro font-medium text-foreground px-2.5 py-1 rounded-md bg-card border border-border">
                  使用模板
                </span>
              </div>
            </div>

            {/* Info */}
            <div className="px-3 py-2.5">
              <p className="text-micro font-medium text-foreground truncate">{tpl.name}</p>
              <p className="text-micro text-muted-foreground">{tpl.slideCount} 页 · {tpl.category}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}