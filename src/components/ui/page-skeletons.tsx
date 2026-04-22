/**
 * Page-level skeleton loading screens.
 *
 * Each skeleton mirrors the real page layout to provide a
 * seamless loading experience. Uses the Skeleton primitives
 * from `@/components/ui/skeleton`.
 */

import { Skeleton, SkeletonCircle, SkeletonText, SkeletonCard, SkeletonRow, SkeletonInput } from '@/components/ui/skeleton'
import { Navbar } from '@/components/layout/Navbar'

/* ================================================================
 * HomePage Skeleton
 * ================================================================ */
export function HomePageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16">
        <div className="max-w-3xl mx-auto px-6 pt-16 pb-8">
          {/* Hero text */}
          <div className="text-center space-y-4 mb-12">
            <Skeleton className="h-10 w-80 mx-auto" />
            <Skeleton className="h-5 w-64 mx-auto" />
          </div>

          {/* Smart input */}
          <Skeleton className="h-14 w-full rounded-2xl mb-12" />

          {/* Scenario cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
            {[0, 1, 2].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <SkeletonCircle className="w-11 h-11" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-3 w-full" />
                <div className="space-y-1.5 pt-2">
                  <Skeleton className="h-3 w-4/5" />
                  <Skeleton className="h-3 w-3/5" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>

          {/* Skills section */}
          <div className="space-y-4">
            <Skeleton className="h-6 w-32" />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[0, 1, 2, 3, 4, 5].map(i => (
                <div key={i} className="rounded-xl border border-border bg-card p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <SkeletonCircle className="w-8 h-8" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-3 w-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================================================================
 * GuidedCreationPage Skeleton
 * ================================================================ */
export function GuidedCreationSkeleton() {
  return (
    <div className="h-screen flex flex-col bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      {/* Sub-header */}
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <div className="w-px h-5 bg-border" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-48" />
            </div>
          </div>
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      {/* Three-column layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left steps */}
        <div className="hidden lg:flex w-[60px] flex-col items-center gap-4 py-6 border-r border-border">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <SkeletonCircle key={i} className="w-8 h-8" />
          ))}
        </div>

        {/* Center chat */}
        <div className="flex-1 px-6 py-8 space-y-6 max-w-2xl mx-auto">
          {/* AI message */}
          <div className="flex gap-3">
            <SkeletonCircle className="w-8 h-8 shrink-0" />
            <div className="flex-1 space-y-2 max-w-md">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
          {/* User message */}
          <div className="flex gap-3 justify-end">
            <Skeleton className="h-10 w-48 rounded-2xl" />
          </div>
          {/* AI message with options */}
          <div className="flex gap-3">
            <SkeletonCircle className="w-8 h-8 shrink-0" />
            <div className="flex-1 space-y-3 max-w-md">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
              <div className="flex flex-wrap gap-2 pt-1">
                {[0, 1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-8 w-24 rounded-full" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right preview */}
        <div className="hidden xl:block w-80 border-l border-border p-5 space-y-4">
          <Skeleton className="h-5 w-24" />
          <div className="space-y-3">
            {[0, 1, 2, 3, 4].map(i => (
              <div key={i} className="space-y-1.5">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Input area */}
      <div className="border-t border-border px-6 py-3">
        <div className="max-w-2xl mx-auto">
          <Skeleton className="h-11 w-full rounded-xl" />
        </div>
      </div>
    </div>
  )
}

/* ================================================================
 * OutlinePage Skeleton
 * ================================================================ */
export function OutlinePageSkeleton() {
  return (
    <div className="h-screen flex flex-col bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <div className="w-px h-5 bg-border" />
            <div className="space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-52" />
            </div>
          </div>
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Story arc */}
          <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-5 w-28" />
            <div className="flex gap-2">
              {[0, 1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-8 flex-1 rounded-lg" />
              ))}
            </div>
          </div>

          {/* Section cards */}
          <div className="max-w-3xl mx-auto space-y-4">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <SkeletonCircle className="w-8 h-8" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <Skeleton className="h-6 w-14 rounded-full" />
                </div>
                <div className="pl-11 space-y-2">
                  {[0, 1].map(j => (
                    <Skeleton key={j} className="h-12 w-full rounded-xl" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </main>

        {/* Right panel */}
        <aside className="hidden xl:block w-80 border-l border-border p-5 space-y-4">
          <Skeleton className="h-5 w-28" />
          <SkeletonText lines={4} />
          <Skeleton className="h-px w-full" />
          <SkeletonText lines={3} />
        </aside>
      </div>
    </div>
  )
}

/* ================================================================
 * PreviewPage Skeleton
 * ================================================================ */
export function PreviewPageSkeleton() {
  return (
    <div className="h-screen flex flex-col bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="flex items-center gap-2">
            {[0, 1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-9 w-9 rounded-lg" />
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Thumbnails */}
        <aside className="hidden md:flex w-48 flex-col gap-2 p-3 border-r border-border overflow-y-auto">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <Skeleton key={i} className="aspect-[16/10] w-full rounded-lg" />
          ))}
        </aside>

        {/* Main slide */}
        <main className="flex-1 flex items-center justify-center p-8">
          <Skeleton className="aspect-[16/10] w-full max-w-4xl rounded-2xl" />
        </main>
      </div>

      {/* Bottom nav */}
      <div className="border-t border-border px-6 py-2">
        <div className="flex items-center justify-center gap-3">
          <Skeleton className="h-9 w-9 rounded-lg" />
          <div className="flex gap-1.5">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <SkeletonCircle key={i} className="w-2.5 h-2.5" />
            ))}
          </div>
          <Skeleton className="h-9 w-9 rounded-lg" />
        </div>
      </div>
    </div>
  )
}

