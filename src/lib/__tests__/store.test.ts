/**
 * Unit tests for src/lib/store.ts — localStorage-based persistence
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  loadSkills, loadUserSkills, saveSkill, deleteSkill, incrementSkillUsage,
  exportSkill, importSkill,
  loadProfile, saveProfile, isProfileConfigured,
  loadPreferences, recordPreference, getTopPreferences, clearPreferences,
  loadTemplates, saveTemplate, deleteTemplate, getDefaultTemplate,
  setDefaultTemplate, clearDefaultTemplate, incrementTemplateUsage,
  BUILTIN_SKILLS,
} from '../store'
import type { Skill, PPTTemplate, UserProfile } from '../types'

/* ---- Helpers ---- */
function makeUserSkill(overrides?: Partial<Skill>): Skill {
  return {
    id: 'test-skill-1',
    name: 'test-skill',
    displayName: '测试技能',
    description: 'A test skill for unit testing.',
    content: '# Test Skill\n## Instructions\nDo the thing.',
    attachments: [],
    category: 'scenario',
    icon: 'Sparkles',
    author: 'user',
    tags: ['test'],
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    usageCount: 0,
    ...overrides,
  }
}

function makeTemplate(overrides?: Partial<PPTTemplate>): PPTTemplate {
  return {
    id: 'tpl-1',
    name: '测试模板',
    description: '',
    company: 'Test Corp',
    originalFileName: 'test.pptx',
    fileSize: 1024,
    analysis: {
      colors: [{ name: 'Primary', hex: '#4472C4', usage: 'primary' }],
      fonts: [{ name: 'Arial', usage: 'heading' }],
      layouts: [],
      masterCount: 1,
      slideCount: 5,
      themeName: 'Test',
    },
    tags: [],
    isDefault: false,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    usageCount: 0,
    ...overrides,
  }
}

/* ---- Setup ---- */
beforeEach(() => {
  localStorage.clear()
})

/* ================================================================
 * Skills
 * ================================================================ */
describe('Skills Store', () => {
  it('loadSkills returns built-in skills when localStorage is empty', () => {
    const skills = loadSkills()
    expect(skills.length).toBe(BUILTIN_SKILLS.length)
    expect(skills[0].author).toBe('system')
  })

  it('loadUserSkills returns empty array when localStorage is empty', () => {
    expect(loadUserSkills()).toEqual([])
  })

  it('saveSkill adds a new user skill', () => {
    const skill = makeUserSkill()
    saveSkill(skill)
    const userSkills = loadUserSkills()
    expect(userSkills).toHaveLength(1)
    expect(userSkills[0].id).toBe('test-skill-1')
  })

  it('saveSkill updates an existing skill by id', () => {
    const skill = makeUserSkill()
    saveSkill(skill)
    saveSkill({ ...skill, displayName: '已更新' })
    const userSkills = loadUserSkills()
    expect(userSkills).toHaveLength(1)
    expect(userSkills[0].displayName).toBe('已更新')
  })

  it('loadSkills merges built-in and user skills', () => {
    saveSkill(makeUserSkill())
    const all = loadSkills()
    expect(all.length).toBe(BUILTIN_SKILLS.length + 1)
  })

  it('deleteSkill removes a user skill', () => {
    saveSkill(makeUserSkill({ id: 'a' }))
    saveSkill(makeUserSkill({ id: 'b' }))
    deleteSkill('a')
    expect(loadUserSkills()).toHaveLength(1)
    expect(loadUserSkills()[0].id).toBe('b')
  })

  it('incrementSkillUsage increments counter for user skills', () => {
    saveSkill(makeUserSkill({ id: 'inc-test', usageCount: 5 }))
    incrementSkillUsage('inc-test')
    expect(loadUserSkills()[0].usageCount).toBe(6)
  })

  it('incrementSkillUsage does nothing for non-existent id', () => {
    saveSkill(makeUserSkill({ usageCount: 3 }))
    incrementSkillUsage('non-existent')
    expect(loadUserSkills()[0].usageCount).toBe(3)
  })
})

/* ================================================================
 * Skill Import / Export
 * ================================================================ */
describe('Skill Import / Export', () => {
  it('exportSkill generates valid SKILL.md format', () => {
    const skill = makeUserSkill()
    const md = exportSkill(skill)
    expect(md).toContain('---')
    expect(md).toContain('name: test-skill')
    expect(md).toContain('description: A test skill')
    expect(md).toContain('# Test Skill')
  })

  it('importSkill parses valid SKILL.md format', () => {
    const md = `---
name: my-skill
description: Does things.
---

# My Skill

## Instructions
Do stuff.`

    const skill = importSkill(md)
    expect(skill).not.toBeNull()
    expect(skill!.name).toBe('my-skill')
    expect(skill!.description).toBe('Does things.')
    expect(skill!.content).toContain('## Instructions')
    expect(skill!.author).toBe('user')
  })

  it('importSkill falls back to legacy JSON format', () => {
    const json = JSON.stringify({ name: 'legacy', displayName: '旧版', description: 'desc' })
    const skill = importSkill(json)
    expect(skill).not.toBeNull()
    expect(skill!.name).toBe('legacy')
  })

  it('importSkill returns null for invalid input', () => {
    expect(importSkill('random garbage')).toBeNull()
    expect(importSkill('{}')).toBeNull()
  })
})

