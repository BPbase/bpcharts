import { defaultEmotionNames } from '../../shared/measures.js'
import { common } from '../../shared/types.js'
import type { ComparisonPlotPluginParams } from './types.js'
export const defaults: ComparisonPlotPluginParams = {
  ...common,
  emotionNames: defaultEmotionNames,
  betaLayout: 'auto',
  topicLayout: 'auto',
  itemLabels: 'auto',
  topicEmotionColors: [],
  barHoverScale: 1,
  barMarkerColors: false,
  groupedScale: 'visible',
  groupedLayout: 'auto',
  mode: 'bar',
  palette: 'topic',
  metric: 'all',
  order: 'input',
  sortBy: '',
  hidden: [],
  barHeight: 10
}
