import { common } from '../../shared/types.js'
import type { TrendPlotPluginParams } from './types.js'
export const defaults: TrendPlotPluginParams = {
  ...common,
  mode: 'emotion',
  unit: 'day',
  start: '',
  end: '',
  hidden: [],
  footer: 0,
  incompleteCategories: [],
  timeAxisHit: false,
  calendarAxis: false,
  extendDomain: false,
  showPeaks: false
}
