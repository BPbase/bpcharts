import { defaultEmotionNames } from '../../shared/measures.js'
import { common } from '../../shared/types.js'
import type { RankPanelPlotPluginParams } from './types.js'
export const defaults: RankPanelPlotPluginParams = {
  ...common,
  emotionNames: defaultEmotionNames,
  barHoverScale: 1,
  variant: 'words',
  panelLayout: 'auto',
  channelScale: 'group',
  channelTopics: [],
  channelLabelHit: false,
  viewSeriesColors: false,
  viewLabelHit: false,
  compact: false,
  authorIcons: ['reporter', 'celebrity'],
  authorAlign: 'auto',
  authorColors: [],
  opinionColors: [],
  opinionPercentFormat: 'fixed',
  opinionLayout: 'auto',
  filter: 'all',
  emotion: 'positive',
  total: 'auto',
  percentName: '占比',
  title: 'auto',
  extraction: '評價用詞',
  limit: 5,
  expanded: false,
  maxBarWidth: 110,
  columnSize: 20,
  metric: 'count'
}
