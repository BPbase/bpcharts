import { choosePalettes as p } from '@bpcharts/theme-choose'
import { common } from '../../shared/types.js'
import type { RankBadgePlotPluginParams } from './types.js'
export const topicClassic = { scaleBy: 'rank' } as const
export const topicWeighted = { scaleBy: 'value', sizeScaleType: 'area' } as const
export const defaults: RankBadgePlotPluginParams = {
  ...common,
  ...topicClassic,
  sizeScaleType: 'area',
  minSize: 95,
  maxSize: 190,
  device: 'auto',
  unit: '則',
  minFill: { color: p.badge.fill, opacity: p.badge.opacity[4] },
  maxFill: { color: p.badge.fill, opacity: 1 }
}
