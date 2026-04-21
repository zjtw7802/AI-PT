/**
 * MSW handler — Guided Creation (AI chat)
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_GUIDED_NEXT_STEP } from '@/api/endpoints'
import type { GuidedNextStepReq, GuidedNextStepRes, ApiOk } from '@/api/types'
import { getGuidedResponse } from '../data/factories'

export const guidedHandlers = [
  http.post(EP_GUIDED_NEXT_STEP, async ({ request }) => {
    await delay(400 + Math.random() * 400) // simulate AI latency

    const body = (await request.json()) as GuidedNextStepReq
    const res = getGuidedResponse(body.step, body.userInput)

    return HttpResponse.json<ApiOk<GuidedNextStepRes>>({
      ok: true,
      data: res,
    })
  }),
]
