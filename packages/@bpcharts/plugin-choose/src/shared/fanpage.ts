import { choosePalettes as p } from '@bpcharts/theme-choose'
import { type Input, type Scene, type Frame, type Datum } from './types.js'
import { amount, mark, names, short, text, format, transition, rect, guide, type Tween } from './transition.js'
import { icon, reaction, shareHit } from './social.js'
import { empty } from './contextObservables.js'
import type { ComparisonPlotPluginParams as Compare } from '../plugins/ComparisonPlot/types.js'
import type { RankPanelPlotPluginParams as Rank } from '../plugins/RankPanelPlot/types.js'

const order = ['negative', 'neutral', 'positive'] as const
function percentBar(
  d: Datum,
  t: Tween,
  width: number,
  y: number,
  height: number,
  active: string | undefined,
  showPercent: boolean
) {
  const counts = order.map((k) => amount(d, k))
  const total = counts.reduce((a, b) => a + b, 0)
  const bars = [],
    labels = []
  let x = 0
  if (!total) bars.push(rect(0, y, width, height, p.ringSurface.track, height / 2))
  for (const [i, key] of order.entries()) {
    const id = d.id + '-' + key
    const percent = total ? (counts[i] * 100) / total : 0
    const fraction = t('fraction:' + id, percent / 100)
    const length = width * fraction
    const r = Math.min(length / 2, height / 2, 5)
    const left = x === 0 ? r : 0,
      right = x + length >= width - 0.01 ? r : 0
    const path =
      'M' +
      left +
      ' 0H' +
      (length - right) +
      'Q' +
      length +
      ' 0 ' +
      length +
      ' ' +
      right +
      'V' +
      (height - right) +
      'Q' +
      length +
      ' ' +
      height +
      ' ' +
      (length - right) +
      ' ' +
      height +
      'H' +
      left +
      'Q0 ' +
      height +
      ' 0 ' +
      (height - left) +
      'V' +
      left +
      'Q0 0 ' +
      left +
      ' 0Z'
    if (length > 0)
      bars.push({
        x,
        y,
        path,
        fill: p.fanpage[key],
        opacity: active && active !== id ? 0.65 : 1,
        target: mark(
          { ...d, id },
          {
            value: counts[i],
            emotion: key,
            percent,
            displayValue: format(counts[i]) + ' 則 · ' + Number(percent.toFixed(1)) + '%'
          },
          d.name + ' ' + names[key] + ' ' + format(counts[i]) + ' 則'
        )
      })
    if (showPercent && length > 36)
      labels.push(text(x + 10, y + height / 2, format(fraction * 100) + '%', 13, '#FFFFFF', 'start'))
    x += length
  }
  return { bars, labels }
}
export function socialBars(input: Input<Compare>, previous: Scene): Scene {
  const { width: w, height: h, rows, params: o } = input
  if (!rows.length) return empty(input, 'Value')
  const total = rows.reduce((n, d) => n + d.value, 0)
  const max = Math.max(1, ...rows.map((d) => d.value))
  return transition(previous, (t, { active }) => {
    const f: Frame = { ReactionBar: [], PercentBar: [], ReactionIcon: [], Reference: [], ValueAxis: [], Value: [] }
    if (o.mode === 'percent') {
      const height = Math.min(h, 30)
      const parts = percentBar(rows[0], t, w, (h - height) / 2, height, active, true)
      f.PercentBar = parts.bars
      f.Value = parts.labels
      return f
    }
    const plot = Math.max(1, h - 35),
      left = Math.min(31, w * 0.2),
      slot = (w - left) / rows.length
    for (const step of [0.5, 1]) {
      const y = 8 + plot * (1 - step)
      f.ValueAxis.push(
        text(left - 4, y, format(total ? (100 * max * step) / total : 0) + '%', 11, p.ui.muted, 'end')
      )
      f.Reference.push(guide(left, y, 4, 0, p.ui.subtle, false))
    }
    f.Reference.push(
      guide(left, 8, 0, plot, p.ui.subtle, false),
      guide(left, 8 + plot, w - left, 0, p.ui.subtle, false)
    )
    rows.forEach((d, i) => {
      const x = t('x:' + d.id, left + slot * (i + 0.5), left + slot * (i + 0.5))
      const height = t('h:' + d.id, (plot * d.value) / max)
      const width = Math.min(8, slot * 0.4) * (active === d.id ? o.barHoverScale : 1)
      const { key } = reaction(d)
      if (key) f.ReactionIcon.push(icon(key, x, plot + 22, Math.min(18, slot * 0.9)))
      f.ReactionBar.push({
        ...rect(x - width / 2, plot + 8 - height, width, height, '#489AC0', width / 2),
        target: shareHit(d, total),
        opacity: active && active !== d.id ? 0.6 : 1
      })
    })
    return f
  })
}
export function socialRank(input: Input<Rank>, previous: Scene): Scene {
  const { width: w, height: h, rows, params: o } = input
  if (!rows.length) return empty(input, 'Value')
  const list = rows.slice(0, o.limit)
  const max = Math.max(1, ...list.map((d) => d.value))
  return transition(previous, (t, { active }) => {
    const f: Frame = { RowLabel: [], Value: [], PercentBar: [], ScoreStars: [] }
    if (o.variant === 'score') {
      const d = list[0]
      const score = Math.round(Math.min(5, t('score:' + d.id, d.value)) * 2) / 2
      const size = Math.min(w / 5, h, 17)
      for (let i = 0; i < 5; i++)
        f.ScoreStars.push(
          icon(score >= i + 1 ? 'star' : score > i ? 'star-half' : 'star-empty', (i + 0.5) * size, h / 2, size)
        )
      return f
    }
    const step = h / list.length
    list.forEach((d, i) => {
      const y = t('row:' + d.id, step * i, step * i)
      const width = Math.max(0, w - 36) * t('w:' + d.id, d.value / max)
      f.RowLabel.push({
        ...text(0, y + step * 0.24, short(d.name, Math.floor(w / 13)), 12, p.widget.text, 'start'),
        target: mark(d, { rank: i + 1 })
      })
      f.PercentBar.push(...percentBar(d, t, width, y + step * 0.54, Math.min(10, step * 0.36), active, false).bars)
      f.Value.push(text(width + 6, y + step * 0.67, format(t('v:' + d.id, d.value)), 11, p.widget.text, 'start'))
    })
    return f
  })
}
