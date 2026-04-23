import { create } from 'zustand'
import { subscribeWithSelector, persist, createJSONStorage } from 'zustand/middleware'
import { useState, useEffect } from 'react'
import { idbStorage } from './project-db'
import type { Section } from '@/components/outline/types'

/* ========== Shared Types ========== */

/** Data collected during guided creation */
export interface SummaryData {
  theme?: string
  audience?: string
  duration?: string
  keyPoints?: string[]
  style?: string
  additionalInfo?: string[]
  /** 行业标签：金融/科技/教育/医疗/制造/零售/政务/法律/其他 */
  industry?: string
  /** 用户选择的PPT模板ID，跨页面传递以保证模板风格一致 */
  templateId?: string
}

/** Chat message in the guided creation flow */
export interface ChatMessage {
  id: string
  role: 'ai' | 'user'
  content: string
  options?: string[]
  isTyping?: boolean
}

/** How the project was created */
export type ProjectSource =
  | 'guided'     // from guided creation page
  | 'document'   // from document upload
  | 'ppt-optimize' // from PPT optimization
  | 'template'   // from template-based creation
  | 'blank'      // from blank slate

/** Project lifecycle status */
export type ProjectStatus = 'collecting' | 'outline' | 'preview' | 'exported'

/** Theme configuration for preview/export */
export interface ThemeConfig {
  id: string
  name: string
  primary: string
  bg: string
  text: string
  fontHeading?: string
  fontBody?: string
  accent?: string
}

/** A single project's complete data */
export interface Project {
  id: string
  name: string
  source: ProjectSource
  status: ProjectStatus
  createdAt: string
  updatedAt: string

  /** Collected info from guided creation */
  summaryData: SummaryData

  /** Chat history from guided creation (optional, for resumability) */
  chatMessages: ChatMessage[]
  chatStep: number

  /** Outline sections with slides */
  sections: Section[]

  /** Preview theme configuration */
  theme: ThemeConfig

  /** User-selected PPT template ID for preserving template style across pages */
  templateId?: string
}

/* ========== Default Values ========== */

const DEFAULT_THEME: ThemeConfig = {
  id: 'business-blue',
  name: '商务蓝',
  primary: 'hsl(230, 80%, 56%)',
  bg: 'hsl(228, 24%, 6%)',
  text: 'hsl(220, 20%, 95%)',
}

