import { lazy, Suspense, type ReactNode } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { ErrorBoundary } from '@/components/ui/error-boundary'
import { RouteErrorBoundary } from '@/components/ui/route-error-boundary'
import { useStoreHydrated } from '@/lib/project-store'
import {
  HomePageSkeleton,
  GuidedCreationSkeleton,
  OutlinePageSkeleton,
  PreviewPageSkeleton,
  HistoryPageSkeleton,
  SkillsPageSkeleton,
  TemplatesPageSkeleton,
  BeautifyPageSkeleton,
} from '@/components/ui/page-skeletons'

/* ---------- Route-level code splitting ---------- */
const HomePage = lazy(() => import('@/pages/HomePage').then(m => ({ default: m.HomePage })))
const GuidedCreationPage = lazy(() => import('@/pages/GuidedCreationPage').then(m => ({ default: m.GuidedCreationPage })))
const DocumentUploadPage = lazy(() => import('@/pages/DocumentUploadPage').then(m => ({ default: m.DocumentUploadPage })))
const BeautifyPage = lazy(() => import('@/pages/BeautifyPage').then(m => ({ default: m.BeautifyPage })))
const OutlinePage = lazy(() => import('@/pages/OutlinePage').then(m => ({ default: m.OutlinePage })))
const PreviewPage = lazy(() => import('@/pages/PreviewPage').then(m => ({ default: m.PreviewPage })))
const HistoryPage = lazy(() => import('@/pages/HistoryPage').then(m => ({ default: m.HistoryPage })))
const SkillsPage = lazy(() => import('@/pages/SkillsPage').then(m => ({ default: m.SkillsPage })))
const SkillEditorPage = lazy(() => import('@/pages/SkillEditorPage').then(m => ({ default: m.SkillEditorPage })))
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(m => ({ default: m.SettingsPage })))
const TemplatesPage = lazy(() => import('@/pages/TemplatesPage').then(m => ({ default: m.TemplatesPage })))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })))

/* ---------- Generic spinner (for minor pages without dedicated skeleton) ---------- */
function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="flex flex-col items-center gap-4 animate-fade-in">
        <div className="relative w-10 h-10">
          <div className="absolute inset-0 rounded-full border-2 border-primary/20" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-primary animate-spin" />
        </div>
        <p className="text-caption text-muted-foreground">加载中…</p>
      </div>
    </div>
  )
}

/** Per-route error isolation: catches page-level crashes without breaking the whole app */
function RoutePage({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const location = useLocation()
  return (
    <RouteErrorBoundary routeKey={location.pathname}>
      <Suspense fallback={fallback ?? <PageLoader />}>
        {children}
      </Suspense>
    </RouteErrorBoundary>
  )
}

/** Block child rendering until Zustand has rehydrated from IndexedDB */
function HydrationGate({ children }: { children: ReactNode }) {
  const hydrated = useStoreHydrated()
  if (!hydrated) return <PageLoader />
  return <>{children}</>
}

function App() {
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <HydrationGate>
          <Routes>
            <Route path="/" element={<RoutePage fallback={<HomePageSkeleton />}><HomePage /></RoutePage>} />
            <Route path="/create/document" element={<RoutePage fallback={<BeautifyPageSkeleton />}><DocumentUploadPage /></RoutePage>} />
            <Route path="/create/guided" element={<RoutePage fallback={<GuidedCreationSkeleton />}><GuidedCreationPage /></RoutePage>} />
            <Route path="/create/beautify" element={<RoutePage fallback={<BeautifyPageSkeleton />}><BeautifyPage /></RoutePage>} />
            <Route path="/outline" element={<RoutePage fallback={<OutlinePageSkeleton />}><OutlinePage /></RoutePage>} />
            <Route path="/preview" element={<RoutePage fallback={<PreviewPageSkeleton />}><PreviewPage /></RoutePage>} />
            <Route path="/history" element={<RoutePage fallback={<HistoryPageSkeleton />}><HistoryPage /></RoutePage>} />
            <Route path="/skills" element={<RoutePage fallback={<SkillsPageSkeleton />}><SkillsPage /></RoutePage>} />
            <Route path="/skills/create" element={<RoutePage fallback={<SkillsPageSkeleton />}><SkillEditorPage /></RoutePage>} />
            <Route path="/skills/edit/:id" element={<RoutePage fallback={<SkillsPageSkeleton />}><SkillEditorPage /></RoutePage>} />
            <Route path="/settings" element={<RoutePage><SettingsPage /></RoutePage>} />
            <Route path="/templates" element={<RoutePage fallback={<TemplatesPageSkeleton />}><TemplatesPage /></RoutePage>} />
            <Route path="*" element={<RoutePage><NotFoundPage /></RoutePage>} />
          </Routes>
        </HydrationGate>
      </div>
    </ErrorBoundary>
  )
}

export default App
