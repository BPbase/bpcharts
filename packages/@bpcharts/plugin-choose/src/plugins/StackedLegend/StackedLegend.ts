import { control } from '../../shared/control.js'
import { text, verticalSegment } from '../../shared/transition.js'
import { hex, measureText, type Frame } from '../../shared/types.js'
import type { StackedLegendPluginParams as Params, StackedLegendAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'

export const StackedLegend = control<Params, Layers>(
  'StackedLegend',
  defaults,
  ['Swatch', 'Label'],
  (p) =>
    [p.top, p.right].every((v) => Number.isFinite(v) && v >= 0) &&
    Array.isArray(p.items) &&
    p.items.every((item) => item && typeof item.label === 'string' && hex(item.color)),
  ({ p, width }) => {
    const frame: Frame = { Swatch: [], Label: [] }
    const measure = measureText()
    const x = Math.max(0, width - p.right - 18 - Math.max(0, ...p.items.map((item) => measure(item.label, 12))))
    p.items.forEach(({ label, color }, i) => {
      const y = p.top + 22 * i
      frame.Swatch.push(verticalSegment(x + 5, y, 10, 22, color, i === 0, i === p.items.length - 1))
      frame.Label.push(text(x + 18, y + 11, label, 12, color, 'start', 700))
    })
    return frame
  }
)
