import { amount, feelings } from '../../shared/transition.js'
import { validEmotionNames } from '../../shared/measures.js'
import { choosePalettes as colors } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { label, positive, target, type Input, type Scene } from '../../shared/types.js'
import { defaults } from './defaults.js'
import type { ProgressPlotPluginParams as Params, ProgressPlotAllLayerParams as Layers } from './types.js'

export function percentage(value: number, total: number) {
  return total > 0 ? Math.max(0, Math.min(100, Math.round((value / total) * 100))) : 0
}

type ProgressScene = Scene & { displayedPercent?: number }

export function prepareProgress(input: Input<Params>, previous: ProgressScene): ProgressScene {
  const { params: p, width, height, rows, assigned } = input
  const row = rows[0]
  if (!row) return empty(input, 'Value')
  const usage = p.variant === 'usage'
  const small = !usage && p.emotion === 'neutral'
  // 情緒占比讀 fold 合併的情緒數值，auto 分母為三種情緒合計。
  const d = usage ? row : { ...row, value: amount(row, p.emotion) }
  const total = p.total !== 'auto'
    ? p.total
    : usage
      ? rows.reduce((n, r) => n + r.value, 0)
      : feelings.reduce((n, k) => n + amount(row, k), 0)
  const value = usage ? (total ? Math.min(100, (100 * d.value) / total) : 100) : percentage(d.value, total)
  // Snapshot the last painted fraction, including interrupted transitions. Only the label rounds.
  const from = previous.displayedPercent ?? 0
  const title = usage
    ? d.name
    : p.title === 'auto'
      ? { positive: '正面文章', neutral: '中立文章', negative: '負面文章' }[p.emotion]
      : p.title
  const usageValue = d.value.toLocaleString('zh-TW') + ' / ' + total.toLocaleString('zh-TW')
  const hit = usage
    ? target(d, title + ' ' + usageValue, { displayValue: usageValue })
    : target(d, title + ' ' + value + '%', { emotion: p.emotion, displayValue: value + '%' })
  const fill = assigned(d, usage ? colors.usage.progress : colors.ring[p.emotion])
  const original = usage ? 90 : small ? 140 : 168
  const diameter = Math.min(width, height, p.diameter === 'auto' ? original : p.diameter)
  const k = diameter / original
  const x = width / 2,
    y = height / 2,
    line = Math.min((usage ? 14 : p.strokeWidth) * k, diameter / 2)
  const radius = (diameter - line) / 2
  const draw: ProgressScene = ({ enter }) => {
    const current = enter === 1 ? value : from + (value - from) * (1 - (1 - enter) ** 3)
    draw.displayedPercent = current
    const length = (current / 100) * 480 * (small ? 0.8 : 1) * k
    const angle = Math.min(2 * Math.PI - 1e-5, usage ? (current * Math.PI) / 50 : length / radius)
    const path =
      'M0 ' +
      -radius +
      ' A ' +
      radius +
      ' ' +
      radius +
      ' 0 ' +
      Number(angle > Math.PI) +
      ' 1 ' +
      radius * Math.sin(angle) +
      ' ' +
      -radius * Math.cos(angle)
    if (usage)
      return {
        Track: [{ x, y, radius, stroke: colors.usage.track, line, fill: 'none', target: hit }],
        ProgressArc: current > 0 ? [{ x, y, path, stroke: fill, line, fill: 'none' }] : [],
        CenterLabel: [],
        Value: [label(x, y, usageValue, Math.min(13, 95 / usageValue.length) * k, '#606266', 400)]
      }
    return {
      Track: [{ x, y, radius: diameter / 2, fill: colors.ringSurface.track, target: hit }],
      ProgressArc: current > 0 ? [{ x, y, path, fill: 'none', stroke: fill, line }] : [],
      CenterLabel: [
        {
          x,
          y,
          radius: diameter / 2 - line,
          fill: colors.ringSurface.center,
          shadow: true
        },
        label(x, y - (small ? 20 : 35) * k, title, 12 * k, colors.ui.muted, 600)
      ],
      Value: [
        label(x, y + (small ? 4 : -2) * k, String(Math.round(current)), (small ? 24 : 36) * k, fill, 600),
        label(x + (small ? 34 : 41) * k, y + (small ? 6 : 4) * k, '%', 18 * k, fill)
      ]
    }
  }
  return draw
}
function validate(p: Params) {
  return (
    ['sentiment', 'usage'].includes(p.variant) &&
    validEmotionNames(p.emotionNames) &&
    Object.hasOwn(colors.ring, p.emotion) &&
    positive(p.strokeWidth) &&
    typeof p.title === 'string' &&
    (p.total === 'auto' || (Number.isFinite(p.total) && p.total >= 0)) &&
    (p.diameter === 'auto' || positive(p.diameter))
  )
}
export const usagePreset = { variant: 'usage', diameter: 90, strokeWidth: 14 } as const
export const ProgressPlot = defineChoosePlot<Params, Layers>(
  'ProgressPlot',
  defaults,
  ['Track', 'ProgressArc'],
  ['CenterLabel', 'Value'],
  validate,
  prepareProgress
)
