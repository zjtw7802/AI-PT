/**
 * MSW handler — Guided Creation (AI chat)
 */
import { http, HttpResponse, delay } from 'msw'
import { EP_GUIDED_NEXT_STEP, EP_GUIDED_NEXT_STEP_STREAM } from '@/api/endpoints'
import type { GuidedNextStepReq, GuidedNextStepRes, ApiOk } from '@/api/types'
import { getGuidedResponse } from '../data/factories'

  /** Encode an SSE data frame */
  function sseFrame(data: unknown): string {
    return `data: ${JSON.stringify(data)}\n\n`
  }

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

  http.post(EP_GUIDED_NEXT_STEP_STREAM, async ({ request }) => {
    await delay(200 + Math.random() * 200)

    const body = (await request.json()) as GuidedNextStepReq
    const res = getGuidedResponse(body.step, body.userInput)

    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        // Send chunk events for the content
        controller.enqueue(encoder.encode(sseFrame({ type: 'chunk', content: res.content })))
        await delay(100)
        // Send done event with the full result
        controller.enqueue(encoder.encode(sseFrame({ type: 'done', result: res })))
        controller.close()
      },
    })

    return new HttpResponse(stream, {
      headers: { 'Content-Type': 'text/event-stream' },
    })
  }),
]
