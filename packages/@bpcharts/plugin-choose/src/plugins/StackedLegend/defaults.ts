import { choosePalettes as p } from '@bpcharts/theme-choose'
import type { StackedLegendPluginParams } from './types.js'
export const defaults: StackedLegendPluginParams = {
  items: [
    { label: '正面篇數', color: p.authorEmotion.positive },
    { label: '中立篇數', color: p.authorEmotion.neutral },
    { label: '負面篇數', color: p.authorEmotion.negative }
  ],
  top: 4,
  right: 16
}
