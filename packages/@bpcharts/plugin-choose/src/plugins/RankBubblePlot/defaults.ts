import { common } from '../../shared/types.js'
import type { RankBubblePlotPluginParams } from './types.js'

export const keywordClassic = { layout: 'fixed', highlight: 'classic' } as const
export const keywordBubble = {
  layout: 'force',
  highlight: 'halo',
  styles: { ...common.styles, transitionDuration: 500 }
} as const
export const defaults: RankBubblePlotPluginParams = {
  ...common,
  ...keywordClassic,
  forceStrength: 0.08,
  velocityDecay: 0.3,
  collisionSpacing: 2,
  radiusScale: 1,
  device: 'auto',
  radiusBands: [
    [55, 5],
    [45, 10],
    [35, 5],
    [30, 5],
    [20, 50]
  ].map(([radius, count]) => ({ radius, count, showLabel: true })),
  mobileRadiusBands: [
    [30, 10],
    [20, 8],
    [10, 3]
  ].map(([radius, count], i) => ({ radius, count, showLabel: i < 2 })),
  slots: [],
  startDeg: 50,
  space: 8,
  minFontSize: 2,
  bubbleFontAdjustRate: 0.6,
  sizeScaleType: 'area',
  groupBy: 'none',
  haloScale: 1.8,
  haloDuration: 600,
  haloStops: [1, 1],
  metric: 'count',
  unit: ''
}
