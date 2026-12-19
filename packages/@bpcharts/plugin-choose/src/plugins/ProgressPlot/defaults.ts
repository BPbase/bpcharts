import { defaultEmotionNames } from '../../shared/measures.js'
import { common } from '../../shared/types.js'
import type { ProgressPlotPluginParams } from './types.js'
export const defaults: ProgressPlotPluginParams = {
  ...common,
  emotionNames: defaultEmotionNames,
  variant: 'sentiment',
  emotion: 'positive',
  total: 'auto',
  diameter: 'auto',
  strokeWidth: 16,
  title: 'auto'
}
