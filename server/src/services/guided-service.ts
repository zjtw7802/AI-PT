import { getLLMProvider } from './llm/openai.js'
import { loadPrompt } from './llm/load-prompt.js'
import { guidedNextStepResSchema } from '../shared/schemas.js'
import type { GuidedNextStepReq, GuidedNextStepRes, SummaryData } from '../shared/types.js'

// 槽位完整性检查
function validateSlots(summaryData: SummaryData, step: number): {
  missingSlots: string[]
  suggestions: string[]
} {
  const missing: string[] = []
  const suggestions: string[] = []

  if (step >= 1 && !summaryData.theme) {
    missing.push('theme')
    suggestions.push('请先确认演示主题')
  }
  if (step >= 3 && !summaryData.audience) {
    missing.push('audience')
    suggestions.push('请确认目标受众')
  }
  if (step >= 4 && !summaryData.duration) {
    missing.push('duration')
    suggestions.push('请确认演示时长')
  }
  if (step >= 5 && (!summaryData.keyPoints || summaryData.keyPoints.length === 0)) {
    missing.push('keyPoints')
    suggestions.push('请提供核心要点')
  }
  if (step >= 6 && !summaryData.style) {
    missing.push('style')
    suggestions.push('请确认演示风格')
  }

  return { missingSlots: missing, suggestions }
}

// 解析时长字符串为分钟数
function parseDuration(duration: string): number {
  const str = duration.trim().toLowerCase().replace(/\s+/g, '')

  // 匹配 "1小时30分钟" / "1.5小时" / "1h30m"
  const hourMinMatch = str.match(/(\d+(?:\.\d+)?)小时(\d+)?分钟?/)
  if (hourMinMatch) {
    const hours = parseFloat(hourMinMatch[1])
    const minutes = hourMinMatch[2] ? parseInt(hourMinMatch[2], 10) : 0
    return Math.round(hours * 60 + minutes)
  }

  // 匹配 "1h30m" / "1.5h" / "30m"
  const hmMatch = str.match(/(\d+(?:\.\d+)?)h(\d+)?m?/)
  if (hmMatch) {
    const hours = parseFloat(hmMatch[1])
    const minutes = hmMatch[2] ? parseInt(hmMatch[2], 10) : 0
    return Math.round(hours * 60 + minutes)
  }

  // 匹配纯数字（分钟）
  const numMatch = str.match(/^(\d+(?:\.\d+)?)(分钟|min)?$/)
  if (numMatch) {
    return Math.round(parseFloat(numMatch[1]))
  }

  return 0
}

// 合理性校验
function validateReasonability(summaryData: SummaryData): string[] {
  const warnings: string[] = []

  if (summaryData.duration && summaryData.keyPoints && summaryData.keyPoints.length > 0) {
    const durationMinutes = parseDuration(summaryData.duration)
    if (durationMinutes > 0) {
      const suggestedMax = Math.round(durationMinutes * 1.5)
      const suggestedMin = Math.round(durationMinutes * 1.0)
      const keyPointCount = summaryData.keyPoints.length

      if (keyPointCount > suggestedMax) {
        warnings.push(
          `关键要点数量（${keyPointCount}个）较多，${durationMinutes}分钟建议控制在${suggestedMin}-${suggestedMax}页。建议精简要点或延长时间。`,
        )
      } else if (keyPointCount < suggestedMin) {
        warnings.push(
          `关键要点数量（${keyPointCount}个）较少，${durationMinutes}分钟可以容纳${suggestedMin}-${suggestedMax}页内容。建议补充更多要点。`,
        )
      }
    }
  }

  return warnings
}

export async function handleGuidedNextStep(
  req: GuidedNextStepReq,
): Promise<GuidedNextStepRes> {
  const llm = getLLMProvider()

  // 运行校验逻辑
  const slotValidation = validateSlots(req.summaryData, req.step)
  const reasonabilityWarnings = validateReasonability(req.summaryData)

  let validationContext = ''
  if (slotValidation.missingSlots.length > 0) {
    validationContext += `\n【槽位缺失提醒】以下信息尚未收集完整：\n`
    slotValidation.missingSlots.forEach((slot, i) => {
      validationContext += `- ${slot}: ${slotValidation.suggestions[i]}\n`
    })
  }
  if (reasonabilityWarnings.length > 0) {
    validationContext += `\n【合理性提醒】\n`
    reasonabilityWarnings.forEach((w) => {
      validationContext += `- ${w}\n`
    })
  }

  let systemPrompt = loadPrompt('guided-step', {
    step: String(req.step),
    summaryData: JSON.stringify(req.summaryData, null, 2),
  })

  if (validationContext) {
    systemPrompt +=
      `\n\n---\n参考：以下信息如用户已提供请直接使用，仅当确实缺失时才自然引导用户补充（注意避免重复提问）：${validationContext}`
  }

  // Build message history for LLM context
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    // Include recent conversation history (last 10 messages max)
    ...req.conversationHistory.slice(-10).map((msg) => ({
      role: (msg.role === 'ai' ? 'assistant' : 'user') as 'assistant' | 'user',
      content: msg.content,
    })),
    { role: 'user' as const, content: req.userInput },
  ]

  return llm.chatJSON(messages, guidedNextStepResSchema, {
    temperature: 0.7,
  })
}
