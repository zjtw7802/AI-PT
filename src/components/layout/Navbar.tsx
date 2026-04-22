import { useState, useRef, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useTheme } from '@/lib/theme'
import { History, Sparkles, Zap, Settings, FileText, Sun, Moon, Monitor, Menu, X } from 'lucide-react'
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

/* Nav items config */
const NAV_ITEMS = [
  { path: '/templates', icon: FileText, label: '模板', match: (p: string) => p.startsWith('/templates') },
  { path: '/skills', icon: Zap, label: '技能', match: (p: string) => p.startsWith('/skills') },
  { path: '/history', icon: History, label: '历史', match: (p: string) => p === '/history' },
  { path: '/settings', icon: Settings, label: '设置', match: (p: string) => p === '/settings' },
]

export function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === '/'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileRef = useRef<HTMLDivElement>(null)

  // Close mobile menu on outside click
  useEffect(() => {
    if (!mobileMenuOpen) return
    const handler = (e: MouseEvent) => {
      if (mobileRef.current && !mobileRef.current.contains(e.target as Node)) setMobileMenuOpen(false)
    }
    const keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', keyHandler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [mobileMenuOpen])

  // Close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  return (
    <header className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
      isHome ? "bg-transparent" : "glass-panel"
    )}>
      <nav className="container mx-auto flex items-center justify-between h-16 px-4 sm:px-6">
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

        {/* Desktop nav (md+) */}
        <div className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ path, icon: Icon, label, match }) => (
            <Button
              key={path}
              variant="ghost"
              size="sm"
              onClick={() => navigate(path)}
              className={cn(
                "text-muted-foreground hover:text-foreground gap-2",
                match(location.pathname) && "bg-accent text-foreground"
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Button>
          ))}

          <div className="w-px h-5 bg-border mx-1" />
          <ThemeToggle />
        </div>

        {/* Mobile actions (< md) */}
        <div className="flex md:hidden items-center gap-1" ref={mobileRef}>
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(v => !v)}
            className={cn(
              "relative w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer",
              "text-muted-foreground hover:text-foreground hover:bg-accent",
              mobileMenuOpen && "bg-accent text-foreground"
            )}
            aria-label={mobileMenuOpen ? '关闭菜单' : '打开菜单'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-menu"
          >
            <Menu className={cn(
              "w-[18px] h-[18px] absolute transition-all duration-300",
              mobileMenuOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
            )} />
            <X className={cn(
              "w-[18px] h-[18px] absolute transition-all duration-300",
              mobileMenuOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
            )} />
          </button>

          {/* Mobile dropdown menu */}
          {mobileMenuOpen && (
            <div id="mobile-nav-menu" role="menu" className="absolute right-4 top-full mt-2 w-48 rounded-xl border border-border bg-card shadow-lg animate-scale-in origin-top-right z-50 overflow-hidden py-1">
              {NAV_ITEMS.map(({ path, icon: Icon, label, match }) => (
                <button
                  key={path}
                  onClick={() => navigate(path)}
                  role="menuitem"
                  className={cn(
                    "flex items-center gap-3 w-full px-4 py-3 text-sm transition-colors cursor-pointer",
                    match(location.pathname)
                      ? "text-primary bg-primary/5 font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
      </nav>
    </header>
  )
}