/* ================================================================
 * HistoryPage Skeleton
 * ================================================================ */
export function HistoryPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16">
        <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-6 w-10 rounded-full" />
            </div>
          </div>

          {/* Search + filters */}
          <div className="flex items-center gap-3">
            <SkeletonInput className="flex-1" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map(i => (
                <Skeleton key={i} className="h-9 w-16 rounded-full" />
              ))}
            </div>
          </div>

          {/* List items */}
          <div className="space-y-1 divide-y divide-border">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <SkeletonRow key={i} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================================================================
 * SkillsPage Skeleton
 * ================================================================ */
export function SkillsPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16">
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Skeleton className="h-7 w-40" />
              <Skeleton className="h-4 w-64" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-10 w-20 rounded-xl" />
              <Skeleton className="h-10 w-24 rounded-xl" />
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            {[0, 1, 2].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card p-4 space-y-2">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-8 w-12" />
              </div>
            ))}
          </div>

          {/* Search + filter */}
          <div className="flex gap-3 items-center">
            <SkeletonInput className="flex-1" />
            <div className="flex gap-2">
              {[0, 1, 2, 3].map(i => (
                <Skeleton key={i} className="h-8 w-16 rounded-full" />
              ))}
            </div>
          </div>

          {/* Grid + detail */}
          <div className="flex gap-6">
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[0, 1, 2, 3, 4, 5].map(i => (
                <SkeletonCard key={i} />
              ))}
            </div>
            <aside className="hidden lg:block w-96 shrink-0">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4 sticky top-24">
                <div className="flex items-center gap-3">
                  <SkeletonCircle className="w-12 h-12" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <SkeletonText lines={3} />
                <Skeleton className="h-px w-full" />
                <SkeletonText lines={4} />
                <div className="flex gap-2 pt-2">
                  <Skeleton className="h-10 flex-1 rounded-xl" />
                  <Skeleton className="h-10 w-10 rounded-xl" />
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================================================================
 * TemplatesPage Skeleton
 * ================================================================ */
export function TemplatesPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-5 w-28" />
          </div>
          <div className="flex gap-2">
            <SkeletonInput className="w-48 hidden sm:block" />
            <Skeleton className="h-10 w-28 rounded-xl" />
          </div>
        </div>
      </div>

      <div className="flex">
        <main className="flex-1 p-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} className="rounded-2xl border border-border bg-card overflow-hidden">
                <Skeleton className="aspect-[16/10] w-full" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </main>
        <aside className="hidden md:block w-96 border-l border-border p-5 space-y-4">
          <Skeleton className="aspect-[16/10] w-full rounded-xl" />
          <Skeleton className="h-5 w-32" />
          <SkeletonText lines={2} />
          <Skeleton className="h-px w-full" />
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="space-y-1">
                <Skeleton className="h-3 w-12" />
                <Skeleton className="h-5 w-8" />
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}

/* ================================================================
 * BeautifyPage Skeleton
 * ================================================================ */
export function BeautifyPageSkeleton() {
  return (
    <div className="min-h-screen bg-background">
        <span className="sr-only" role="status">页面加载中</span>

      <Navbar />
      <div className="pt-16 border-b border-border shrink-0">
        <div className="flex items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-28 rounded-lg" />
            <Skeleton className="h-5 w-24" />
          </div>
          <div className="flex gap-2">
            {[0, 1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-7 w-16 rounded-full" />
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Upload zone */}
        <div className="rounded-2xl border-2 border-dashed border-border p-16 flex flex-col items-center justify-center space-y-4">
          <SkeletonCircle className="w-16 h-16" />
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64" />
          <Skeleton className="h-10 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  )
}
