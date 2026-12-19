import { color, interpolateRgb } from 'd3'
import { hex, positive, unit } from '../../shared/types.js'
import type { RankBadgePlotPluginParams as Params } from './types.js'
import { defaults } from './defaults.js'
export function validateBadge(p: Params) {
  return (
    ['rank', 'value'].includes(p.scaleBy) &&
    ['radius', 'area'].includes(p.sizeScaleType) &&
    ['auto', 'desktop', 'mobile'].includes(p.device) &&
    positive(p.minSize) &&
    positive(p.maxSize) &&
    p.maxSize >= p.minSize &&
    typeof p.unit === 'string' &&
    [p.minFill, p.maxFill].every(
      (f) =>
        !!f &&
        hex(f.color) &&
        unit(f.opacity) &&
        (!f.stops || (Array.isArray(f.stops) && f.stops.length >= 2 && f.stops.every(hex)))
    ) &&
    p.minFill.stops?.length === p.maxFill.stops?.length
  )
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
function sample(stops: number[], t: number) {
  const index = Math.min(3, Math.floor(t * 4))
  return mix(stops[index], stops[index + 1], t * 4 - index)
}

export function badgeScale(values: number[], p: Params = defaults) {
  if (!validateBadge(p)) throw new RangeError('Invalid badge range or fills')
  const valid = values.flatMap((value, index) => (Number.isFinite(value) && value >= 0 ? [{ value, index }] : []))
  const min = Math.min(...valid.map((d) => d.value)),
    max = Math.max(...valid.map((d) => d.value))
  return valid.map(({ value, index }, i) => {
    const t = valid.length === 1 ? 0 : i / (valid.length - 1)
    const u = min === max ? (max > 0 || valid.length === 1 ? 1 : 0) : (value - min) / (max - min)
    const rank = p.scaleBy === 'rank'
    const weight = rank ? sample([1, 0.6, 0.4, 0.2, 0], t) : u
    const anchor = sample([190, 150, 130, 115, 95], t)
    const size = rank
      ? mix(p.minSize, p.maxSize, (anchor - 95) / 95)
      : p.sizeScaleType === 'area'
        ? Math.sqrt(mix(p.minSize ** 2, p.maxSize ** 2, u))
        : mix(p.minSize, p.maxSize, u)
    const styleT = rank
      ? t
      : size >= 150
        ? (190 - size) / 160
        : size >= 130
          ? 0.25 + (150 - size) / 80
          : size >= 115
            ? 0.5 + (130 - size) / 60
            : 0.75 + (115 - size) / 80
    const position = Math.max(0, Math.min(1, styleT))
    const ratio = size / sample([190, 150, 130, 115, 95], position)
    const blend = (a: string, b: string) => color(interpolateRgb(a, b)(weight))!.formatHex().toUpperCase()
    return {
      index,
      size,
      fill: blend(p.minFill.color, p.maxFill.color),
      gradient: p.minFill.stops?.map((stop, n) => blend(stop, p.maxFill.stops![n])),
      opacity: mix(p.minFill.opacity, p.maxFill.opacity, weight),
      font: sample([18, 15, 14, 13, 12], position) * ratio,
      line: sample([36, 22, 22, 20, 20], position) * ratio,
      inset: sample([20, 20, 15, 13, 10], position) * ratio
    }
  })
}

export function badgeLayout(values: number[], params: Params, width: number, mobile: boolean) {
  const items = badgeScale(values, params)
  const rows: (typeof items)[] = []
  let used = 0
  for (const item of items) {
    if (!rows.length || mobile || used + item.size + 60 > width) {
      rows.push([])
      used = 0
    }
    rows[rows.length - 1].push(item)
    used += item.size + 60
  }
  let top = 0
  const result = rows.flatMap((row) => {
    const max = Math.max(...row.map((c) => Math.min(c.size, width * 0.9)))
    const y = top + max / 2
    top += max + 100
    let left = (width - row.reduce((n, c) => n + c.size + 60, 0)) / 2
    return row.map((item) => {
      const x = left + 30 + item.size / 2
      left += item.size + 60
      return { ...item, x, y, scale: Math.min(1, (width * 0.9) / item.size) }
    })
  })
  return { items: result, height: top }
}
