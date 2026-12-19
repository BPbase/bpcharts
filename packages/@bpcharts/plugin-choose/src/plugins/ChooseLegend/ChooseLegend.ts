import { choosePalettes as c } from '@bpcharts/theme-choose'
import { control } from '../../shared/control.js'
import { text, rect, dot, short } from '../../shared/transition.js'
import { type Frame, hex } from '../../shared/types.js'
import type { ChooseLegendPluginParams as Params, ChooseLegendAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'
export const ChooseLegend = control<Params, Layers>(
  'ChooseLegend',
  defaults,
  ['Swatch', 'Toggle', 'GroupLabel'],
  (o) =>
    ['trend', 'comparison', 'filter'].includes(o.variant) &&
    typeof o.title === 'string' &&
    typeof o.grouped === 'boolean' &&
    Array.isArray(o.items) &&
    o.items.every(
      (item) => item && typeof item.key === 'string' && typeof item.label === 'string' && hex(item.color)
    ) &&
    Array.isArray(o.hidden) &&
    o.hidden.every((k) => typeof k === 'string'),
  ({ p, width: w, height: h }) => {
    const f: Frame = { Swatch: [], Toggle: [], GroupLabel: [] }
    if (!p.items.length) return f
    const comparison = p.variant === 'comparison'
    const filter = p.variant === 'filter'
    const grouped = p.grouped && p.variant === 'trend'
    const { height, columns, slot } = legendLayout(w, p.items.length, grouped, p.variant)
    const top = Math.max(0, h - height) + (comparison ? 20 : filter ? 15 : 34)
    function button(
      id: string,
      label: string,
      key: string,
      i: number,
      color: string,
      x: number,
      y: number,
      width: number,
      pressed: boolean,
      group = false
    ) {
      const datum = {
        name: label,
        value: i,
        id,
        category: key,
        categoryIndex: i,
        index: i,
        series: key,
        seriesIndex: 0,
        data: {},
        modelType: 'series' as const,
        color
      }
      f.Toggle.push({
        ...rect(x, y - 15, width, 30, 'transparent'),
        target: {
          datum,
          label,
          pressed,
          payload: { id, name: label, value: i, action: group ? 'toggleGroup' : 'toggle', series: key }
        }
      })
    }
    const enabled = p.items.some((item) => !p.hidden.includes(item.key))
    if (p.title) {
      f.GroupLabel.push({
        ...text(0, top, p.title, 14, c.ui.label, 'start', 700),
        opacity: filter && !enabled ? 0.5 : 1
      })
      if (filter) button('legend-group', p.title, '', 0, c.ui.label, 0, top, Math.min(w, 120), enabled, true)
    }
    if (grouped) f.GroupLabel.push(text(0, top + 85, '情緒監測', 14, c.ui.label, 'start', 700))
    p.items.forEach(({ key, label, color }, i) => {
      const second = grouped && i > 0
      const j = second ? i - 1 : i
      const x0 = (j % columns) * slot
      const x = x0 + (comparison ? 7.5 : 10)
      const y = top + (comparison ? 55 : 34) + (second ? 85 : 0) + Math.floor(j / columns) * (comparison ? 45 : 36)
      const off = p.hidden.includes(key)
      if (comparison) {
        f.Swatch.push({ ...dot(x, y, 7.5, color), opacity: off ? 0.5 : 1 })
        if (!off) f.Swatch.push(dot(x, y, 6, c.ui.background), dot(x, y, 4.5, color))
      } else {
        f.Swatch.push({ ...dot(x, y, 9, off ? c.ui.background : color), stroke: color, line: 2 })
      }
      f.Swatch.push(
        text(
          x0 + (comparison ? 23 : 28),
          y,
          short(label, Math.floor((slot - 30) / 14)),
          14,
          off ? c.ui.subtle : c.ui.label,
          'start',
          700
        )
      )
      button('legend:' + key, label, key, i, color, x0, y, Math.max(1, slot - 4), !off)
    })
    return f
  }
)

export function legendLayout(
  width: number,
  count: number,
  grouped: boolean,
  variant: Params['variant'] = 'trend'
) {
  const comparison = variant === 'comparison'
  const separate = grouped && variant === 'trend'
  const n = Math.max(1, count - (separate ? 1 : 0))
  const columns = comparison
    ? width >= 720
      ? 3
      : width >= 250
        ? 2
        : 1
    : Math.max(1, Math.min(n, Math.floor(width / 102)))
  const base = comparison ? 100 : variant === 'filter' ? 85 : 80
  return {
    columns,
    slot: Math.min(comparison ? 320 : 180, width / columns),
    height: base + (separate ? 85 : 0) + (comparison ? 45 : 36) * (Math.ceil(n / columns) - 1)
  }
}
