import { useNavigate } from 'react-router-dom'
import { Navbar } from '@/components/layout/Navbar'
import { Sparkles, ArrowLeft, Home } from 'lucide-react'

export function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="pt-16 flex items-center justify-center min-h-[calc(100vh-4rem)]">
        <div className="text-center space-y-6 max-w-md px-6">
          {/* 404 visual */}
          <div className="relative">
            <p className="text-[8rem] font-bold leading-none text-muted-foreground/10 select-none">404</p>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-primary flex items-center justify-center shadow-glow-primary">
                <Sparkles className="w-7 h-7 text-primary-foreground" />
              </div>
            </div>
          </div>

          {/* Text */}
          <div>
            <h1 className="text-heading text-foreground mb-2">页面未找到</h1>
            <p className="text-body text-muted-foreground">
              你访问的页面不存在或已被移动。请检查地址是否正确。
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 h-11 px-6 rounded-xl border border-border bg-card text-foreground font-medium text-sm transition-all hover:bg-accent cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              返回上一页
            </button>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 h-11 px-6 rounded-xl bg-gradient-primary text-primary-foreground font-medium text-sm transition-all hover:opacity-90 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              回到首页
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
