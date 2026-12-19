import { choosePalettes as colors } from '@bpcharts/theme-choose'
import { assets } from './chooseAssets.js'
import type { Datum, Shape } from './types.js'
import { format, mark } from './transition.js'

export const reactions = ['like', 'wow', 'ha', 'love', 'cry', 'angry'] as const
export const origins = ['news', 'facebook', 'instagram', 'forum', 'blog', 'youtube'] as const
export const icon = (name: keyof typeof assets, x: number, y: number, size: number): Shape => ({
  image: assets[name],
  x: x - size / 2,
  y: y - size / 2,
  width: size,
  height: size,
  fill: 'none'
})
export function reaction(d: Datum) {
  const key = reactions.find((k) => k === d.category)
  return { key, fill: colors.reactions[key ?? 'fallback'] }
}
export function shareHit(d: Datum, total: number, extra: { emotion?: 'negative' | 'neutral' | 'positive' } = {}) {
  const percent = total > 0 ? (d.value / total) * 100 : 0
  return mark(d, {
    ...extra,
    percent,
    displayValue: format(d.value) + ' 次 · ' + Number(percent.toFixed(1)) + '%'
  })
}
