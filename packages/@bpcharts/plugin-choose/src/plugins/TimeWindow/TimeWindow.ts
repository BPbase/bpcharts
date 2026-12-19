import { choosePalettes as c } from '@bpcharts/theme-choose'
import { control } from '../../shared/control.js'
import { line, curveMonotoneX } from 'd3'
import { text, rect } from '../../shared/transition.js'
import type { Frame } from '../../shared/types.js'
import type { TimeWindowPluginParams as Params, TimeWindowAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'
export function windowBounds(size: number, start: number, end: number) {
  const last = Math.max(0, size - 1)
  const a = Math.min(last, Math.max(0, start))
  return [a, end < 0 ? last : Math.min(last, Math.max(a, end))]
}
export const TimeWindow = control<Params, Layers>(
  'TimeWindow',
  defaults,
  ['Overview', 'Selection', 'Handle'],
  (o) =>
    Number.isInteger(o.start) &&
    o.start >= 0 &&
    Number.isInteger(o.end) &&
    o.end >= -1 &&
    Array.isArray(o.values) &&
    o.values.every((v) => v === '' || (Number.isFinite(v) && v >= 0)) &&
    Array.isArray(o.dates) &&
    o.dates.every((d) => typeof d === 'string') &&
    Number.isFinite(o.bottom) &&
    o.bottom >= 0,
  ({ p, width, height }) => {
    const f: Frame = { Overview: [], Selection: [], Handle: [] }
    const n = p.dates.length
    if (!n) return f
    const [a, b] = windowBounds(n, p.start, p.end)
    const span = Math.max(1, width - 64)
    const x = (i: number) => 32 + span * (n === 1 ? 0.5 : i / (n - 1))
    const y = height - p.bottom - 50
    const peak = Math.max(1, ...p.values.map(Number))
    const path = line<number | ''>()
      .defined((v) => v !== '')
      .x((_, i) => x(i))
      .y((v) => y + 24 - (22.8 * Number(v)) / peak)
      .curve(curveMonotoneX)
    f.Overview.push(rect(32, y, span, 24, c.axis.sliderTrack))
    if (p.values.length === n)
      f.Overview.push({
        x: 0,
        y: 0,
        path: path(p.values) || '',
        stroke: c.axis.slider,
        line: 1,
        opacity: 0.6,
        fill: 'none'
      })
    const stamp = (i: number) => p.dates[i].replace('-Q', ' Q').replace('T', ' ')
    const middle = Math.min(width - 72, Math.max(72, (x(a) + x(b)) / 2))
    const gap = stamp(a).length > 10 ? 43 : 34
    const caption = (i: number, pos: number) => text(pos, y + 33, stamp(i), 10, c.ui.muted, 'middle', 700)
    if (a === b) f.Overview.push(caption(a, x(a)))
    else f.Overview.push(caption(a, Math.min(x(a), middle - gap)), caption(b, Math.max(x(b), middle + gap)))
    function target(action: 'start' | 'end' | 'pan', i: number) {
      const datum = {
        name: p.dates[i],
        value: i,
        id: action,
        category: action,
        categoryIndex: i,
        index: i,
        series: 'range',
        seriesIndex: 0,
        data: {},
        modelType: 'series' as const,
        color: c.axis.slider
      }
      return {
        datum,
        label: action + ' ' + datum.name,
        payload: { id: action, name: datum.name, value: i, action, index: i, range: [a, b] as [number, number] }
      }
    }
    f.Selection.push({ ...rect(x(a), y, x(b) - x(a), 24, c.axis.slider), opacity: 0.3, target: target('pan', a) })
    for (const action of ['start', 'end'] as const) {
      const i = action === 'start' ? a : b
      const handleX = x(i) + (action === 'start' ? -1 : 1) * Math.max(0, (16 - x(b) + x(a)) / 2)
      f.Handle.push(
        {
          ...rect(handleX - 6.5, y + 0.5, 13, 23, c.ui.background, 1),
          stroke: c.ui.border,
          line: 1,
          target: target(action, i)
        },
        rect(handleX - 2.5, y + 7, 1, 11, c.ui.border),
        rect(handleX + 1.5, y + 7, 1, 11, c.ui.border)
      )
    }
    return f
  }
)