/* ================================================================
 * User Profile
 * ================================================================ */
describe('User Profile Store', () => {
  it('loadProfile returns default when localStorage is empty', () => {
    const profile = loadProfile()
    expect(profile.name).toBe('')
    expect(profile.preferredStyle).toBe('business')
    expect(profile.language).toBe('zh')
  })

  it('saveProfile and loadProfile round-trip', () => {
    const profile: UserProfile = {
      name: '张三', company: 'Acme', department: '财务部', role: '分析师',
      industry: '金融', bio: '资深财务', commonAudiences: ['高层'],
      preferredStyle: 'business', preferredTheme: 'business-blue',
      defaultDuration: '15', language: 'zh',
    }
    saveProfile(profile)
    expect(loadProfile()).toEqual(profile)
  })

  it('isProfileConfigured returns false for empty profile', () => {
    expect(isProfileConfigured()).toBe(false)
  })

  it('isProfileConfigured returns true when name is set', () => {
    saveProfile({ ...loadProfile(), name: '张三' })
    expect(isProfileConfigured()).toBe(true)
  })
})

/* ================================================================
 * Preferences
 * ================================================================ */
describe('Preferences Store', () => {
  it('loadPreferences returns empty array initially', () => {
    expect(loadPreferences()).toEqual([])
  })

  it('recordPreference creates a new entry', () => {
    recordPreference('theme', '正式商务', 'style')
    const prefs = loadPreferences()
    expect(prefs).toHaveLength(1)
    expect(prefs[0].count).toBe(1)
  })

  it('recordPreference increments count for existing entry', () => {
    recordPreference('theme', '正式商务', 'style')
    recordPreference('theme', '正式商务', 'style')
    recordPreference('theme', '正式商务', 'style')
    expect(loadPreferences()[0].count).toBe(3)
  })

  it('getTopPreferences sorts by count desc', () => {
    recordPreference('a', 'A', 'style')
    recordPreference('b', 'B', 'style')
    recordPreference('b', 'B', 'style')
    recordPreference('c', 'C', 'style')
    recordPreference('c', 'C', 'style')
    recordPreference('c', 'C', 'style')
    const top = getTopPreferences('style', 2)
    expect(top).toHaveLength(2)
    expect(top[0].value).toBe('C')
    expect(top[1].value).toBe('B')
  })

  it('getTopPreferences filters by category', () => {
    recordPreference('a', 'A', 'style')
    recordPreference('b', 'B', 'content')
    const style = getTopPreferences('style')
    expect(style).toHaveLength(1)
    expect(style[0].value).toBe('A')
  })

  it('clearPreferences wipes all preferences', () => {
    recordPreference('a', 'A', 'style')
    clearPreferences()
    expect(loadPreferences()).toEqual([])
  })
})

/* ================================================================
 * Templates
 * ================================================================ */
describe('Templates Store', () => {
  it('loadTemplates returns empty array initially', () => {
    expect(loadTemplates()).toEqual([])
  })

  it('saveTemplate adds a new template', () => {
    saveTemplate(makeTemplate())
    expect(loadTemplates()).toHaveLength(1)
  })

  it('saveTemplate updates existing template by id', () => {
    saveTemplate(makeTemplate())
    saveTemplate(makeTemplate({ name: '更新后' }))
    const tpls = loadTemplates()
    expect(tpls).toHaveLength(1)
    expect(tpls[0].name).toBe('更新后')
  })

  it('deleteTemplate removes by id', () => {
    saveTemplate(makeTemplate({ id: 'a' }))
    saveTemplate(makeTemplate({ id: 'b' }))
    deleteTemplate('a')
    expect(loadTemplates()).toHaveLength(1)
    expect(loadTemplates()[0].id).toBe('b')
  })

  it('getDefaultTemplate returns null when none set', () => {
    saveTemplate(makeTemplate())
    expect(getDefaultTemplate()).toBeNull()
  })

  it('setDefaultTemplate sets the correct template', () => {
    saveTemplate(makeTemplate({ id: 'a' }))
    saveTemplate(makeTemplate({ id: 'b' }))
    setDefaultTemplate('b')
    const def = getDefaultTemplate()
    expect(def).not.toBeNull()
    expect(def!.id).toBe('b')
  })

  it('clearDefaultTemplate clears all defaults', () => {
    saveTemplate(makeTemplate({ id: 'a', isDefault: true }))
    clearDefaultTemplate()
    expect(getDefaultTemplate()).toBeNull()
  })

  it('incrementTemplateUsage increments counter', () => {
    saveTemplate(makeTemplate({ id: 'a', usageCount: 10 }))
    incrementTemplateUsage('a')
    expect(loadTemplates()[0].usageCount).toBe(11)
  })
})
