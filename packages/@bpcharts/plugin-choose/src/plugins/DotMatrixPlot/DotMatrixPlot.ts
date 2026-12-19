import { relationColumns, relationItemRows } from '../../shared/itemLabels.js'
import { bubbleFactor } from '../../shared/bubble.js'
import { choosePalettes as p } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { hex, measureText, type Frame, type Input, type Scene, type Datum } from '../../shared/types.js'
import {
  format,
  guide,
  text,
  dot,
  topicColor,
  transition,
  rect,
  mark,
  groups,
  more,
  short
} from '../../shared/transition.js'
import { bucket, calendar } from '../TrendPlot/calendar.js'
import type { DotMatrixPlotPluginParams as Params, DotMatrixPlotAllLayerParams as Layers } from './types.js'
import { dateRank } from './rank.js'
import { bindViewport } from '../TrendPlot/viewport.js'
import { defaults } from './defaults.js'
export function matrix(rows: Datum[], o: Params) {
  const day = o.unit === 'day',
    time = o.mode === 'calendar'
  const period = o.period || (rows[0]?.category ?? '').slice(0, day ? 7 : 4)
  const length = new Date(Date.UTC(+period.slice(0, 4), Number(period.slice(5)), 0)).getUTCDate()
  const columns = time
    ? calendar(period + '-01', period + '-' + (day ? length : 12), o.unit)
    : Array.from(new Set(rows.map((r) => r.category))).filter((c) => !o.hidden.includes(c))
  const sets = groups(rows).map((list) => {
    const points = new Map<string, Datum>()
    for (const d of list) {
      const key = time ? bucket(d.category, o.unit) : d.category
      if ((time || o.bestScope === 'visible') && !columns.includes(key)) continue
      const old = points.get(key)
      points.set(key, {
        ...d,
        id: JSON.stringify([d.series, key]),
        category: key,
        value: time ? (old?.value ?? 0) + d.value : Math.trunc(Math.min(100, d.value))
      })
    }
    const best = Array.from(points.values())
      .filter((d) => d.value > 0)
      .sort((a, b) => b.value - a.value)[0]
    return { row: list[0], points, best }
  })
  return { columns, sets }
}
const maxRadius = 11
// WASA's 80 × 40 bubble with a 7.2-unit tail, scaled from its 56-unit viewBox.
const callout =
  'M7 0H73A7 7 0 0 1 80 7V33A7 7 0 0 1 73 40H47.2L40.72 47.2L34.24 40H7A7 7 0 0 1 0 33V7A7 7 0 0 1 7 0Z'
export function dotScale(max: number, scale: Params['sizeScaleType'] = 'area') {
  const cuts = [1, 2, 3].map((i) => Math.ceil((max * i) / 4))
  // Each key samples the largest count in its interval on the continuous scale.
  const ranges = [...cuts, max]
    .map((end, i) => {
      const r = maxRadius * bubbleFactor(end, max, scale)
      const first = i ? cuts[i - 1] + 1 : 1
      const label =
        i === 3 ? format(first) : first === cuts[i] ? format(first) : format(first) + '–' + format(cuts[i])
      return { r, label: label + ' 則', first, upper: cuts[i] ?? Infinity }
    })
    .filter((rule) => rule.first <= rule.upper && rule.first <= max)
  return ranges
}
function sizeKey(w: number, pad: number, ranges: ReturnType<typeof dotScale>, mobile: boolean) {
  const measure = measureText()
  const items = ranges.map((rule) => ({ ...rule, width: 2 * rule.r + 8 + measure(rule.label, 12) }))
  const gap = w > 1070 ? 30 : 12
  const lineWidth = (line: typeof items) =>
    line.reduce((v, i) => v + i.width, 0) + gap * (line.length - 1) + 50
  const available = w - pad * 2
  const lines = [items]
  if (mobile && items.length > 1 && lineWidth(items) > available) {
    const cut = lineWidth(items.slice(0, -1)) <= available ? items.length - 1 : Math.ceil(items.length / 2)
    lines.splice(0, 1, items.slice(0, cut), items.slice(cut))
  }
  const width = Math.max(...lines.map(lineWidth))
  const scale = Math.max(0, Math.min(1, available / width))
  const keyWidth = lines.length > 1 ? available : width * scale
  const origin = mobile ? (w - keyWidth) / 2 : pad
  const shapes = [rect(origin, 0, keyWidth, 40 * scale * lines.length, p.ringSurface.track, 20 * scale)]
  lines.forEach((line, index) => {
    let left = 17
    const y = (20 + 40 * index) * scale
    for (const { r, label, width } of line) {
      shapes.push(
        dot(origin + (left + r) * scale, y, r * scale, p.ui.border),
        text(origin + (left + 2 * r + 8) * scale, y, label, 12 * scale, p.ui.label, 'start', 700)
      )
      left += width + gap
    }
    if (line.at(-1)?.upper === Infinity)
      shapes.push({
        x: origin + (lineWidth(line) - 18) * scale,
        y,
        scale,
        path: 'M0 7V-7M-3 -4L0 -7L3 -4',
        fill: 'none',
        stroke: p.ui.label,
        line: 2
      })
  })
  return shapes
}
function bandRadius(value: number) {
  return value > 75 ? 11 : value > 50 ? 9 : value > 25 ? 6 : value > 0 ? 4 : 0
}

