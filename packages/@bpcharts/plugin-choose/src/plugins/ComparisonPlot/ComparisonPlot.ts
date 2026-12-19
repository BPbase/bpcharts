import { validEmotionNames } from '../../shared/measures.js'
import { betaBarRows, betaAxis } from './betaBarRows.js'
import { topicBarRows } from './topicBarRows.js'
import { groupedItemRows } from '../../shared/itemLabels.js'
import { socialBars } from '../../shared/fanpage.js'
import { choosePalettes as p, keywordRole, type Emotion } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { measureText, positive, validTopicEmotionColors, type Datum, type Input, type Scene, type Frame } from '../../shared/types.js'
import {
  amount,
  guide,
  valueBar,
  feelings,
  mark,
  rect,
  dot,
  short,
  text,
  topicColor,
  transition,
  format,
  names
} from '../../shared/transition.js'
import type { ComparisonPlotPluginParams as Params, ComparisonPlotAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'

// 數值保留在長條外。使用同一個最大值試排刻度與數字，避免進場動畫改變比例尺。
function groupedNumbers(width: number, left: number, right: number, max: number, rate: boolean) {
  const measure = measureText()
  const longest = rate ? '99.99%' : format(max) + '則'
  const size = width < 480 && measure(longest, 14) + 14 > Math.max(54, right) ? 10 : 14
  const margin = Math.max(right, Math.ceil(measure(longest, size) * 1.08) + 14)
  const span = width - left - margin
  const half = format(max / 2) + (rate ? '%' : '')
  const last = format(max) + (rate ? '%' : '則')
  // 兩刻度的中心間距是繪圖區的一半，兩側各保留半個字串及留白。
  const needed = (measure(half, 14) + measure(last, 14)) * 1.08
  const font = Math.min(14, Math.floor(14 * (span - 10) / Math.max(1, needed)))
  return { right: margin, size, font: Math.max(10, font), middle: font >= 10 }
}

function topAligned(o: Params) {
  return o.palette === 'topic' && (o.mode === 'grouped' || o.mode === 'rate') && o.groupedLayout === 'top'
}

export function comparisonRows(rows: Datum[], o: Params) {
  const beta = o.palette === 'beta'
  const grouped = o.mode === 'grouped' || o.mode === 'rate'
  const pk = grouped && !beta
  const keepRows = topAligned(o)
  const byName = new Map<string, Datum[]>()
  for (const row of rows) {
    const name = pk ? row.category : row.id
    if ((pk && !keepRows && o.hidden.includes(row.series)) || (beta && o.hidden.includes(row.name))) continue
    if (!byName.has(name)) byName.set(name, [])
    byName.get(name)!.push(row)
  }
  const result = Array.from(byName.values(), (all, index) => {
    const group = keepRows ? all.filter((d) => !o.hidden.includes(d.series)) : all
    const row = group[0] ?? all[0]
    const title = pk ? row.category : row.name || row.category
    const topic = row.categoryIndex
    const custom = o.mode === 'stacked' && o.palette === 'topic' ? o.topicEmotionColors?.[topic] : undefined
    const color = o.palette === 'keyword' ? p.keyword[keywordRole(row.category)] : custom?.positive ?? topicColor(topic)
    const tones = o.palette === 'keyword'
      ? p.keywordEmotion[keywordRole(row.category)]
      : custom ?? p.topicEmotion[topic % 10] ?? p.topicEmotion[0]
    const segments: { d: Datum; key: string; value: number; color: string; emotion?: Emotion }[] = []
    if (pk)
      group.forEach((d, i) => segments.push({ d, key: d.id, value: amount(d, o.metric), color: topicColor(d.seriesIndex) }))
    else if (o.mode === 'bar')
      segments.push({ d: row, key: row.id, value: amount(row, o.metric), color: beta ? p.beta.all : color })
    else
      for (const emotion of beta
        ? o.mode === 'stacked'
          ? (['negative', 'neutral', 'positive'] as const)
          : (['positive', 'neutral', 'negative'] as const)
        : feelings) {
        if ((o.metric !== 'all' && emotion !== o.metric) || o.hidden.includes(emotion)) continue
        segments.push({
          d: row,
          key: row.id + '-' + emotion,
          value: amount(row, emotion),
          color: beta ? p.beta[emotion] : tones[emotion],
          emotion
        })
      }
    const sum = segments.reduce((n, d) => n + d.value, 0)
    const score = (pk && o.sortBy ? segments.find((s) => s.d.series === o.sortBy)?.value : undefined) ?? sum
    return { row, title, color, segments, sum, score, key: pk ? row.category : row.id }
  }).filter((r) => keepRows || r.segments.length)
  if (o.order !== 'input') result.sort((a, b) => (a.score - b.score) * (o.order === 'asc' ? 1 : -1))
  return result
}

export function prepareComparison(input: Input<Params>, previous: Scene) {
  const { width: w, height: h, params: o, assigned } = input
  if (o.mode === 'percent' || o.mode === 'reaction') return socialBars(input, previous)
  const compare = o.betaLayout === 'compare' && o.palette === 'beta' &&
    (o.mode === 'bar' || o.mode === 'stacked' || o.mode === 'grouped')
  const visible = comparisonRows(input.rows, o)
  // 圖例全部關閉時保留主題名稱，不能讓隱藏的長條參與點擊。
  const blank = compare && !visible.length && input.rows.length > 0
  const selected = blank ? input.rows.filter(row => !o.hidden.includes(row.name)) : []
  const rows = blank ? comparisonRows(selected.length ? selected : input.rows, { ...o, hidden: [] }) : visible
  if (!rows.length) return empty(input, 'RowLabel')
  const beta = o.palette === 'beta',
    grouped = o.mode === 'grouped' || o.mode === 'rate',
    rate = o.mode === 'rate',
    stack = o.mode === 'stacked'
  const fixed = o.mode === 'grouped' && o.palette === 'topic' && o.groupedScale === 'all'
  const previousMax = (previous as Scene & { betaMax?: number }).betaMax
  const max = blank && previousMax !== undefined ? previousMax : rate
    ? 100
    : fixed
      ? input.rows.reduce((n, d) => Math.max(n, amount(d, o.metric)), 0)
      : Math.max(0, ...rows.map((r) => (grouped ? Math.max(...r.segments.map((s) => s.value)) : r.sum)))
  const keyword = o.palette === 'keyword'
  const pk = grouped && !beta
  const topic = o.palette === 'topic' && (o.mode === 'bar' || stack) &&
    (o.topicLayout === 'desktop' || o.topicLayout === 'mobile')
    ? topicBarRows(w, o.topicLayout, stack, rows.map(r => ({
        title: r.title,
        values: r.segments.map(s => s.value)
      })))
    : undefined
  const inset = keyword ? Math.min(34, w * 0.06) : stack && !beta ? Math.min(51, w * 0.07) : 0
  const wrap = grouped && o.palette === 'topic' && o.itemLabels === 'wrap'
  const aligned = topAligned(o)
  const rowHeight = aligned
    ? Math.max(60, ...rows.map((r) => 18 * (1 + r.segments.length)))
    : beta ? 75 : pk ? Math.max(60, rows[0].segments.length * 18 + 20) : 36
  const bars = compare ? betaBarRows(w, rows.map(r => r.title), grouped) : undefined
  const axis = bars && betaAxis(w, bars.left, bars.right, max)
  const layout = bars ? { ...bars, height: bars.axisHeight }
    : wrap ? groupedItemRows(w, rows.map((r) => r.title), rowHeight) : undefined
  const left = topic?.left ?? layout?.left ?? Math.min(w * (keyword ? 0.3 : 0.32), beta ? 171 : pk ? 163 : keyword ? 128 : stack ? 283 : 253)
  const margin = Math.min(w * 0.18, beta ? 146 : pk ? 67 : keyword ? 32 : stack ? 51 : 90)
  const numbers = wrap ? groupedNumbers(w, left, margin, max, rate) : undefined
  const right = topic?.right ?? numbers?.right ?? margin
  const span = axis?.span ?? Math.max(1, w - left - right)
  const top = topic?.top ?? (bars ? Math.min(100, h * 0.2) : beta ? 35 : pk ? 45 : stack ? 35 : 0)
  const available = Math.max(1, h - top - (bars ? top : stack && !beta ? 48 : 36))
  const fit = layout ? Math.min(1, available / layout.height) : 1
  const uniform = Math.min(rowHeight, available / rows.length)
  const bottom = topic?.bottom ?? (top + (layout ? layout.height * fit : uniform * rows.length))
  const scene = transition(previous, (t, { active }) => {
    const f: Frame = {
      Reference: [],
      Track: [],
      Bar: [],
      StackedBar: [],
      GroupedBar: [],
      RowLabel: [],
      Value: [],
      SegmentLabel: [],
      RowAxis: [],
      ValueAxis: []
    }
    const ticks = beta ? 5 : pk || keyword || (topic && stack) ? 4 : 2
    const limit = t('limit', max, max)
    if (beta) f.RowAxis.push(text(left - 26, bars ? top - 25 : 10, '主題', 14, p.ui.muted, 'end', 700))
    if (stack && !beta) {
      if (keyword) f.RowAxis.push(text(inset + 7, 13, '相關詞彙', w < 360 ? 11 : 14, p.ui.muted, 'start', 700))
      const labels = o.metric === 'all' ? ['中立', '正面', '負面'] : [names[o.metric]]
      let start = topic ? left - (topic.mobile ? 10 : 2) : left - (keyword ? 8 : 0)
      const headerY = topic ? 8 : 13
      labels.forEach((name, index) => {
        f.RowAxis.push(text(start, headerY, name, 14, name === '中立' ? p.ui.border : topic && name === '正面' ? p.ui.label : p.ui.muted, 'start', 700))
        if (index < labels.length - 1) f.RowAxis.push(text(start + 34, headerY, '/', 14, p.ui.muted))
        start += 40
      })
      f.RowAxis.push(text(start + 3, headerY, '則', 13, p.ui.muted, 'start', 700))
    }
    const focus = rows.find((r) => r.segments.some((s) => s.key === active) || active === 'row:' + r.key)
    rows.forEach(({ row, title, segments, color, key, sum }, i) => {
      const entry = layout?.rows[i]
      const topicRow = topic?.rows[i]
      const step = topicRow?.size ?? (entry ? entry.size * fit : uniform)
      const dest = topicRow ? topicRow.top + step / 2 : top + (entry ? entry.top * fit + step / 2 : step * (i + 0.5)),
        y = t('row:' + key, dest, dest)
      const dim = !!focus && focus.key !== key && (beta || stack)
      const alpha = dim ? (topic ? 0.5 : 0.38) : 1
      if (i % 2 === (pk ? 1 : 0) && !beta && (pk || stack)) {
        const start = pk ? Math.min(26, left * 0.18) : topic?.inset ?? inset
        f.Reference.push(
          rect(start, y - step / 2, left + span - start, step, pk ? p.ringSurface.track : p.ui.stripe)
        )
      }
      const extra = topicRow && topic
        ? (topicRow.parts.length - 1) * topic.leading
        : entry ? (entry.parts.length - 1) * 20 : 0
      const labelY = aligned ? y - step / 2 + Math.min((step - extra) / 2, 30) : y - extra / 2
      const labelHeight = topic ? step : extra ? 24 + extra : aligned ? Math.min(48, step * 0.8) : step * 0.8
      const labelWidth = left - (entry ? 12 : 24)
      const align = beta ? 'end' : 'start'
      const lx = topic ? topic.x : beta
        ? left - 26
        : pk
          ? layout?.x ?? Math.min(46, w * 0.08)
          : keyword
            ? inset + 7
            : Math.min(w * 0.18, stack ? 82 : 50)
      const labelHit = mark(
        { ...row, id: 'row:' + key },
        grouped && !beta ? { value: sum, item: title, topic: undefined } : { value: sum, topic: title },
        title + ' ' + format(sum)
      )
      const labelOpacity = stack && !beta && !keyword ? alpha : 1
      const partsLabel = topicRow?.parts ?? entry?.parts ?? [
        short(title, Math.max(2, Math.floor((beta ? labelWidth : left - lx - 6) / 14)))
      ]
      // 舊 Beta 只有長條能開明細，軸上的主題是純文字。
      if (!bars) f.RowLabel.push({
        ...rect(topic?.inset ?? 10, labelY - (labelHeight - extra) / 2,
          topic ? left - topic.inset - 2 : labelWidth, labelHeight, 'transparent'),
        target: labelHit
      })
      partsLabel.forEach((line, j) => f.RowLabel.push({
        ...text(lx, labelY + j * (topic?.leading ?? 20), line, topic?.font ?? 14,
          keyword ? color : bars ? p.ui.muted : p.ui.label, align, bars || (topic && !stack) ? 500 : 600),
        opacity: labelOpacity
      }))
      if (!grouped && !beta && !keyword) {
        const marker = o.mode === 'bar' && o.barMarkerColors ? assigned(row, color) : color
        const markerY = topic && !stack ? y - step / 2 + 17.5 : y
        f.RowLabel.push({ ...dot(lx - (topic && stack ? 17.5 : 15), markerY, 7.5, marker), opacity: labelOpacity })
      }
      if (beta) f.Reference.push(guide(left - 6, y, 6, 0, p.axis.grid, false))
      if (blank) return
      const gap = bars && grouped ? Math.min(11.5, step / 3) : aligned
        ? Math.min(18, step / (segments.length + 1))
        : grouped ? Math.min(beta ? 11 : 18, (step * 0.82) / segments.length) : 0
      const thick = Math.min(stack && !beta ? 5 : o.barHeight, grouped ? gap * (beta ? 1 : 0.84) : step * 0.7)
      let x = left
      const parts: string[] = []
      const reading = beta
        ? segments.map((part) => (part.emotion ? names[part.emotion] + ' : ' : '') + format(part.value) + ' 則')
        : []
      for (const [j, s] of segments.entries()) {
        if (bars && !s.value) continue
        const id = s.key,
          value = t('v:' + id, s.value)
        // Tween the normalized geometry so a collapsing domain also animates to zero.
        const ratio = t('fraction:' + id, max ? Math.min(1, s.value / max) : 0)
        const sy = topicRow
          ? topicRow.top + (stack ? step - 12.5 : 19)
          : bars && grouped
          ? dest + (s.emotion === 'positive' ? -gap : s.emotion === 'negative' ? gap : 0)
          : aligned
          ? dest - step / 2 + (j + 1) * gap
          : dest + (grouped ? (j - (segments.length - 1) / 2) * gap - (pk ? 3 : 0) : stack && !beta ? 3 : 0)
        const cy = t('cy:' + id, sy, sy)
        const fill = assigned(s.d, s.color)
        const display = rate ? Number(value.toFixed(2)) + '%' : (topic ? Math.round(value) : format(value)) + '則'
        const hit = mark(
          { ...s.d, id },
          {
            value: s.value,
            ...(beta ? { comparison: { title, lines: grouped ? reading : [reading.join(', ')] } } : {}),
            emotion: s.emotion ?? (o.metric === 'all' ? undefined : o.metric),
            topic: grouped && !beta ? s.d.series : title,
            item: grouped && !beta ? title : undefined,
            percent: rate ? s.value : undefined
          },
          [title, s.emotion ? names[s.emotion] : s.d.series, s.value + (rate ? '%' : '則')]
            .filter(Boolean)
            .join(' · ')
        )
        if (rate) f.Track.push({ ...rect(left, cy - thick / 2, span, thick, fill), opacity: 0.15 })
        const ww = Math.min(span * ratio, Math.max(0, left + span - x))
        const ht = active === id ? thick * o.barHoverScale : thick
        const shape = beta
          ? rect(x, cy - ht / 2, ww, ht, fill, ht / 2)
          : stack && j < segments.length - 1
            ? rect(x, cy - ht / 2, ww, ht, fill)
            : valueBar(x, cy, ww, ht, fill)
        const betaDim = beta && active && focus && active !== id && !active.startsWith('row:')
        f[grouped ? 'GroupedBar' : stack ? 'StackedBar' : 'Bar'].push({
          ...shape,
          target: hit,
          opacity: betaDim ? 0.3 : alpha
        })
        parts.push(topic ? String(Math.round(value)) : format(value))
        if (topic && !stack) {
          f.Reference.push(guide(x + ww, cy, topic.valueWidth, 0, fill, false))
          f.Value.push(text(x + ww + topic.valueWidth / 2, cy - 11, display, 14, fill, 'middle', 700))
        } else if (!stack && !beta) {
          const size = numbers?.size ?? (w < 480 ? 10 : 14)
          const dx = wrap ? 10 : Math.min(18, right * 0.2)
          if (!pk) f.Reference.push(guide(x + ww, cy, Math.min(60, right - 3), 0, fill, false))
          f.Value.push(
            text(
              wrap ? x + ww + dx : Math.min(w - display.length * size * 0.7, x + ww + dx),
              cy - (pk ? 0 : 13),
              display,
              size,
              fill,
              'start',
              700
            )
          )
        }
        if (stack) x += ww
      }
      if (topic && stack && topicRow) {
        const lines = topicRow.separate
          ? parts.map((value, j) => names[segments[j].emotion ?? 'all'] + ' ' + value)
          : [parts.join('  /  ')]
        const start = y + step / 2 - 28 - 16 * (lines.length - 1)
        lines.forEach((line, j) => f.SegmentLabel.push({
          ...text(left + (topic.mobile ? 0 : 8), start + 16 * j, line, 12, p.ui.muted, 'start', 700),
          opacity: alpha
        }))
      } else if (stack && !beta)
        f.SegmentLabel.push({
          ...text(left + 7, y - 9, parts.join('  /  '), w < 440 ? 11 : 13, p.ui.muted, 'start', 700),
          opacity: alpha
        })
    })
    if (axis) {
      for (const { x, labelX, value } of axis.marks) {
        f.Reference.push(guide(x, top, 0, bottom - top, value ? p.axis.grid : p.ui.muted, false))
        f.ValueAxis.push(text(labelX, bottom + 25, format(value), axis.font, p.ui.muted))
      }
      f.ValueAxis.push(text(axis.unitX, bottom + axis.unitY, '則數', 14, p.ui.muted, 'end', 700))
      return f
    }
    for (let i = 0; i <= ticks; i++) {
      const x = left + (span * i) / ticks
      f.Reference.push(
        guide(x, top, 0, bottom - top, beta && i ? p.axis.grid : p.ui.border, !beta && (i !== 0 || pk || keyword))
      )
      if (!beta && ((ticks === 4 && i % 2) || (!stack && !pk && !i))) continue
      if (numbers && !numbers.middle && i === ticks / 2) continue
      const suffix = beta || !i ? '' : rate ? '%' : i === ticks || stack ? '則' : ''
      f.ValueAxis.push(
        text(
          x,
          bottom + (topic ? 13 + (i === ticks / 2 ? topic.tickOffset : 0) : 22),
          (topic ? Math.round((limit * i) / ticks) : format((limit * i) / ticks)) + suffix,
          numbers?.font ?? (beta || pk ? 14 : 12),
          beta ? p.ui.muted : stack ? p.ui.muted : p.ui.border,
          'middle',
          beta ? 500 : 700
        )
      )
    }
    if (beta)
      f.ValueAxis.push(text(Math.min(w - 3, left + span + 83), bottom + 24, '則數', 14, p.ui.muted, 'end', 700))
    else if (stack) {
      const y = bottom + (topic ? 33 + topic.tickOffset : 42)
      f.ValueAxis.push(text(Math.min(w - 2, left + span + 20), y, '總聲量', 12, p.ui.muted, 'end', 700))
    }
    return f
  })
  return bars ? Object.assign(scene, { betaMax: max }) : scene
}
export const ComparisonPlot = defineChoosePlot<Params, Layers>(
  'ComparisonPlot',
  defaults,
  ['Reference', 'Track', 'Bar', 'StackedBar', 'GroupedBar', 'PercentBar', 'ReactionBar'],
  ['RowLabel', 'Value', 'SegmentLabel', 'RowAxis', 'ValueAxis', 'ReactionIcon'],
  (o) =>
    ['bar', 'stacked', 'grouped', 'rate', 'percent', 'reaction'].includes(o.mode) &&
    ['topic', 'keyword', 'beta'].includes(o.palette) &&
    Object.hasOwn(names, o.metric) &&
    ['input', 'asc', 'desc'].includes(o.order) &&
    typeof o.sortBy === 'string' &&
    Array.isArray(o.hidden) &&
    o.hidden.every((s) => typeof s === 'string') &&
    validTopicEmotionColors(o.topicEmotionColors) &&
    validEmotionNames(o.emotionNames) &&
    (o.betaLayout === undefined || o.betaLayout === 'auto' || o.betaLayout === 'compare') &&
    (o.topicLayout === undefined || o.topicLayout === 'auto' || o.topicLayout === 'desktop' || o.topicLayout === 'mobile') &&
    (o.itemLabels === undefined || o.itemLabels === 'auto' || o.itemLabels === 'wrap') &&
    (o.groupedLayout === undefined || o.groupedLayout === 'auto' || o.groupedLayout === 'top') &&
    (o.groupedScale === undefined || o.groupedScale === 'visible' || o.groupedScale === 'all') &&
    (o.barMarkerColors === undefined || typeof o.barMarkerColors === 'boolean') &&
    Number.isFinite(o.barHoverScale) &&
    o.barHoverScale >= 1 &&
    positive(o.barHeight),
  prepareComparison
)
