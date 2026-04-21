import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'
import { History, Sparkles, Zap, Settings, FileText, Sun, Moon, Monitor } from 'lucide-react'
import { cn } from '@/lib/utils'

function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const options = [
    { value: 'light' as const, icon: Sun, label: '浅色' },
    { value: 'dark' as const, icon: Moon, label: '深色' },
    { value: 'system' as const, icon: Monitor, label: '系统' },
  ]

  const CurrentIcon = resolvedTheme === 'dark' ? Moon : Sun

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        className={cn(
          "relative w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-300 cursor-pointer",
          "text-muted-foreground hover:text-foreground hover:bg-accent",
          open && "bg-accent text-foreground"
        )}
        aria-label="切换主题"
      >
        <Sun className={cn(
          "w-4 h-4 absolute transition-all duration-500",
          resolvedTheme === 'dark'
            ? "rotate-90 scale-0 opacity-0"
            : "rotate-0 scale-100 opacity-100"
        )} />
        <Moon className={cn(
          "w-4 h-4 absolute transition-all duration-500",
          resolvedTheme === 'dark'
            ? "rotate-0 scale-100 opacity-100"
            : "-rotate-90 scale-0 opacity-0"
        )} />
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-full mt-2 w-36 rounded-xl border border-border bg-card shadow-lg animate-scale-in origin-top-right z-50 overflow-hidden">
          {options.map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => { setTheme(value); setOpen(false) }}
              className={cn(
                "flex items-center gap-2.5 w-full px-3 py-2.5 text-caption transition-colors cursor-pointer",
                theme === value
                  ? "text-primary bg-primary/5 font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-accent"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
              {theme === value && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === '/'

  return (
    <header className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
      isHome ? "bg-transparent" : "glass-panel"
    )}>
      <nav className="container mx-auto flex items-center justify-between h-16 px-6">
        {/* Logo */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 group cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shadow-glow-primary transition-all duration-300 group-hover:scale-105">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="text-subheading font-semibold tracking-tight text-foreground">
            AI-PPT
          </span>
        </button>

        {/* Right actions */}
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/templates')}
            className={cn(
              "text-muted-foreground hover:text-foreground gap-2",
              location.pathname.startsWith('/templates') && "bg-accent text-foreground"
            )}
          >
            <FileText className="w-4 h-4" />
            <span className="hidden sm:inline">模板</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/skills')}
            className={cn(
              "text-muted-foreground hover:text-foreground gap-2",
              location.pathname.startsWith('/skills') && "bg-accent text-foreground"
            )}
          >
            <Zap className="w-4 h-4" />
            <span className="hidden sm:inline">技能</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/history')}
            className={cn(
              "text-muted-foreground hover:text-foreground gap-2",
              location.pathname === '/history' && "bg-accent text-foreground"
            )}
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">历史</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/settings')}
            className={cn(
              "text-muted-foreground hover:text-foreground gap-2",
              location.pathname === '/settings' && "bg-accent text-foreground"
            )}
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">设置</span>
          </Button>

          {/* Divider */}
          <div className="w-px h-5 bg-border mx-1" />

          {/* Theme toggle */}
          <ThemeToggle />
        </div>
      </nav>
    </header>
  )
}
