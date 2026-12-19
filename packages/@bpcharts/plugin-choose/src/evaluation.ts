import type { Emotion } from '@bpcharts/theme-choose'
import type { RawDataColumn } from '@orbcharts/core'
import { ProgressPlot } from './plugins/ProgressPlot/ProgressPlot.js'
import { RankPanelPlot, panelHeight } from './plugins/RankPanelPlot/RankPanelPlot.js'
import { emotionEncoding } from './shared/measures.js'

export type EvaluationInput = Record<Emotion, { count: number; words: RawDataColumn[] }>
export type EvaluationPart = 'positiveShare' | 'neutralShare' | 'negativeShare' | 'positiveWords' | 'negativeWords'
export type EvaluationOptions = {
  graphicRenderer?: 'svg' | 'canvas'
  extraction?: string
  /** 正負評價用詞排行的滑入粗細倍率。 */
  barHoverScale?: number
  expanded?: Partial<Record<'positive' | 'negative', boolean>>
}

/**
 * 三個評價環共用一份分母，各實例有自己的圖層與事件流。
 * 評價環以 `value.fold` 讀取同一列的三種情緒，建立圖表時須一併傳入 `encoding`。
 */
export function evaluationRecipe(input: EvaluationInput, options: EvaluationOptions = {}) {
  const roles = ['positive', 'neutral', 'negative'] as const
  const graphicRenderer = options.graphicRenderer ?? 'canvas'
  const total = roles.reduce((sum, key) => sum + input[key].count, 0)
  if (!Number.isFinite(total) || roles.some((key) => input[key].count < 0))
    throw new RangeError('Invalid article counts')
  const rings = roles.map((emotion) => {
    const params = { emotion, total, graphicRenderer }
    const id = `${emotion}Share` as const
    const size = emotion === 'neutral' ? 140 : 168
    return {
      id,
      emotion,
      params,
      width: size,
      height: size,
      type: 'ProgressPlot' as const,
      create: () => new ProgressPlot(params),
      data: [{ id, ...Object.fromEntries(roles.map((key) => [key, input[key].count])) }] as RawDataColumn[],
      encoding: emotionEncoding()
    }
  })
  const panels = (['positive', 'negative'] as const).map((emotion) => {
    const params = {
      emotion,
      total: input[emotion].count,
      barHoverScale: options.barHoverScale ?? 1,
      graphicRenderer,
      expanded: !!options.expanded?.[emotion],
      extraction: options.extraction ?? '評價用詞'
    }
    const height = panelHeight(input[emotion].words.length, params.expanded) + 8
    return {
      width: 288,
      height,
      id: `${emotion}Words` as const,
      emotion,
      params,
      type: 'RankPanelPlot' as const,
      create: () => new RankPanelPlot(params),
      data: input[emotion].words,
      encoding: {}
    }
  })
  return [...rings, ...panels]
}
