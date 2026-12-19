import { choosePalettes as colors } from '@bpcharts/theme-choose'
import {
  label,
  target,
  type Scene,
  type Frame,
  type Motion,
  type Shape,
  type Datum,
  type PickData
} from './types.js'

export type Tween = (key: string, to: number, initial?: number) => number
export type LiveScene = Scene & { coordinates?: Map<string, number> }

/** Interpolate from the actual last frame, even if a previous update was interrupted. */
export function transition(previous: LiveScene, draw: (t: Tween, motion: Motion) => Frame): LiveScene {
  const start = previous.coordinates
  const coordinates = new Map<string, number>()
  const scene: LiveScene = (motion) => {
    const progress = 1 - (1 - motion.enter) ** 3
    return draw((key, to, initial = 0) => {
      const from = start?.get(key) ?? initial
      const value = progress === 1 ? to : from + (to - from) * progress
      coordinates.set(key, value)
      return value
    }, motion)
  }
  scene.coordinates = coordinates
  return scene
}

export function mark(d: Datum, fields: Partial<PickData> = {}, text?: string) {
  const meta = d.data ?? {}
  return target(
    d,
    text ??
      [d.series, d.name || d.category, fields.displayValue ?? d.value.toLocaleString('zh-TW') + ' 則']
        .filter(Boolean)
        .join(' · '),
    {
      topic: meta.topic,
      item: meta.item,
      clusterId: meta.clusterId,
      date: meta.date,
      ...fields
    }
  )
}
export function rect(x: number, y: number, width: number, height: number, fill: string, corner = 0): Shape {
  return { x, y, width: Math.max(0, width), height: Math.max(0, height), fill, corner }
}
export const dot = (x: number, y: number, radius: number, fill: string): Shape => ({ x, y, radius, fill })
export const text = (
  x: number,
  y: number,
  name: string,
  size = 13,
  fill: string = colors.ui.label,
  align: Shape['anchor'] = 'middle',
  weight = 500
) => label(x, y, name, size, fill, weight, align)
export const short = (s: string, n: number) =>
  Array.from(s).length > n
    ? Array.from(s)
        .slice(0, Math.max(1, n - 1))
        .join('') + '…'
    : s
export const format = (n: number) => Math.round(n).toLocaleString('zh-TW')
/** 主題色。索引取自 core 的 categoryIndex 或 seriesIndex，篩選資料時顏色不變。 */
export const topicColor = (index: number) =>
  colors.topics[(Number.isInteger(index) && index >= 0 ? index : 0) % colors.topics.length]
export const feelings = ['neutral', 'positive', 'negative'] as const
export const names = { all: '總聲量', neutral: '中立', positive: '正面', negative: '負面' }
export const amount = (d: Datum, key: string) => {
  const v = key === 'all' ? d.value : d.measures?.[key]
  return v !== undefined && Number.isFinite(v) && v >= 0 ? v : 0
}
export function groups(rows: Datum[]) {
  const map = new Map<string, Datum[]>()
  for (const row of rows) {
    if (!map.has(row.series)) map.set(row.series, [])
    map.get(row.series)!.push(row)
  }
  return Array.from(map.values())
}
export function more(frame: Frame, row: Datum, w: number, y: number, expanded: boolean) {
  const title = expanded ? '收合結果 ▴' : '展開更多結果 ▾'
  frame.More.push(
    {
      ...rect(10, y - 18, w - 20, 36, colors.ui.background),
      stroke: colors.axis.slider,
      line: 0.6,
      target: target({ ...row, id: 'more' }, title, { action: expanded ? 'collapse' : 'expand' })
    },
    text(w / 2, y, title, 14, colors.keyword.keyword)
  )
}

/** Only round exposed ends, leaving adjacent segments flush. */
export function verticalSegment(
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  top: boolean,
  bottom = false
): Shape {
  if (!top && !bottom) return rect(x - w / 2, y, w, h, fill)
  const r = Math.min(w / 2, h / (top && bottom ? 2 : 1))
  const a = top ? r : 0,
    b = bottom ? r : 0
  return {
    x: x - w / 2,
    y,
    fill,
    path: `M0 ${a}Q0 0 ${a} 0H${w - a}Q${w} 0 ${w} ${a}V${h - b}Q${w} ${h} ${w - b} ${h}H${b}Q0 ${h} 0 ${h - b}Z`
  }
}

export function guide(
  x: number,
  y: number,
  dx: number,
  dy: number,
  stroke: string = colors.ui.border,
  dashed = true
): Shape {
  return { x, y, path: 'M0 0l' + dx + ' ' + dy, fill: 'none', stroke, line: 1, dash: dashed ? [3, 2] : undefined }
}

// Keep the measure anchored at zero. Only the free end has a cap.
export function valueBar(x: number, y: number, width: number, thickness: number, fill: string): Shape {
  const w = Math.max(0, width),
    r = Math.min(w, thickness / 2)
  return {
    x,
    y: y - thickness / 2,
    fill,
    path: `M0 0H${w - r}Q${w} 0 ${w} ${r}V${thickness - r}Q${w} ${thickness} ${w - r} ${thickness}H0Z`
  }
}
