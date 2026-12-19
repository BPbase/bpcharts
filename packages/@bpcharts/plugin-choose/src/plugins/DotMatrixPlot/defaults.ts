import { common } from '../../shared/types.js'
import type { DotMatrixPlotPluginParams } from './types.js'
export const defaults: DotMatrixPlotPluginParams = {
  ...common,
  itemLabels: 'auto',
  relationColors: [],
  relationLayout: 'auto',
  calendarLayout: 'auto',
  calendarSeriesColors: false,
  itemLayout: 'auto',
  sizeScaleType: 'area',
  bestScope: 'visible',
  mode: 'calendar',
  start: '',
  end: '',
  footer: 0,
  unit: 'day',
  period: '',
  limit: 10,
  expanded: false,
  hidden: []
}