/** relation 的 bands 寬版列高。傳入該項目可見主題中的最高百分比，全部隱藏時傳 0。 */
export function relationRowHeight(maxPercent: number) {
  return 44 + 2 * bandRadius(Math.trunc(maxPercent))
}

const bandLegend = [4, 6, 8, 11]
const bestTitle = '與PK項目最相關的主題'
function stackedHeader(f: Frame, w: number, wrap: boolean) {
  const width = Math.min(280, w * 0.875)
  const start = (w - width) / 2
  const split = width < 258
  const scale = Math.min(1, width / 195)
  f.TimeHeader.push(rect(start, 30, width, 76, p.ringSurface.track, 19))
  const centers = split ? [21, 94, 25, 111] : [21, 94, 178, 28]
  bandLegend.forEach((r, i) => {
    const x = start + centers[i] * scale
    const y = i >= (split ? 2 : 3) ? 86 : 48
    const label = (i ? i * 25 + 1 : 0) + '–' + (i + 1) * 25 + '%'
    f.TimeHeader.push(
      dot(x, y, r * scale, p.ui.border),
      text(x + (r + 8) * scale, y + 1, label, 12 * scale, p.ui.label, 'start', 700)
    )
  })
  const lines = wrap ? [bestTitle.slice(0, -1), bestTitle.slice(-1)] : [bestTitle]
  const x = Math.max(0, Math.min(147, w - (wrap ? 132 : 146)))
  lines.forEach((line, i) => f.ColumnHeader.push(text(x, 191 + i * 16, line, 14, p.ui.subtle, 'start', 700)))
}
export function prepareMatrix(input: Input<Params>, prev: Scene) {
  if (input.params.mode === 'rank') return dateRank(input, prev)
  const { width: w, height: h, params: o, rows } = input
  const { columns, sets } = matrix(rows, o)
  const time = o.mode === 'calendar'
  if (!sets.length || (time && !columns.length) || !sets.some((s) => s.points.size))
    return empty(input, 'TimeHeader')
  const list = sets.slice(0, o.expanded ? sets.length : o.limit)
  const max = time ? Math.max(1, ...sets.flatMap((s) => Array.from(s.points.values(), (d) => d.value))) : 100
  const phone = time && o.calendarLayout === 'mobile'
  const pad = time && !phone && w >= 740 ? 68 : Math.min(8, w * 0.05)
  const stacked = o.mode === 'relation' && o.itemLayout === 'stacked'
  const color = (d: Datum) => {
    const custom = o.mode === 'relation' ? o.relationColors?.[d.categoryIndex] : undefined
    return custom ?? topicColor(d.categoryIndex)
  }
  const wrap = stacked && w < 294
  const compact = w < 540
  const compare = !time && o.relationLayout === 'compare'
  const compareRows = compare && !stacked && !compact
  const bands = !time && (o.relationLayout === 'bands' || compare)
  const wideBands = bands && !compare && !stacked && !compact
  const layout = relationColumns(w, stacked, compare)
  const wide = wideBands || layout.wide
  const surface = compareRows ? p.ui.panel : p.ringSurface.track
  const nameWidth = phone ? Math.min(100, w * 0.36) : Math.min(200, w * 0.213)
  const left = time ? pad + nameWidth : layout.left
  const right = time ? pad : layout.right
  const span = (w - left - right) / Math.max(columns.length, 1)
  // 兩排圖例、宿主的日月按鈕和間距。保留原圖中標題、日期與第一列的相對位置。
  const offset = phone ? 98 : 0
  const top = compareRows ? 99 + layout.headerExtra
    : wideBands ? 103 : stacked ? (wrap ? 222 : 206) : time ? 137 + offset : compact ? 100 : 135
  const availableHeight = Math.max(1, h - top - (sets.length > o.limit ? 55 : 15))
  // 舊版的點列在窄卡會換行，圖點因此錯到下一項。保留各列間距，讓文字、圓點和點擊區共用中心。
  let totalHeight = 0
  const bandRows = wideBands ? list.map(({ points }) => {
    const height = relationRowHeight(Math.max(0, ...columns.map((key) => points.get(key)?.value ?? 0)))
    const center = totalHeight + 22
    totalHeight += height
    return { center, height }
  }) : []
  const labels = !time && o.itemLabels === 'wrap'
    ? relationItemRows(w, stacked, list.map(({ row, best }, i) => ({
      item: row.series,
      best: best?.category ?? '無',
      reserve: (bandRows[i]?.height ?? 44) - 44
    })), o.relationLayout)
    : undefined
  const remaining = availableHeight - (labels?.extra ?? 0)
  const step = Math.max(1, Math.min(stacked ? 200 : time ? Infinity : compact ? 84 : 44, remaining / list.length))
  const fit = totalHeight ? Math.max(0, Math.min(1, remaining / totalHeight)) : 1
  const bestX = layout.bestX
  // 直排比較卡的點列可用兩側留白容納十個主題，維持點徑與點擊位置。
  const dotWidth = compare && stacked ? Math.max(w - left - right, w - 20) : w - left - right
  const dotGap = Math.min(wide ? 41 : 22, dotWidth / Math.max(columns.length, 1))
  // 沿用舊版點列的 10px 偏移，主題過多時讓出兩側的空間。
  const spare = dotWidth - dotGap * columns.length
  const indent = stacked || (compareRows && !wide) ? Math.min(10, Math.max(0, spare / 2)) : 0
  const dotCenter = (left + w - right) / 2 + indent
  const radiusLimit = time
    ? maxRadius * Math.min(1, phone ? 1 : span / 20, step / 24)
    : Math.min(dotGap / 2, (wideBands ? 44 * fit : step) * 0.4, maxRadius)
  const ranges = dotScale(max, o.sizeScaleType)
  const keyShapes = time ? sizeKey(w, pad, ranges, phone) : []
  const scene = transition(prev, (t, { active, pointer, hover }) => {
    const f: Frame = {
      Grid: [],
      Dot: [],
      TimeHeader: [],
      ColumnHeader: [],
      BestMatch: [],
      RowLabel: [],
      More: [],
      Callout: []
    }
    if (stacked) stackedHeader(f, w, wrap)
    else if (!time) {
      const scale = Math.min(1, w / 364)
      const start = layout.wide ? w - 407 : wideBands ? Math.min(left + 2, w - 352 * scale - 8) : (w - 352 * scale) / 2
      const legendTop = wideBands || compareRows ? 0 : 15
      f.TimeHeader.push(rect(start, legendTop, 352 * scale, 76 * scale, surface, 19 * scale))
      ranges.forEach((range, i) => {
        const r = bands ? bandLegend[i] : range.r
        const x = start + (wide ? [26, 99, 183, 33] : [21, 94, 176, 28])[i] * scale
        const y = legendTop + (i === 3 ? 56 : compareRows ? 18 : 19) * scale
        f.TimeHeader.push(
          dot(x, y, r * scale, p.ui.border),
          text(
            x + (r + 8) * scale,
            compareRows ? y + 1 : y,
            (i ? i * 25 + 1 : 0) + (bands ? '-' : '–') + (i + 1) * 25 + '%',
            12 * scale,
            p.ui.label,
            'start',
            700
          )
        )
      })
      if (!compact) {
        const titleY = compareRows ? top - 15 : wideBands ? 86 : 117
        f.ColumnHeader.push(text(bestX, titleY, bestTitle, 14, p.ui.subtle, 'start', compareRows ? 500 : 700))
      }
    }
    if (time) {
      const title = o.unit === 'day' ? Number(columns[0].slice(5, 7)) + '月' : columns[0].slice(0, 4) + '年'
      f.TimeHeader.push(
        ...keyShapes,
        text(phone ? w / 2 : (left + w - pad) / 2, 90 + offset, title, 14, p.ui.muted, 'middle', 700)
      )
    }
    columns.forEach((key, j) => {
      if (time) {
        const n = j + 1
        const monthSpacing = phone ? 12 : 24
        const stride =
          o.unit === 'day'
            ? span < (phone ? 4 : 9)
              ? 10
              : 5
            : Math.max(1, Math.ceil(monthSpacing / span))
        const spacing = phone ? (o.unit === 'month' ? monthSpacing : 18) : 25
        if (
          n !== 1 &&
          n !== columns.length &&
          (n % stride || (columns.length - n) * span < spacing || j * span < (phone ? spacing : 24))
        )
          return
        const fontSize = phone && o.unit === 'month' ? Math.min(12, span * stride * 0.84) : 12
        f.ColumnHeader.push(
          text(left + span * (j + 0.5), 128 + offset, String(n), fontSize, p.ui.subtle, 'middle', 700)
        )
      }
    })
    list.forEach(({ row, points, best }, i) => {
      const band = bandRows[i]
      const label = labels?.rows[i]
      const growth = label?.growth ?? 0
      const shift = stacked ? label?.itemExtra ?? 0 : 0
      const center = top + (label?.offset ?? 0) + (band ? band.center * fit : (i + 0.5) * step)
      const y = t('row:' + row.series, center, center)
      const fallback = time ? p.channelTrend[i % 2] : p.ui.label
      const fill = time && o.calendarSeriesColors ? input.assigned(row, fallback) : fallback
      const rowY = stacked ? y - step * 0.21 : compact && !time ? y - 5 : y
      const bestY = stacked ? y + step * 0.09 + shift : rowY
      const pointY = compareRows ? y + 1
        : stacked ? y + step * 0.315 + growth : compact && !time ? y + step * 0.29 + growth : y
      const rowX = time ? pad : layout.x
      const rowWidth = time ? left - pad : stacked && !label ? w - left * 2 : layout.itemWidth
      if (time) f.Grid.push(rect(left, y - 1, w - left - pad, 1, p.ui.divider))
      else {
        const margin = stacked ? 5 : compact ? 4 : compareRows ? 15 : 16
        if (i % 2) {
          const stripe = band ? band.height * fit : step
          f.Grid.push(rect(margin, y - (band ? 22 * fit : step / 2), w - margin * 2, stripe + growth, surface))
        }
        // 1px 虛線置於像素中央，避免跨兩列像素而變淡。
        f.Grid.push(guide(left, pointY + (compareRows ? 0.5 : 1), w - left - right, 0))
        if (stacked)
          f.ColumnHeader.push(
            text(rowX, y - step * 0.36, 'PK項目', 14, p.ui.subtle, 'start', 400),
            text(bestX, y - step * 0.06 + shift, bestTitle, 14, p.ui.subtle, 'start', 400)
          )
        else if (compact)
          f.ColumnHeader.push(
            text(rowX, y - step * 0.34, 'PK項目', 11, p.ui.subtle, 'start'),
            text(bestX, y - step * 0.34, '最相關主題', 11, p.ui.subtle, 'start')
          )
      }
      const hitHalf = compareRows ? Math.min(22, step / 2) : 11
      f.RowLabel.push(
        {
          ...rect(rowX, rowY - hitHalf, compareRows ? bestX - rowX : rowWidth,
            hitHalf * 2 + (label?.itemExtra ?? 0), 'transparent'),
          target: mark(
            { ...row, id: 'row:' + row.series },
            {
              channel: time ? row.series : undefined,
              topic: undefined,
              item: time ? undefined : row.series,
              series: row.series
            },
            row.series
          )
        },
        ...(label?.name ?? [short(row.series, Math.max(2, Math.floor(rowWidth / 14)))]).map((line, j) =>
          text(rowX, rowY + 22 * j, line, 14, fill, 'start', time ? 700 : stacked || compareRows ? 400 : 500)
        )
      )
      if (!time) {
        const available = stacked && !label ? rowWidth : layout.bestWidth
        if (best)
          f.BestMatch.push({
            ...rect(bestX, bestY - hitHalf, available, hitHalf * 2 + (label?.bestExtra ?? 0), 'transparent'),
            target: mark(
              { ...best, id: 'best:' + best.id },
              { item: row.series, topic: best.category, ratio: best.value / 100, percent: best.value },
              row.series + ' ' + best.category
            )
          })
        f.BestMatch.push(
          dot(
            bestX + 7.5,
            bestY,
            7.5,
            best ? color(best) : '#000'
          ),
          ...(label?.topic ?? [best ? short(best.category, Math.floor((available - 27) / 14)) : '無'])
            .map((line, j) => text(bestX + 27, bestY + 22 * j, line, 14, p.ui.label, 'start', stacked || compareRows ? 400 : 500))
        )
      }
      columns.forEach((key, j) => {
        const d = points.get(key)
        if (!d) return
        const dest = time
          ? left + span * (j + 0.5)
          : dotCenter + dotGap * (j + 0.5 - columns.length / 2)
        // 舊版桌機 41px 欄位的圓心靠右半個像素，第二、三級另多 1px。
        const level = bands ? bandRadius(d.value) : 0
        const target = compareRows && dotGap >= 22
          ? dest + (layout.wide ? 0.5 : 0) + (level === 6 || level === 9 ? 1 : 0)
          : dest
        const x = t('x:' + d.id, target, target)
        const size = bands
          ? (radiusLimit / maxRadius) * level
          : radiusLimit * bubbleFactor(d.value, max, o.sizeScaleType)
        const radius = t('r:' + d.id, size)
        if (radius <= 0) return
        const over = active === d.id
        const val = time ? format(d.value) + ' 則' : d.value + '%'
        const hit = mark(
          d,
          time
            ? { channel: row.series, date: key }
            : { item: row.series, topic: key, ratio: d.value / 100, percent: d.value },
          row.series + ' ' + key + ' ' + val
        )
        f.Dot.push({
          ...dot(x, pointY, radius, time ? fill : color(d)),
          opacity: time ? 0.8 + (over ? 0.2 * hover : 0) : 1,
          target: phone ? undefined : hit
        })
        if (phone) {
          // 手機日格可能比泡泡還窄。各日期只在自己的欄寬內接收指標。
          const hitWidth = Math.min(span, 22)
          const hitHeight = Math.min(step, 22)
          f.Dot.push({
            ...rect(x - hitWidth / 2, pointY - hitHeight / 2, hitWidth, hitHeight, 'transparent'),
            target: hit
          })
        }
        if (over && time) {
          const bx = Math.max(60, Math.min(w - 60, (pointer?.x ?? x) - 1))
          const by = Math.max(6, (pointer?.y ?? y) - 82)
          const scale = 75 / 56
          f.Callout.push(
            { x: bx - 40 * scale, y: by, path: callout, scale, opacity: hover, shadow: 'channel', fill },
            { ...text(bx, by + 20, key, 12, p.ui.background, 'middle', 700), opacity: hover },
            { ...text(bx, by + 38, val, 12, p.ui.background, 'middle', 700), opacity: hover }
          )
        } else if (over) {
          const bx = Math.max(68, Math.min(w - 68, pointer?.x ?? x))
          const by = Math.max(2, Math.min(h - 28, (pointer?.y ?? y) - 42))
          f.Callout.push(
            rect(bx - 66, by, 132, 27, p.ui.body, 5),
            text(bx, by + 13, key + '  ' + val, 11, p.ui.background)
          )
        }
      })
    })
    if (sets.length > o.limit) more(f, rows[0], w, h - 23, o.expanded)
    return f
  })
  scene.followPointer = true
  scene.immediateLeave = !time
  return scene
}
export const DotMatrixPlot = defineChoosePlot<Params, Layers>(
  'DotMatrixPlot',
  defaults,
  ['Grid', 'Dot'],
  ['RankAxis', 'TimeHeader', 'ColumnHeader', 'RowLabel', 'BestMatch', 'Callout', 'More'],
  (o) =>
    (o.relationLayout === undefined || o.relationLayout === 'auto' || o.relationLayout === 'bands' || o.relationLayout === 'compare') &&
    (o.relationColors === undefined ||
      (Array.isArray(o.relationColors) && o.relationColors.every((c) => typeof c === 'string' && hex(c)))) &&
    (o.calendarSeriesColors === undefined || typeof o.calendarSeriesColors === 'boolean') &&
    (o.calendarLayout === undefined || o.calendarLayout === 'auto' || o.calendarLayout === 'mobile') &&
    (o.itemLabels === undefined || o.itemLabels === 'auto' || o.itemLabels === 'wrap') &&
    (o.itemLayout === undefined || o.itemLayout === 'auto' || o.itemLayout === 'stacked') &&
    ['area', 'radius'].includes(o.sizeScaleType) &&
    ['all', 'visible'].includes(o.bestScope) &&
    ['calendar', 'relation', 'rank'].includes(o.mode) &&
    Number.isFinite(o.footer) &&
    o.footer >= 0 &&
    [o.start, o.end].every((v) => typeof v === 'string' && (!v || bucket(v, 'day') === v)) &&
    ['day', 'month'].includes(o.unit) &&
    typeof o.period === 'string' &&
    Number.isInteger(o.limit) &&
    o.limit > 0 &&
    typeof o.expanded === 'boolean' &&
    Array.isArray(o.hidden) &&
    o.hidden.every((s) => typeof s === 'string'),
  prepareMatrix,
  bindViewport
)
