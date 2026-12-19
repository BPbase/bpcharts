import { area, line, curveMonotoneX, scaleLinear, utcTicks, rgb } from 'd3'
import { choosePalettes as p } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { measureText, type Target, type Shape, type Frame, type Input, type Scene, type Datum } from '../../shared/types.js'
import { format, text, dot, topicColor, transition, rect, mark, groups } from '../../shared/transition.js'
import type { TrendPlotPluginParams as Params, TrendPlotAllLayerParams as Layers } from './types.js'
import { bindViewport, type TrendViewport } from './viewport.js'
import { defaults } from './defaults.js'
import { bucket, calendar } from './calendar.js'
export function timeSeries(rows: Datum[], o: Params) {
  const grouped = groups(rows).filter((list) => !o.hidden.includes(list[0].series))
  const series = grouped.map((list) => {
    const map = new Map<string, Datum>()
    for (const d of list) {
      const stamp = String(d.category)
      const date = bucket(stamp, o.unit)
      if (!date || (o.start && date < o.start) || (o.end && date > o.end)) continue
      const previous = map.get(date)
      map.set(date, {
        ...d,
        id: JSON.stringify([d.series, date]),
        category: date,
        value: d.value + (previous?.value ?? 0)
      })
    }
    return map
  })
  const dates = Array.from(new Set(series.flatMap((map) => Array.from(map.keys())))).sort()
  return {
    series: series.filter((map) => map.size),
    dates: dates.length ? calendar(dates[0], dates[dates.length - 1], o.unit) : []
  }
}

