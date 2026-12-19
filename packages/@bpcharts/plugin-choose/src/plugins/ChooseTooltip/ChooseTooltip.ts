import { choosePalettes as c } from '@bpcharts/theme-choose'
import { control } from '../../shared/control.js'
import { text, dot, rect, short, names } from '../../shared/transition.js'
import type { PickData, Frame, TrendReading, Shape } from '../../shared/types.js'
import type { ChooseTooltipPluginParams as Params, ChooseTooltipAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'
function trendCard(reading: TrendReading, width: number, mouseY: number) {
  const rows = reading.rows
  const emotion = reading.mode === 'emotion'
  const title = reading.date + (reading.incomplete ? '（未完整資料點）' : '')
  const count = (n?: number) => (n === undefined ? '—' : n + '則')
  const headings = emotion && rows.some((r) => r.key === 'all') && rows.length > 1 ? 2 : 1
  const h = 22 + (rows.length + headings + 1) * 24
  const nameWidth = Math.max(...rows.map((r) => Array.from(r.label).length * 12))
  const valueWidth = Math.max(...rows.map((r) => count(r.value).length * 7 + 5))
  const w = Math.min(
    width - 8,
    Math.max(title.length * 7 + (reading.incomplete ? 40 : 0) + 32, 32 + 19 + nameWidth + 20 + valueWidth)
  )
  const x = Math.max(4, Math.min(width - w - 4, reading.x + w + 20 < width ? reading.x + 20 : reading.x - w - 20))
  const y = Math.max(2, Math.min(mouseY, reading.bottom - h + 5))
  const muted = c.ui.trendText
  const shapes: Shape[] = [
    { ...rect(0, y, w, h, 'rgba(255,255,255,.8)', 5), shadow: 'tooltip', stroke: 'rgba(152,152,152,.5)', line: 1 },
    text(16, y + 22, title, 12, '#000', 'start')
  ]
  let line = y + 46
  function heading(label: string) {
    shapes.push(text(16, line, label, 12, muted, 'start'))
    line += 24
  }
  function entry(row: TrendReading['rows'][number]) {
    shapes.push(
      dot(22, line, 6, row.color),
      text(35, line, short(row.label, Math.floor((w - 71 - valueWidth) / 12)), 12, '#000', 'start'),
      text(w - 16, line, count(row.value), 12, muted, 'end')
    )
    line += 24
  }
  const total = emotion && rows.find((r) => r.key === 'all')
  if (total) {
    heading('總聲量')
    entry(total)
  }
  const rest = rows.filter((row) => row !== total)
  if (rest.length) {
    heading(emotion ? '情緒監測' : '主題名稱')
    rest.forEach(entry)
  }
  return shapes.map((shape) => ({
    ...shape,
    x: shape.x + (reading.animate ? 0 : x),
    slideX: reading.animate ? x : undefined
  }))
}

export const ChooseTooltip = control<Params, Layers>(
  'ChooseTooltip',
  defaults,
  ['Anchor', 'Content'],
  (o) => ['pointer', 'side'].includes(o.placement),
  ({ p, width, height, event, bounds }) => {
    const f: Frame = { Anchor: [], Content: [] }
    if (
      !event?.data ||
      !['mouseover', 'mousemove'].includes(event.eventName) ||
      event.pluginName === 'ChooseLegend' ||
      event.pluginName === 'TimeWindow'
    )
      return f
    const d: PickData = event.data
    const mouse = event.event instanceof MouseEvent ? event.event : undefined
    if (d.trend) {
      f.Content = trendCard(d.trend, width, mouse ? mouse.clientY - bounds.top : 0)
      return f
    }
    if (d.comparison) {
      const { title, lines } = d.comparison
      const w = Math.min(
        width,
        Math.max(
          60,
          ...[title, ...lines].map((s) => Array.from(s).reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 12 : 7), 28))
        )
      )
      const h = 24 + 18 * (1 + lines.length)
      const px = mouse ? mouse.clientX - bounds.left : 0,
        py = mouse ? mouse.clientY - bounds.top : 0
      const x = Math.max(0, Math.min(width - w, px + w + 12 > width ? px - w - 10 : px + 10))
      const y = Math.max(0, Math.min(height - h, py + h + 10 > height ? py - h - 8 : py + 8))
      f.Content.push({
        ...rect(x, y, w, h, 'rgba(255,255,255,.85)', 5),
        stroke: c.ui.border,
        line: 0.75,
        shadow: 'tooltip'
      })
      ;[title, ...lines].forEach((label, i) =>
        f.Content.push(
          text(x + 12, y + 19 + 18 * i, short(label, Math.floor((w - 20) / 8)), 12, '#000', 'start', i ? 500 : 700)
        )
      )
      return f
    }
    const label = Array.from(
      new Set(
        [
          d.topic,
          d.item,
          d.emotion && names[d.emotion],
          d.date,
          d.name,
          d.displayValue ?? (d.percent !== undefined ? Number(d.percent.toFixed(2)) + '%' : d.value + ' 則')
        ].filter(Boolean)
      )
    ).join(' · ')
    const w = Math.min(width, Math.max(100, Array.from(label).length * 13 + 16))
    const px = mouse ? mouse.clientX - bounds.left : 0
    const py = mouse ? mouse.clientY - bounds.top : 42
    const x =
      p.placement === 'side'
        ? width - w
        : Math.min(width - w, Math.max(0, px + w + 12 > width ? px - w - 12 : px + 12))
    const y = Math.min(height - 30, Math.max(0, py + 42 > height ? py - 38 : py + 10))
    f.Anchor.push(dot(x + 9, y + 15, 3, c.keyword.people))
    f.Content.push(
      { ...rect(x, y, w, 30, c.ui.body, 5), opacity: 0.93 },
      text(x + 10, y + 15, short(label, Math.floor((w - 18) / 12)), 12, c.ui.background, 'start')
    )
    return f
  },
  true
)
