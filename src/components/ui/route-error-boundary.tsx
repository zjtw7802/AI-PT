import { Component } from 'react'
import type { ReactNode, ErrorInfo } from 'react'
import { AlertTriangle, RefreshCw, Home, ArrowLeft } from 'lucide-react'

interface Props {
  children: ReactNode
  /** Pass current location.key so the boundary auto-resets on navigation */
  routeKey?: string
}

interface State {
  hasError: boolean
  error: Error | null
}

/**
 * Per-route error boundary.
 * 
 * Unlike the global ErrorBoundary, this one:
 * - Auto-resets when the route changes (via routeKey prop)
 * - Shows a lighter UI that doesn't block the entire app
 * - Lets users retry without a full page reload
 */
export class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[RouteErrorBoundary]', error, info.componentStack)
  }

  // Auto-reset when route changes
  componentDidUpdate(prevProps: Props) {
    if (prevProps.routeKey !== this.props.routeKey && this.state.hasError) {
      this.setState({ hasError: false, error: null })
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null })
  }

  handleGoHome = () => {
    this.setState({ hasError: false, error: null })
    // Use soft navigation — don't do window.location.href to preserve SPA state
    window.location.hash = ''
    window.history.pushState(null, '', '/')
    window.location.reload()
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-sm w-full text-center space-y-5 animate-fade-in">
          {/* Icon */}
          <div className="w-14 h-14 rounded-2xl bg-destructive/10 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7 text-destructive" />
          </div>

          {/* Message */}
          <div>
            <h2 className="text-subheading text-foreground mb-1.5">页面加载出错</h2>
            <p className="text-caption text-muted-foreground leading-relaxed">
              当前页面遇到了一个意外错误，但其他页面不受影响。
            </p>
          </div>

          {/* Error detail */}
          {this.state.error && (
            <details className="text-left rounded-xl border border-border bg-card/50 p-3.5">
              <summary className="text-micro font-medium text-muted-foreground cursor-pointer select-none">
                错误详情
              </summary>
              <pre className="mt-2 text-micro text-destructive font-mono whitespace-pre-wrap break-words max-h-24 overflow-y-auto">
                {this.state.error.message}
              </pre>
            </details>
          )}

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <button
              onClick={this.handleRetry}
              className="flex items-center justify-center gap-2 w-full h-10 rounded-xl bg-primary text-primary-foreground font-medium text-sm transition-all hover:opacity-90 active:scale-[0.98] cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              重试
            </button>
            <div className="flex gap-2">
              <button
                onClick={() => window.history.back()}
                className="flex items-center justify-center gap-1.5 flex-1 h-10 rounded-xl border border-border bg-card text-foreground font-medium text-caption transition-all hover:bg-accent cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                返回
              </button>
              <a
                href="/"
                className="flex items-center justify-center gap-1.5 flex-1 h-10 rounded-xl border border-border bg-card text-foreground font-medium text-caption transition-all hover:bg-accent cursor-pointer no-underline"
              >
                <Home className="w-3.5 h-3.5" />
                首页
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }
}
