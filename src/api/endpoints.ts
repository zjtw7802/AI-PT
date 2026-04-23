/**
 * API endpoint constants.
 *
 * All paths are relative to `API_BASE`.
 * When the real backend is ready, just change `API_BASE`
 * (or set it via env var `VITE_API_BASE`).
 */

export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api/v1'

/* ---------- Guided Creation ---------- */
export const EP_GUIDED_NEXT_STEP = `${API_BASE}/guided-creation/next-step` as const
export const EP_GUIDED_NEXT_STEP_STREAM = `${API_BASE}/guided-creation/next-step/stream` as const

/* ---------- Outline ---------- */
export const EP_OUTLINE_GENERATE  = `${API_BASE}/outline/generate` as const
export const EP_OUTLINE_GENERATE_STREAM = `${API_BASE}/outline/generate/stream` as const
export const EP_OUTLINE_REFINE    = `${API_BASE}/outline/refine` as const
export const EP_OUTLINE_EDIT      = `${API_BASE}/outline/edit` as const

/* ---------- Documents ---------- */
export const EP_DOC_ANALYZE       = `${API_BASE}/documents/analyze` as const
export const EP_DOC_TO_OUTLINE    = `${API_BASE}/documents/convert-to-outline` as const

/* ---------- PPT Analysis (Beautify) ---------- */
export const EP_PPT_ANALYZE       = `${API_BASE}/ppt/analyze` as const
export const EP_PPT_OPTIMIZE      = `${API_BASE}/ppt/optimize` as const

/* ---------- Projects ---------- */
export const EP_PROJECTS          = `${API_BASE}/projects` as const
export const EP_PROJECT           = (id: string) => `${API_BASE}/projects/${id}` as const

/* ---------- Export ---------- */
export const EP_EXPORT            = `${API_BASE}/export` as const

/* ---------- Skills ---------- */
export const EP_SKILLS            = `${API_BASE}/skills` as const
export const EP_SKILL             = (id: string) => `${API_BASE}/skills/${id}` as const
export const EP_SKILL_EXPORT      = (id: string) => `${API_BASE}/skills/${id}/export` as const
export const EP_SKILL_IMPORT      = `${API_BASE}/skills/import` as const

/* ---------- Templates ---------- */
export const EP_TEMPLATES         = `${API_BASE}/templates` as const
export const EP_TEMPLATE          = (id: string) => `${API_BASE}/templates/${id}` as const
export const EP_TEMPLATE_DEFAULT  = (id: string) => `${API_BASE}/templates/${id}/set-default` as const

/* ---------- Themes ---------- */
export const EP_THEMES            = `${API_BASE}/themes` as const

/* ---------- User ---------- */
export const EP_PROFILE           = `${API_BASE}/profile` as const
export const EP_PREFERENCES       = `${API_BASE}/preferences` as const
