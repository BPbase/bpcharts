import { defaultEmotionNames } from '../../shared/measures.js'
import { common } from '../../shared/types.js'
import type { SharePlotPluginParams } from './types.js'
export const defaults: SharePlotPluginParams = {
  ...common,
  emotionNames: defaultEmotionNames,
  topicEmotionColors: [],
  mode: 'channel',
  origin: 'news',
  metric: 'all',
  emotionEmphasis: 'hover',
  emotionLayout: 'auto',
  channelLayout: 'auto',
  channelTitle: '',
  top: 3
}
