import type { ModelDatumSeries, Size } from '@orbcharts/core'

export interface CommonParams {
  /** 使用第幾個資料集，從 0 起算。 */
  datasetIndex: number
  /** 資料圖形繪製方式。文字與無障礙標籤使用 SVG。 */
  graphicRenderer: 'svg' | 'canvas'
  /** 動畫時間以毫秒計算，0 立即顯示。 */
  styles: { transitionDuration: number; unhighlightedOpacity: number; highlightTarget: 'none' }
  /** 無資料時的提示。 */
  emptyText: string
}
export interface LayerStyle {
  /** 此圖層的透明度，範圍 0 到 1。 */
  opacity: number
}
export type Datum = ModelDatumSeries & {
  value: number
  /** 由 `value.fold` 合併的各項數值，情緒以 positive、neutral、negative、all 為鍵。 */
  measures?: Record<string, number>
}
export interface TrendReading {
  date: string
  x: number
  bottom: number
  mode: 'emotion' | 'topic'
  incomplete: boolean
  animate: boolean
  rows: { key: string; label: string; value?: number; color: string }[]
}
export type PickData = {
  /** 比較 Beta 各情緒的同列讀值。 */
  comparison?: { title: string; lines: string[] }
  trend?: TrendReading
  id: string
  value: number
  name: string
  rank?: number
  emotion?: 'positive' | 'neutral' | 'negative'
  extraction?: string
  displayValue?: string
  hotwords?: string[]
  range?: [number, number]
  action?: 'toggleGroup' | 'pan' | 'expand' | 'collapse' | 'toggle' | 'start' | 'end'
  topic?: string
  item?: string
  clusterId?: string | number
  date?: string
  percent?: number
  channel?: string
  related?: string
  ratio?: number
  reverseRatio?: number
  series?: string
  index?: number
}
export type Target = { pressed?: boolean; layer?: string; datum: Datum; label: string; payload: PickData }
export interface Shape {
  /** Local art on SVG-only icon layers. */
  image?: string
  x: number
  y: number
  fill: string
  opacity?: number
  stroke?: string
  line?: number
  /** 描邊接點；線條圖示使用 round。預設 miter。 */
  join?: 'round'
  shadow?: boolean | 'tooltip' | 'channel'
  dash?: number[]
  clip?: { x: number; y: number; width: number; height: number }
  slideX?: number
  gradientTop?: number
  key?: string
  target?: Target
  scale?: number
  /** 徑向色標，從內到外。 */
  stops?: readonly number[]
  gradient?: string[]
  gradientHeight?: number
  radius?: number
  width?: number
  height?: number
  corner?: number
  path?: string
  text?: string
  font?: number
  weight?: number
  anchor?: 'start' | 'middle' | 'end'
}
export type Frame = Record<string, Shape[]>
export interface Motion {
  pointer?: { x: number; y: number }
  active: string | undefined
  hover: number
  enter: number
  pulse: number
  reduced: boolean
}
export type Scene = ((motion: Motion) => Frame) & {
  destroy?: () => void
  mouseDown?: (id: string, event: MouseEvent) => void
  immediateLeave?: boolean
  followPointer?: boolean
  deferLeave?: boolean
}
export interface Input<P> extends Size {
  redraw: () => void
  reduced: boolean
  rows: Datum[]
  params: P
  mobile: boolean
  assigned: (d: Datum, fallback: string) => string
  /**
   * graph 模型兩節點間的連線數值，不分方向。A 到 A 的連線為節點自身次數。
   * 沒有連線時為 undefined；series 模型一律為 undefined。
   */
  relation: (a: Datum, b: Datum) => number | undefined
}
/** 由列數值推導的分母。`'auto'` 為各列數值合計。 */
export const resolveTotal = (total: number | 'auto', rows: { value: number }[]) =>
  total === 'auto' ? rows.reduce((n, d) => n + d.value, 0) : total
export const validTotal = (total: unknown) =>
  total === 'auto' || (typeof total === 'number' && Number.isFinite(total) && total >= 0)
export const common: CommonParams = {
  datasetIndex: 0,
  graphicRenderer: 'canvas',
  styles: { transitionDuration: 300, unhighlightedOpacity: 1, highlightTarget: 'none' },
  emptyText: '沒有搜尋結果。'
}

export function target(datum: Datum, label: string, fields: Partial<PickData> = {}): Target {
  return { datum, label, payload: { id: datum.id, name: datum.name, value: datum.value, ...fields } }
}
export const fontFamily = '"Noto Sans","Noto Sans TC","PingFang TC",sans-serif'
export function label(
  x: number,
  y: number,
  text: string,
  font: number,
  fill: string,
  weight = 500,
  anchor: Shape['anchor'] = 'middle'
): Shape {
  return { x, y, text, font, fill, weight, anchor }
}
export function measureText() {
  const ctx = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  return (text: string, size: number) => {
    if (!ctx) return Array.from(text).length * size
    ctx.font = '500 ' + size + 'px ' + fontFamily
    return ctx.measureText(text).width
  }
}
export type Measure = ReturnType<typeof measureText>
export function truncate(text: string, width: number, size: number, measure: Measure) {
  if (measure(text, size) <= width) return text
  let result = ''
  for (const c of text) {
    if (measure(result + c + '…', size) > width) break
    result += c
  }
  return result + '…'
}
export const positive = (v: number) => Number.isFinite(v) && v > 0
export const unit = (v: number) => Number.isFinite(v) && v >= 0 && v <= 1
export const hex = (v: string) => /^#[\da-f]{6}$/i.test(v)
export type TopicEmotionColors = { neutral: string; positive: string; negative: string }
export const validTopicEmotionColors = (colors?: TopicEmotionColors[]) =>
  colors === undefined || (Array.isArray(colors) && colors.every(c =>
    c != null && [c.neutral, c.positive, c.negative].every(v => typeof v === 'string' && hex(v))
  ))
