/**
 * Unit tests for src/lib/use-undo-redo.ts
 */
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useUndoRedo } from '../use-undo-redo'

describe('useUndoRedo', () => {
  it('initialises with given value', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    expect(result.current.state).toBe(0)
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(false)
  })

  it('updates state via setState', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    act(() => result.current.setState(1))
    expect(result.current.state).toBe(1)
    expect(result.current.canUndo).toBe(true)
    expect(result.current.canRedo).toBe(false)
  })

  it('supports updater function in setState', () => {
    const { result } = renderHook(() => useUndoRedo(10))
    act(() => result.current.setState(prev => prev + 5))
    expect(result.current.state).toBe(15)
  })

  it('undo restores previous state', () => {
    const { result } = renderHook(() => useUndoRedo('a'))
    act(() => result.current.setState('b'))
    act(() => result.current.setState('c'))

    expect(result.current.state).toBe('c')
    expect(result.current.undoCount).toBe(2)

    act(() => result.current.undo())
    expect(result.current.state).toBe('b')
    expect(result.current.canUndo).toBe(true)
    expect(result.current.canRedo).toBe(true)

    act(() => result.current.undo())
    expect(result.current.state).toBe('a')
    expect(result.current.canUndo).toBe(false)
    expect(result.current.canRedo).toBe(true)
  })

  it('redo restores undone state', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    act(() => result.current.setState(1))
    act(() => result.current.setState(2))
    act(() => result.current.undo())
    act(() => result.current.undo())

    expect(result.current.state).toBe(0)
    expect(result.current.redoCount).toBe(2)

    act(() => result.current.redo())
    expect(result.current.state).toBe(1)

    act(() => result.current.redo())
    expect(result.current.state).toBe(2)
    expect(result.current.canRedo).toBe(false)
  })

  it('new setState clears redo stack', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    act(() => result.current.setState(1))
    act(() => result.current.setState(2))
    act(() => result.current.undo()) // back to 1, redo has [2]

    expect(result.current.canRedo).toBe(true)

    act(() => result.current.setState(3)) // new branch, redo cleared
    expect(result.current.state).toBe(3)
    expect(result.current.canRedo).toBe(false)
    expect(result.current.canUndo).toBe(true)
  })

  it('undo does nothing when stack is empty', () => {
    const { result } = renderHook(() => useUndoRedo(42))
    act(() => result.current.undo())
    expect(result.current.state).toBe(42)
  })

  it('redo does nothing when stack is empty', () => {
    const { result } = renderHook(() => useUndoRedo(42))
    act(() => result.current.redo())
    expect(result.current.state).toBe(42)
  })

  it('respects undo stack limit', () => {
    const { result } = renderHook(() => useUndoRedo(0, 3))

    // Push 5 states with limit 3
    act(() => result.current.setState(1))
    act(() => result.current.setState(2))
    act(() => result.current.setState(3))
    act(() => result.current.setState(4))
    act(() => result.current.setState(5))

    expect(result.current.state).toBe(5)
    // Only 3 most recent undo states kept
    expect(result.current.undoCount).toBe(3)

    act(() => result.current.undo())
    expect(result.current.state).toBe(4)
    act(() => result.current.undo())
    expect(result.current.state).toBe(3)
    act(() => result.current.undo())
    expect(result.current.state).toBe(2)
    // Can't undo further (0, 1 were evicted)
    expect(result.current.canUndo).toBe(false)
  })

  it('works with complex objects (arrays)', () => {
    const { result } = renderHook(() => useUndoRedo<string[]>([]))

    act(() => result.current.setState(['a']))
    act(() => result.current.setState(prev => [...prev, 'b']))
    expect(result.current.state).toEqual(['a', 'b'])

    act(() => result.current.undo())
    expect(result.current.state).toEqual(['a'])

    act(() => result.current.undo())
    expect(result.current.state).toEqual([])
  })

  it('multiple undo-redo cycles work correctly', () => {
    const { result } = renderHook(() => useUndoRedo(0))

    // First cycle
    act(() => result.current.setState(1))
    act(() => result.current.undo())
    act(() => result.current.redo())
    expect(result.current.state).toBe(1)

    // Second cycle
    act(() => result.current.setState(2))
    act(() => result.current.undo())
    expect(result.current.state).toBe(1)
    act(() => result.current.redo())
    expect(result.current.state).toBe(2)
  })

  // CR#3: rapid double-undo should not corrupt state
  it('handles rapid double-undo without corrupting state', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    act(() => result.current.setState(1))

    // Call undo twice in one act() batch when only 1 undo available
    act(() => {
      result.current.undo()
      result.current.undo()
    })
    expect(result.current.state).toBe(0) // not undefined
    expect(result.current.canUndo).toBe(false)
  })

  it('handles rapid double-redo without corrupting state', () => {
    const { result } = renderHook(() => useUndoRedo(0))
    act(() => result.current.setState(1))
    act(() => result.current.undo())

    // Call redo twice in one act() batch when only 1 redo available
    act(() => {
      result.current.redo()
      result.current.redo()
    })
    expect(result.current.state).toBe(1) // not undefined
    expect(result.current.canRedo).toBe(false)
  })

  it('handles triple rapid undo from 2-deep stack', () => {
    const { result } = renderHook(() => useUndoRedo('a'))
    act(() => result.current.setState('b'))
    act(() => result.current.setState('c'))

    // 3 undos but only 2 undo states available
    act(() => {
      result.current.undo()
      result.current.undo()
      result.current.undo()
    })
    expect(result.current.state).toBe('a')
    expect(result.current.canUndo).toBe(false)
    expect(result.current.redoCount).toBe(2)
  })

  it('limit of 1 keeps only the most recent undo', () => {
    const { result } = renderHook(() => useUndoRedo(0, 1))
    act(() => result.current.setState(1))
    act(() => result.current.setState(2))
    act(() => result.current.setState(3))

    expect(result.current.undoCount).toBe(1)
    act(() => result.current.undo())
    expect(result.current.state).toBe(2) // only previous state kept
    expect(result.current.canUndo).toBe(false)
  })
})
