import { common } from '../../shared/types.js'
import type { RadialRelationPlotPluginParams } from './types.js'
export const defaults: RadialRelationPlotPluginParams = {
  ...common,
  itemLabels: 'auto',
  radarColors: [],
  radarTopicOrder: [],
  radarItemLabel: 'auto',
  networkLayout: 'auto',
  itemLayout: 'auto',
  sizeScaleType: 'area',
  total: 'auto',
  mode: 'orbit',
  category: 'all',
  hidden: [],
  center: 'auto',
  showRelationPercent: true
}
