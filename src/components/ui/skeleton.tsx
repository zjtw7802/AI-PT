/**
 * Skeleton — shimmer loading placeholder primitives.
 *
 * Uses the project's existing `animate-shimmer` keyframes (8s linear)
 * layered with a gradient to create a polished wave effect.
 *
 * Usage:
 *   <Skeleton className="h-4 w-48" />          // text line
 *   <Skeleton className="h-10 w-full" />        // input
 *   <SkeletonCircle className="w-10 h-10" />    // avatar / icon
 *   <SkeletonCard />                            // card block
 */

import { cn } from '@/lib/utils'

/* ---------- Primitives ---------- */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-xl bg-gradient-to-r from-secondary via-card to-secondary bg-[length:200%_100%] animate-shimmer',
        className,
      )}
    />
  )
}

export function SkeletonCircle({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'rounded-full bg-gradient-to-r from-secondary via-card to-secondary bg-[length:200%_100%] animate-shimmer',
        className,
      )}
    />
  )
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn('space-y-2.5', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          className={cn(
            'h-3.5',
            i === lines - 1 ? 'w-3/5' : 'w-full',
          )}
        />
      ))}
    </div>
  )
}

/* ---------- Composites ---------- */

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn('rounded-2xl border border-border bg-card p-5 space-y-4', className)}>
      <div className="flex items-center gap-3">
        <SkeletonCircle className="w-10 h-10 shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <SkeletonText lines={2} />
    </div>
  )
}

export function SkeletonRow({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center gap-4 py-3', className)}>
      <SkeletonCircle className="w-9 h-9 shrink-0" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-6 w-16 rounded-full" />
    </div>
  )
}

export function SkeletonInput({ className }: { className?: string }) {
  return (
    <Skeleton className={cn('h-11 w-full rounded-xl', className)} />
  )
}
