import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'
import { AlertTriangle, RefreshCw, Trash2, Home } from 'lucide-react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  handleReload = () => {
    window.location.reload()
  }

  handleResetData = () => {
    // Clear localStorage
    const keys = Object.keys(localStorage).filter(k => k.startsWith('ai-ppt:'))
    keys.forEach(k => localStorage.removeItem(k))
    // Clear IndexedDB (project persistence) — fires async; errors are acceptable
    // since we navigate away immediately and it will complete before next load.
    try { indexedDB.deleteDatabase('ai-ppt-gen') } catch { /* indexedDB unavailable */ }
    window.location.href = '/'
  }

  handleGoHome = () => {
    this.setState({ hasError: false, error: null })
    window.location.href = '/'
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div role="alert" className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full text-center space-y-6">
          {/* Icon */}
          <div className="w-16 h-16 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>

          {/* Message */}
          <div>
            <h1 className="text-heading text-foreground mb-2">出了点问题</h1>
            <p className="text-body text-muted-foreground">
              应用遇到了一个意外错误。你可以尝试刷新页面，或重置应用数据。
            </p>
          </div>

          {/* Error detail (collapsible) */}
          {this.state.error && (
            <details className="text-left rounded-xl border border-border bg-card p-4">
              <summary className="text-caption font-medium text-muted-foreground cursor-pointer select-none">
                错误详情
              </summary>
              <pre className="mt-2 text-micro text-destructive font-mono whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                {this.state.error.message}
              </pre>
            </details>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <button
              onClick={this.handleReload}
              className="flex items-center justify-center gap-2 w-full h-11 rounded-xl bg-primary text-primary-foreground font-medium text-sm transition-all hover:opacity-90 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              刷新页面
            </button>
            <button
              onClick={this.handleGoHome}
              className="flex items-center justify-center gap-2 w-full h-11 rounded-xl border border-border bg-card text-foreground font-medium text-sm transition-all hover:bg-accent cursor-pointer"
            >
              <Home className="w-4 h-4" />
              返回首页
            </button>
            <button
              onClick={this.handleResetData}
              className="flex items-center justify-center gap-2 w-full h-11 rounded-xl border border-destructive/30 text-destructive font-medium text-sm transition-all hover:bg-destructive/5 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              重置应用数据
            </button>
            <p className="text-micro text-muted-foreground mt-1">
              重置将清除所有本地数据（技能、模板、设置），无法恢复。
            </p>
          </div>
        </div>
      </div>
    )
  }
}
