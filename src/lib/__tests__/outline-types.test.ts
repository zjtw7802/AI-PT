/**
 * Unit tests for src/components/outline/types.ts — helper functions
 */
import { describe, it, expect } from 'vitest'
import {
  formatDuration, uid, getStoryPhase, STORY_PHASES,
  createMockOutline,
} from '@/components/outline/types'

describe('formatDuration', () => {
  it('formats zero as "0秒"', () => {
    expect(formatDuration(0)).toBe('0秒')
  })

  it('formats seconds only', () => {
    expect(formatDuration(45)).toBe('45秒')
  })

  it('formats exact minutes', () => {
    expect(formatDuration(60)).toBe('1分钟')
    expect(formatDuration(120)).toBe('2分钟')
  })

  it('formats minutes and seconds', () => {
    expect(formatDuration(90)).toBe('1分30秒')
    expect(formatDuration(150)).toBe('2分30秒')
  })

  it('handles negative values as "0秒"', () => {
    expect(formatDuration(-10)).toBe('0秒')
  })
})

describe('uid', () => {
  it('generates unique IDs', () => {
    const ids = new Set(Array.from({ length: 100 }, () => uid('test')))
    expect(ids.size).toBe(100)
  })

  it('uses the provided prefix', () => {
    expect(uid('sec')).toMatch(/^sec_/)
    expect(uid('sl')).toMatch(/^sl_/)
  })

  it('defaults to "id" prefix', () => {
    expect(uid()).toMatch(/^id_/)
  })
})

describe('getStoryPhase', () => {
  it('returns first phase for single-item total', () => {
    // total === 1 → always "核心论述" (index 2)
    const phase = getStoryPhase(0, 1)
    expect(phase.label).toBe('核心论述')
  })

  it('returns first phase for index 0 in a multi-section list', () => {
    const phase = getStoryPhase(0, 10)
    expect(phase.label).toBe('开场破冰')
  })

  it('returns last phase for last index', () => {
    const phase = getStoryPhase(9, 10)
    expect(phase.label).toBe('收束共鸣')
  })

  it('returns middle phases for middle indices', () => {
    // ratio = 5/9 ≈ 0.556 → falls into r <= 0.75 bucket → "制造张力"
    const phase = getStoryPhase(5, 10)
    expect(phase.label).toBe('制造张力')
  })

  it('falls back to first phase for empty list', () => {
    const phase = getStoryPhase(0, 0)
    expect(phase.label).toBe('开场破冰')
  })
})

describe('createMockOutline', () => {
  it('creates 6 sections', () => {
    const sections = createMockOutline()
    expect(sections).toHaveLength(6)
  })

  it('every section has at least 1 slide', () => {
    const sections = createMockOutline()
    sections.forEach(s => {
      expect(s.slides.length).toBeGreaterThanOrEqual(1)
    })
  })

  it('all slides have required fields', () => {
    const sections = createMockOutline()
    sections.flatMap(s => s.slides).forEach(slide => {
      expect(slide).toHaveProperty('id')
      expect(slide).toHaveProperty('title')
      expect(slide).toHaveProperty('type')
      expect(slide).toHaveProperty('points')
      expect(slide).toHaveProperty('duration')
      expect(slide.duration).toBeGreaterThan(0)
    })
  })

  it('total slide count is 13', () => {
    const total = createMockOutline().reduce((acc, s) => acc + s.slides.length, 0)
    expect(total).toBe(13)
  })
})