function createProjectId(): string {
  return `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
}

function now(): string {
  return new Date().toISOString()
}

function createEmptyProject(source: ProjectSource = 'guided'): Project {
  const ts = now()
  return {
    id: createProjectId(),
    name: '未命名项目',
    source,
    status: 'collecting',
    createdAt: ts,
    updatedAt: ts,
    summaryData: {},
    chatMessages: [],
    chatStep: 0,
    sections: [],
    theme: { ...DEFAULT_THEME },
  }
}

/* ========== Store Interface ========== */

export interface ProjectState {
  /** The currently active project (null = no project open) */
  project: Project | null

  /** List of recently saved projects (for HistoryPage) — later backed by IndexedDB */
  recentProjects: Project[]

  /* ---- Project lifecycle ---- */
  /** Start a new project */
  createProject: (source: ProjectSource, name?: string) => string
  /** Load an existing project by ID from recentProjects */
  loadProject: (projectId: string) => boolean
  /** Close the current project without deleting it */
  closeProject: () => void
  /** Delete a project from recentProjects */
  deleteProject: (projectId: string) => void

  /* ---- Guided creation ---- */
  /** Update summary data from the guided creation flow */
  setSummaryData: (data: SummaryData) => void
  /** Merge partial summary data */
  mergeSummaryData: (partial: Partial<SummaryData>) => void
  /** Save chat state for resumability */
  setChatState: (messages: ChatMessage[], step: number) => void

  /* ---- Outline editing ---- */
  /** Replace all sections */
  setSections: (sections: Section[]) => void
  /** Update sections via functional updater (for use with drag-drop, etc.) */
  updateSections: (updater: (prev: Section[]) => Section[]) => void

  /* ---- Preview / Export ---- */
  /** Set the theme for preview */
  setTheme: (theme: ThemeConfig) => void
  /** Update project status */
  setStatus: (status: ProjectStatus) => void

  /* ---- Metadata ---- */
  /** Rename the project */
  setName: (name: string) => void

  /* ---- Internal ---- */
  /** Save current project to recentProjects list */
  _saveToRecent: () => void
}

/* ========== Store Implementation ========== */

export const useProjectStore = create<ProjectState>()(
  persist(
    subscribeWithSelector((set, get) => ({
    project: null,
    recentProjects: [],

    /* ---- Project lifecycle ---- */

    createProject: (source, name) => {
      const project = createEmptyProject(source)
      if (name) project.name = name
      set({ project })
      return project.id
    },

    loadProject: (projectId) => {
      const { recentProjects } = get()
      const found = recentProjects.find(p => p.id === projectId)
      if (!found) return false
      set({ project: { ...found } })
      return true
    },

    closeProject: () => {
      // Auto-save before closing
      get()._saveToRecent()
      set({ project: null })
    },

    deleteProject: (projectId) => {
      set(state => ({
        recentProjects: state.recentProjects.filter(p => p.id !== projectId),
        // If the deleted project is currently open, close it
        project: state.project?.id === projectId ? null : state.project,
      }))
    },

    /* ---- Guided creation ---- */

    setSummaryData: (data) => {
      set(state => {
        if (!state.project) return state
        return {
          project: { ...state.project, summaryData: data, updatedAt: now() },
        }
      })
    },

    mergeSummaryData: (partial) => {
      set(state => {
        if (!state.project) return state
        return {
          project: {
            ...state.project,
            summaryData: { ...state.project.summaryData, ...partial },
            updatedAt: now(),
          },
        }
      })
    },

    setChatState: (messages, step) => {
      set(state => {
        if (!state.project) return state
        return {
          project: {
            ...state.project,
            chatMessages: messages,
            chatStep: step,
            updatedAt: now(),
          },
        }
      })
    },

    /* ---- Outline editing ---- */

    setSections: (sections) => {
      set(state => {
        if (!state.project) return state
        return {
          project: {
            ...state.project,
            sections,
            status: state.project.status === 'collecting' ? 'outline' : state.project.status,
            updatedAt: now(),
          },
        }
      })
      // Auto-save on outline changes
      get()._saveToRecent()
    },

    updateSections: (updater) => {
      set(state => {
        if (!state.project) return state
        return {
          project: {
            ...state.project,
            sections: updater(state.project.sections),
            updatedAt: now(),
          },
        }
      })
      get()._saveToRecent()
    },

    /* ---- Preview / Export ---- */

    setTheme: (theme) => {
      set(state => {
        if (!state.project) return state
        return {
          project: { ...state.project, theme, updatedAt: now() },
        }
      })
      get()._saveToRecent()
    },

    setStatus: (status) => {
      set(state => {
        if (!state.project) return state
        return {
          project: { ...state.project, status, updatedAt: now() },
        }
      })
      // Auto-save to recent list on status transitions
      get()._saveToRecent()
    },

    /* ---- Metadata ---- */

    setName: (name) => {
      set(state => {
        if (!state.project) return state
        // Auto-derive name from theme if first rename
        return {
          project: { ...state.project, name, updatedAt: now() },
        }
      })
    },

    /* ---- Internal ---- */

    _saveToRecent: () => {
      const { project, recentProjects } = get()
      if (!project) return

      const idx = recentProjects.findIndex(p => p.id === project.id)
      const updated = [...recentProjects]
      if (idx >= 0) {
        updated[idx] = { ...project }
      } else {
        // Add to front, keep max 50 recent projects
        updated.unshift({ ...project })
        if (updated.length > 50) updated.pop()
      }
      set({ recentProjects: updated })
    },
  })),
    {
      name: 'ai-ppt:project-store',
      storage: createJSONStorage(() => idbStorage),
      // Only persist data fields, not functions
      partialize: (state) => ({
        project: state.project,
        recentProjects: state.recentProjects,
      }),
    }
  )
)

/* ========== Selectors (for fine-grained subscriptions) ========== */

/** Get current project or null */
export const selectProject = (s: ProjectState) => s.project

/** Get outline sections (empty array if no project) — stable ref when null */
const EMPTY_SECTIONS: Section[] = []
export const selectSections = (s: ProjectState) => s.project?.sections ?? EMPTY_SECTIONS

/** Get summary data (empty object if no project) */
export const selectSummaryData = (s: ProjectState) => s.project?.summaryData ?? {}

/** Get total slide count */
export const selectTotalSlides = (s: ProjectState) =>
  (s.project?.sections ?? []).reduce((acc, sec) => acc + sec.slides.length, 0)

/** Get total duration in seconds */
export const selectTotalDuration = (s: ProjectState) =>
  (s.project?.sections ?? []).reduce(
    (acc, sec) => acc + sec.slides.reduce((a, sl) => a + sl.duration, 0),
    0
  )

/** Get project theme */
export const selectTheme = (s: ProjectState) => s.project?.theme ?? DEFAULT_THEME

/** Check if a project is currently loaded */
export const selectHasProject = (s: ProjectState) => s.project !== null

/* ========== Hydration Utilities ========== */

/**
 * Hook that returns true once the store has finished rehydrating from IndexedDB.
 * Use this to gate mount effects that depend on persisted data.
 */
export function useStoreHydrated(): boolean {
  // Zustand persist exposes an `onFinishHydration` subscription
  const [hydrated, setHydrated] = useState(
    useProjectStore.persist.hasHydrated()
  )

  useEffect(() => {
    const unsub = useProjectStore.persist.onFinishHydration(() => {
      setHydrated(true)
    })
    return unsub
  }, [])

  return hydrated
}
