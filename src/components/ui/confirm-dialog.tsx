import { type ReactNode, useEffect, useRef, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'default'
  icon?: ReactNode
}

export function ConfirmDialog({
  open, onClose, onConfirm, title, description,
  confirmLabel = '确认', cancelLabel = '取消',
  variant = 'default', icon,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  // Focus trap + restore focus on close
  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement as HTMLElement
    // Focus the dialog container on next tick
    requestAnimationFrame(() => dialogRef.current?.focus())
    return () => {
      previousFocusRef.current?.focus()
    }
  }, [open])

  // Escape key
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose()
      return
    }
    // Trap focus within dialog
    if (e.key === 'Tab' && dialogRef.current) {
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
  }, [onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" role="presentation">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-background/80 backdrop-blur-sm animate-fade-in" onClick={onClose} aria-hidden="true" />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-desc"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className="relative bg-card border border-border rounded-2xl shadow-xl max-w-md w-full mx-4 animate-scale-in outline-none"
      >
        {/* Close button */}
        <button
          onClick={onClose}
          aria-label="关闭对话框"
          className="absolute top-4 right-4 w-7 h-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="p-6 text-center">
          {/* Icon */}
          {icon && <div className="mb-4 flex justify-center" aria-hidden="true">{icon}</div>}

          {/* Content */}
          <h3 id="confirm-dialog-title" className="text-subheading text-foreground mb-2">{title}</h3>
          <p id="confirm-dialog-desc" className="text-body text-muted-foreground">{description}</p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6">
          <Button variant="outline" className="flex-1" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            className={cn(
              "flex-1",
              variant === 'danger' && "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            )}
            onClick={() => { onConfirm(); onClose() }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}