const sentimentLabels: Record<string, string> = {
  all: '文章總量',
  positive: '正面',
  neutral: '中立',
  negative: '負面'
}
function axisDate(date: string, unit: Params['unit']) {
  if (unit === 'hour') return date.slice(11)
  if (unit === 'day') return date.slice(5)
  return date.replace('-Q', ' Q')
}
// 只選取已有的日曆格。統一用 UTC 計算間隔，避免夏令時間改變日數或時數。
function calendarTicks(dates: string[], unit: Params['unit'], span: number) {
  const asDate = (day: string) => new Date(bucket(day, 'hour') + ':00:00Z')
  const count = Math.max(1, Math.min(dates.length - 1, Math.floor(span / 80)))
  const ticks = utcTicks(asDate(dates[0]), asDate(dates[dates.length - 1]), count)
  const labels = new Set(ticks.map((d) => bucket(d.toISOString(), unit)))
  if (!labels.size) labels.add(dates[0])
  return labels
}
type Peak = { x: number; y: number; color: string; hit: Target; half: number }
function peakLabels(peaks: Peak[], width: number, bottom: number) {
  const labels: Shape[] = []
  const placed: { x: number; y: number; half: number }[] = []
  for (const { x, y, color, hit, half } of peaks) {
    const cx = Math.max(half, Math.min(width - half, x))
    // 優先排在圓點上方。多條線同日達到最高值時往空白處移動。
    for (let step = 0; ; step++) {
      // 每個距離先試上方再試下方，兩側都越界才停止。
      const offset = 15 + 18 * Math.floor(step / 2)
      if (y - offset < 10 && y + offset > bottom - 10) break
      const cy = y + (step % 2 ? offset : -offset)
      if (cy < 10 || cy > bottom - 10) continue
      if (peaks.some((p) => Math.abs(p.x - cx) < half + 5 && Math.abs(p.y - cy) < 13)) continue
      if (placed.some((p) => Math.abs(p.x - cx) < half + p.half && Math.abs(p.y - cy) < 17)) continue
      placed.push({ x: cx, y: cy, half })
      // 移到線條或填色上方的數字需要襯底。
      if (cy > y) labels.push({ ...rect(cx - half, cy - 8, half * 2, 16, '#fff', 3), opacity: 0.94 })
      labels.push({
        ...text(cx, cy, String(hit.datum.value), 14, color, 'middle', 700),
        target: { ...hit, datum: { ...hit.datum, id: 'peak:' + hit.datum.id }, label: '峰值 ' + hit.label }
      })
      break
    }
  }
  return labels
}
export function prepareTrend(input: Input<Params>, prev: Scene) {
  const { width: w, height: h, params: o } = input
  const incompleteDates = new Set(o.incompleteCategories.map((c) => bucket(c, o.unit)).filter(Boolean))
  // Preserve the entire time domain. Moving the window changes the projection, never the path's input.
  const { series, dates: domain } = timeSeries(input.rows, { ...o, start: '', end: '', hidden: [] })
  const dates = o.extendDomain && domain.length
    ? calendar(o.start || domain[0], o.end || domain[domain.length - 1], o.unit)
    : domain
  const start = o.start ? dates.findIndex((d) => d >= o.start) : 0
  const end = o.end ? dates.findLastIndex((d) => d <= o.end) : dates.length - 1
  if (start < 0 || end < start) return empty(input, 'TimeAxis')
  const sets = series.map((map, i) => {
    const d = map.values().next().value!
    const key = d.series,
      emotion = o.mode === 'emotion' && Object.hasOwn(p.trend, key)
    return {
      map,
      key,
      hidden: o.hidden.includes(key),
      label: emotion ? sentimentLabels[key] : key,
      color: input.assigned(d, emotion ? p.trend[key as keyof typeof p.trend] : topicColor(d.seriesIndex))
    }
  })
  const visible = sets.filter((s) => !s.hidden)
  if (!visible.length) return empty(input, 'TimeAxis')
  const windowDates = dates.slice(start, end + 1)
  const max = Math.max(1, ...visible.map((s) => Math.max(...windowDates.map((day) => s.map.get(day)?.value ?? 0))))
  const peakWidths = new Map<string, number>()
  if (o.showPeaks) {
    const measure = measureText()
    for (const { map } of visible) {
      let peak: Datum | undefined
      for (const day of windowDates) {
        const d = map.get(day)
        if (d && (!peak || d.value > peak.value)) peak = d
      }
      if (peak) peakWidths.set(peak.id, Math.ceil(measure(String(peak.value), 14) * 0.55) + 2)
    }
  }
  const limit = max / 0.95
  const top = 40,
    bottom = Math.max(top + 1, h - o.footer - 50),
    height = bottom - top
  const scale = scaleLinear().domain([0, limit])
  const ticks = scale.ticks(Math.max(1, Math.min(max - 1, Math.floor(height / 80)))).filter(Number.isInteger)
  const left = o.calendarAxis
    ? Math.max(50, 22 + Math.ceil(measureText()(String(ticks.at(-1) ?? 0), 12) * 1.08))
    : Math.min(w * 0.26, Math.max(50, 22 + format(max).length * 7))
  const right = o.calendarAxis
    ? Math.max(left + 1, w - Math.min(40, Math.max(30, w * 0.16)))
    : w - Math.min(40, w * 0.14)
  const span = Math.max(1, right - left)
  const clip = { x: left, y: top, width: span, height }
  const labels = o.calendarAxis ? calendarTicks(windowDates, o.unit, span) : undefined
  const stride = Math.max(1, Math.ceil((end - start) / Math.max(1, Math.floor(span / 80))))
  const index = new Map(dates.map((date, i) => [date, i]))
  const step = span / Math.max(1, end - start)
  const position = (i: number) => left + (start === end ? span / 2 : 0) + (i - start) * step
  type Point = { x: number; y: number }
  const defined = (d: Point | undefined): d is Point => !!d
  const stroke = line<Point | undefined>()
    .defined(defined)
    .x((d) => d!.x)
    .y((d) => d!.y)
    .curve(curveMonotoneX)
  const fill = area<Point | undefined>()
    .defined(defined)
    .x((d) => d!.x)
    .y1((d) => d!.y)
    .y0(bottom)
    .curve(curveMonotoneX)
  const scene = transition(prev, (t, { active, reduced }) => {
    const f: Frame = {
      Grid: [rect(left, top, span, height, p.axis.background)],
      Area: [],
      Line: [],
      Point: [],
      Guide: [],
      TimeAxis: [],
      ValueAxis: [text(left - 20, 15, '則', 14, '#000', 'end')]
    }
    const xs = dates.map((day, i) => t('date:' + day, position(i), position(i)))
    const unitHeight = t('scale', height / limit, height / limit)
    for (const value of ticks) {
      const y = bottom - value * unitHeight
      if (y < top) continue
      f.Grid.push({
        x: 0,
        y: 0,
        path: 'M' + left + ' ' + (Math.round(y) + 0.5) + 'h' + span,
        fill: 'none',
        stroke: p.axis.text,
        line: 1,
        dash: value ? [5, 5] : undefined
      })
      f.ValueAxis.push(text(left - 20, y, o.calendarAxis ? String(value) : format(value), 12, p.axis.text, 'end'))
    }
    const positions = new Map<string, number>()
    for (const { map, key, color, hidden } of sets) {
      const opacity = t('show:' + key, hidden || start === end ? 0 : 1, hidden || start === end ? 0 : 1)
      const points = dates.map((day, i) => {
        const d = map.get(day)
        if (!d) return undefined
        const y = t('y:' + d.id, bottom - (d.value / limit) * height, bottom)
        positions.set(d.id, y)
        return { x: xs[i], y }
      })
      const gradientTop = Math.min(bottom, ...points.map((point) => point?.y ?? bottom))
      f.Area.push({
        key,
        x: 0,
        y: 0,
        path: fill(points) ?? '',
        clip,
        fill: color,
        gradient: [color, rgb(color).copy({ opacity: 0 }).formatHex8()],
        gradientTop,
        gradientHeight: bottom,
        opacity: p.area.opacity * opacity
      })
      f.Line.push({
        key,
        x: 0,
        y: 0,
        path: stroke(points) ?? '',
        clip,
        fill: 'none',
        stroke: color,
        line: 2,
        opacity
      })
    }
    const peaks: Peak[] = []
    const selectedId = o.showPeaks && active?.startsWith('peak:') ? active.slice(5) : active
    const selectedIndex = active
      ? dates.findIndex(
          (day) =>
            active === 'gap:' + day ||
            (o.timeAxisHit && active === 'time-axis:' + day) ||
            visible.some((s) => s.map.get(day)?.id === selectedId)
        )
      : -1
    // Partition each date column by the closest visible series. A hover anywhere in
    // the column reports every series, while a click still identifies a single datum.
    const animated = !reduced && o.styles.transitionDuration > 0
    for (const day of windowDates) {
      const i = index.get(day)!,
        x = xs[i]
      if (x < left - 0.01 || x > right + 0.01) continue
      const entries = visible
        .flatMap((set) => {
          const d = set.map.get(day)
          return d ? [{ d, map: set.map, color: set.color, y: positions.get(d.id)! }] : []
        })
        .sort((a, b) => a.y - b.y)
      const selected = selectedIndex === i
      const x0 = i === start ? left : (xs[i - 1] + x) / 2,
        x1 = i === end ? right : (xs[i + 1] + x) / 2
      const reading = {
        date: o.unit === 'hour' ? day.replace('T', ' ') + ':00' : day.replace('-Q', ' Q'),
        x,
        bottom: bottom + 50,
        mode: o.mode,
        animate: animated,
        incomplete: entries.some((e) => incompleteDates.has(e.d.category)),
        rows: visible.map(({ map, key, label, color }) => ({ key, label, color, value: map.get(day)?.value }))
      }
      if (!entries.length && !o.extendDomain) {
        const sample = visible[0].map.values().next().value!
        const gap = { ...sample, id: 'gap:' + day, name: day, category: day, data: {}, value: 0 }
        f.Point.push({
          ...rect(x0, top, x1 - x0, height, 'transparent'),
          target: mark(gap, { date: day, displayValue: '—', trend: reading }, day + ' —')
        })
      }
      if (selected) {
        f.Guide.push({
          ...rect(0, top, 1, height, p.axis.text),
          slideX: animated ? x : undefined,
          x: animated ? 0 : x
        })
      }
      const tickVisible = labels ? labels.has(day) : (i - start) % stride === 0
      if (selected || (tickVisible && (selectedIndex === -1 || Math.abs(xs[selectedIndex] - x) >= 50))) {
        f.TimeAxis.push(
          rect(x, bottom, 1, 6, p.axis.grid),
          text(x, bottom + 31, axisDate(day, o.unit), 12, selected ? '#ff0000' : p.axis.text)
        )
        if (o.timeAxisHit) {
          // 只替畫出的刻度加上操作區，避免覆蓋資料點或相鄰的動態刻度。
          const sample = visible[0].map.values().next().value!
          const tick = { ...sample, id: 'time-axis:' + day, series: '', name: day, category: day, data: {}, value: 0 }
          f.TimeAxis.push({
            ...rect(x - 25, bottom + 12, 50, 36, 'transparent'),
            target: mark(tick, { date: day, trend: reading, displayValue: day }, '時間刻度 ' + day)
          })
        }
      }
      entries.forEach(({ d, map, color, y }, j) => {
        const from = j ? Math.max(top, (entries[j - 1].y + y) / 2) : top
        const to = j < entries.length - 1 ? Math.min(bottom, (entries[j + 1].y + y) / 2) : bottom
        const hit = mark(
          d,
          {
            date: day,
            series: d.series,
            topic: o.mode === 'topic' ? d.series : undefined,
            emotion: ['positive', 'negative', 'neutral'].includes(d.series)
              ? (d.series as 'positive' | 'negative' | 'neutral')
              : undefined,
            trend: reading
          },
          day + ' ' + d.series + ' ' + format(d.value)
        )
        f.Point.push({ ...rect(x0, from, x1 - x0, to - from, 'transparent'), target: hit })
        const isolated = !map.has(dates[i - 1]) && !map.has(dates[i + 1])
        const half = peakWidths.get(d.id)
        if ((half || selected || isolated || start === end) && y >= top && y <= bottom) {
          if (half) peaks.push({ x, y, color, hit, half })
          const incomplete = incompleteDates.has(d.category)
          f.Guide.push({
            ...dot(animated && selected ? 0 : x, y, 4, incomplete ? '#fff' : color),
            key: d.series,
            slideX: animated && selected ? x : undefined,
            stroke: incomplete ? color : '#fff',
            line: incomplete ? 2 : 1
          })
        }
      })
    }
    if (peaks.length) f.Guide.push(...peakLabels(peaks, w, bottom))
    return f
  })
  const viewport: TrendViewport = { start, end, count: dates.length, top, bottom, left, right }
  return Object.assign(scene, { deferLeave: true, ...(o.footer > 0 ? { viewport } : {}) })
}
export const TrendPlot = defineChoosePlot<Params, Layers>(
  'TrendPlot',
  defaults,
  ['Grid', 'Area', 'Line', 'Point'],
  ['TimeAxis', 'ValueAxis', 'Guide'],
  (o) =>
    ['emotion', 'topic'].includes(o.mode) &&
    ['hour', 'day', 'month', 'quarter', 'year'].includes(o.unit) &&
    Array.isArray(o.hidden) &&
    o.hidden.every((s) => typeof s === 'string') &&
    Array.isArray(o.incompleteCategories) &&
    o.incompleteCategories.every((s) => typeof s === 'string') &&
    typeof o.start === 'string' &&
    typeof o.end === 'string' &&
    (o.timeAxisHit === undefined || typeof o.timeAxisHit === 'boolean') &&
    (o.calendarAxis === undefined || typeof o.calendarAxis === 'boolean') &&
    (o.extendDomain === undefined || typeof o.extendDomain === 'boolean') &&
    (o.showPeaks === undefined || typeof o.showPeaks === 'boolean') &&
    Number.isFinite(o.footer) &&
    o.footer >= 0,
  prepareTrend,
  bindViewport
)
