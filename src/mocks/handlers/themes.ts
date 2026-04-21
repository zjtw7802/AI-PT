/**
 * MSW handler — Themes
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_THEMES } from '@/api/endpoints'
import type { ThemeListRes, ApiOk } from '@/api/types'
import { MOCK_THEMES } from '../data/factories'

export const themeHandlers = [
  http.get(EP_THEMES, async () => {
    await delay(100)
    return HttpResponse.json<ApiOk<ThemeListRes>>({
      ok: true,
      data: { themes: MOCK_THEMES },
    })
  }),
]
