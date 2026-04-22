/**
 * useUndoRedo — generic undo/redo history hook.
 *
 * Wraps a piece of state with an undo/redo stack.
 * Supports Ctrl+Z / Ctrl+Y (or Cmd+Z / Cmd+Shift+Z on Mac) keyboard shortcuts.
 * Keyboard shortcuts are skipped when focus is inside a text input or textarea.
 *
 * Usage:
 *   const { state, setState, undo, redo, canUndo, canRedo } = useUndoRedo(initialValue)
 *
 * The hook uses structural sharing — it stores snapshots as direct references (assumes immutable updates per React convention),
 * so the state must be JSON-safe (no functions, symbols, etc.).
 *
 * @param initial  The initial state value
 * @param limit    Maximum undo history size (default: 50)
 */

import { useState, useCallback, useRef, useEffect } from 'react'

interface UndoRedoResult<T> {
  /** Current state value */
  state: T
  /** Update state (pushes previous value to undo stack) */
  setState: (valueOrUpdater: T | ((prev: T) => T)) => void
  /** Undo to previous state */
  undo: () => void
  /** Redo to next state */
  redo: () => void
  /** Whether undo is available */
  canUndo: boolean
  /** Whether redo is available */
  canRedo: boolean
  /** Number of undo steps available */
  undoCount: number
  /** Number of redo steps available */
  redoCount: number
}

export function useUndoRedo<T>(initial: T, limit = 50): UndoRedoResult<T> {
  const [state, setInternalState] = useState<T>(initial)
  const undoStack = useRef<T[]>([])
  const redoStack = useRef<T[]>([])
  // Force re-render when stack sizes change
  const [, forceUpdate] = useState(0)

  const setState = useCallback((valueOrUpdater: T | ((prev: T) => T)) => {
    setInternalState(prev => {
      const next = typeof valueOrUpdater === 'function'
        ? (valueOrUpdater as (prev: T) => T)(prev)
        : valueOrUpdater

      // Push current state to undo stack
      undoStack.current = [...undoStack.current, prev].slice(-limit)
      // Clear redo stack on new action
      redoStack.current = []
      forceUpdate(n => n + 1)

      return next
    })
  }, [limit])

  const undo = useCallback(() => {
    setInternalState(prev => {
      // Guard inside updater to prevent race conditions with rapid calls
      if (undoStack.current.length === 0) return prev

      const previous = undoStack.current[undoStack.current.length - 1]
      undoStack.current = undoStack.current.slice(0, -1)
      redoStack.current = [...redoStack.current, prev]
      forceUpdate(n => n + 1)
      return previous
    })
  }, [])

  const redo = useCallback(() => {
    setInternalState(prev => {
      // Guard inside updater to prevent race conditions with rapid calls
      if (redoStack.current.length === 0) return prev

      const next = redoStack.current[redoStack.current.length - 1]
      redoStack.current = redoStack.current.slice(0, -1)
      undoStack.current = [...undoStack.current, prev].slice(-limit)
      forceUpdate(n => n + 1)
      return next
    })
  }, [limit])

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Y (or Cmd+Z / Cmd+Shift+Z on Mac)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Skip when focus is inside a text input, textarea, or contentEditable
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement)?.isContentEditable) {
        return
      }

      const mod = e.metaKey || e.ctrlKey
      if (!mod) return

      if (e.key === 'z' && !e.shiftKey) {
        e.preventDefault()
        undo()
      } else if (e.key === 'z' && e.shiftKey) {
        // Cmd+Shift+Z (Mac redo)
        e.preventDefault()
        redo()
      } else if (e.key === 'y') {
        // Ctrl+Y (Windows redo)
        e.preventDefault()
        redo()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [undo, redo])

  return {
    state,
    setState,
    undo,
    redo,
    canUndo: undoStack.current.length > 0,
    canRedo: redoStack.current.length > 0,
    undoCount: undoStack.current.length,
    redoCount: redoStack.current.length,
  }
}
