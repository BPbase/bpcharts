import { validEmotionNames } from '../../shared/measures.js'
import { socialRank } from '../../shared/fanpage.js'
import { panels } from './panels.js'
import { transition } from '../../shared/transition.js'
import { choosePalettes as p, keywordRole } from '@bpcharts/theme-choose'
import { defineChoosePlot } from '../../shared/contextObservables.js'
import {
  target,
  label,
  measureText,
  truncate,
  hex,
  positive,
  type Frame,
  type Input,
  type Scene,
  type Shape,
  resolveTotal,
  validTotal
} from '../../shared/types.js'
import { defaults } from './defaults.js'
import type { RankPanelPlotPluginParams as Params, RankPanelPlotAllLayerParams as Layers } from './types.js'

const thumb = 'M1 10H5L8 7Q10 5 10 1Q14 -1 14 4L13 8H19Q23 8 22 12L20 19Q19 22 15 22H10L5 21H1Z'
export const panelHeight = (count: number, expanded: boolean, limit = 5) =>
  211 + 34 * Math.max(1, expanded ? count : Math.min(limit, count))
export const barWidth = (value: number, max: number, width: number) => (max > 0 ? (value / max) * width : 0)

function keywordList({ params, rows, width, height }: Input<Params>): Scene {
  const measure = measureText()
  const columns = Math.max(1, Math.min(Math.ceil(rows.length / params.columnSize), Math.floor(width / 240)))
  const w = width / columns
  const count = Math.max(params.columnSize, Math.ceil(rows.length / columns))
  const h = Math.min(36, height / Math.max(1, Math.min(count, rows.length)))
  return ({ active }) => {
    const frame: Frame = { Bar: [], RowLabel: [], Value: [] }
    if (!rows.length) frame.RowLabel.push(label(width / 2, height / 2, params.emptyText, 14, p.ui.muted))
    rows.forEach((d, i) => {
      const x = w * Math.floor(i / count),
        y = h * (i % count)
      const fill = p.keyword[keywordRole(d.category)]
      const size = Math.min(14, h * 0.65)
      const value =
        params.metric === 'growth'
          ? Math.round(d.value) + ' 倍'
          : d.value.toLocaleString('zh-TW') + ' 則'
      frame.Bar.push({
        x,
        y,
        width: w - 6,
        height: h,
        fill: active === d.id ? p.ui.panel : i % 2 ? p.ui.stripe : p.ui.background,
        target: target(d, d.name + ' ' + value, { rank: i + 1, displayValue: value })
      })
      frame.RowLabel.push(
        label(x + 12, y + h / 2, String(i + 1), size, p.ui.muted, 400, 'start'),
        label(x + 44, y + h / 2, truncate(d.name, w - 128, size, measure), size, fill, 500, 'start')
      )
      frame.Value.push(label(x + w - 20, y + h / 2, value, size, fill, 500, 'end'))
    })
    return frame
  }
}

/** total 推導後的參數。 */
export type Ready = Params & { total: number }
function prepare(source: Input<Params>, previous: Scene): Scene {
  const input: Input<Ready> = {
    ...source,
    params: { ...source.params, total: resolveTotal(source.params.total, source.rows) }
  }
  const { params: o, rows, width, height, assigned } = input
  if (o.variant === 'keyword') return keywordList(input)
  if (o.variant === 'participants' || o.variant === 'score') return socialRank(input, previous)
  if (o.variant !== 'words') return panels(input, previous)
  const pos = o.emotion === 'positive'
  const title = o.title === 'auto' ? (pos ? '正面文章評價' : '負面文章評價') : o.title
  const fill = p.wordRank[o.emotion]
  const accent = pos ? p.wordRank.positiveAccent : p.wordRank.negativeAccent
  const text = pos ? accent : fill
  const compact = o.compact && rows.length <= o.limit
  const h = compact ? 119 + 34 * o.limit : panelHeight(rows.length, o.expanded, o.limit)
  const k = Math.min(1, (width - 8) / 280, (height - 8) / h)
  if (k <= 0) return () => ({})
  const max = Math.max(0, ...rows.map((d) => d.value))
  const measure = measureText()
  const shown = rows.slice(0, o.expanded ? rows.length : o.limit).map((d, i) => ({
    d,
    i,
    word: truncate(d.name || d.category, 86, 14, measure),
    hit: target(d, d.name + ' ' + d.value + ' 則', { emotion: o.emotion, rank: i + 1, extraction: o.extraction })
  }))
  const total = o.total.toLocaleString('zh-TW')
  const font = Math.min(36, (36 * 155) / Math.max(1, measure(total, 36)))
  const totalWidth = measure(total, font)
  const left = (280 - totalWidth - 60) / 2
  const shifted = (s: Shape): Shape => ({
    ...s,
    x: width / 2 + (s.x - 140) * k,
    y: height / 2 + (s.y - h / 2) * k,
    scale: (s.scale ?? 1) * k
  })
  return transition(previous, (t, { active }) => {
    const frame: Frame = {
      Header: [
        {
          x: 0,
          y: 0,
          width: 280,
          height: h,
          corner: 10,
          fill: p.ui.background,
          shadow: true,
          stroke: fill,
          line: 0.5
        },
        {
          x: 0,
          y: 0,
          path: compact ? 'M0 95V10Q0 0 10 0H270Q280 0 280 10V95Z' : 'M0 125V10Q0 0 10 0H270Q280 0 280 10V125Z',
          fill
        },
        {
          x: pos ? left : left + 22,
          y: (pos ? 37 : 59) - (compact ? 10 : 0),
          path: thumb,
          scale: pos ? 1 : -1,
          fill: p.ui.background
        }
      ],
      Bar: [],
      RowLabel: [
        label(left + 31, compact ? 38 : 48, total, font, p.ui.background, 400, 'start'),
        label(left + totalWidth + 42, compact ? 42 : 52, '則', 18, p.ui.background, 600, 'start'),
        label(140, compact ? 75 : 88, Array.from(title).join('\u2009'), 18, p.ui.background, 600),
        label(267, compact ? h - 15 : 150, '則', 14, text, 500, 'end')
      ],
      Value: [],
      More: []
    }
    if (!shown.length) frame.RowLabel.push(label(140, 183, o.emptyText, 14, p.ui.muted))
    for (const { d, i, word, hit } of shown) {
      const y = (compact ? 118 : 182) + i * 34
      const w = t(
        'w:' + d.id,
        barWidth(
          d.value,
          max,
          Math.min(o.maxBarWidth, Math.max(20, 150 - measure(max.toLocaleString('zh-TW'), 14)))
        )
      )
      frame.Bar.push({
        x: 1,
        y: y - 16,
        width: 278,
        height: 32,
        fill: active === d.id ? p.ui.stripe : 'transparent',
        target: hit
      })
      const bar = active === d.id ? 10 * o.barHoverScale : 10
      if (w)
        frame.Bar.push({
          x: 109,
          y: y - bar / 2,
          width: w,
          height: bar,
          corner: bar / 2,
          fill: assigned(d, i % 2 ? (pos ? fill : accent) : text)
        })
      frame.RowLabel.push(label(13, y, word, 14, p.wordRank.text, 600, 'start'))
      frame.Value.push(label(119 + w, y, d.value.toLocaleString('zh-TW'), 14, text, 500, 'start'))
    }
    if (rows.length > o.limit) {
      const more = o.expanded ? '收合詞彙 ▴' : '展開更多詞彙 ▾'
      frame.More.push(
        {
          x: 55,
          y: h - 38,
          width: 170,
          height: 32,
          fill: 'transparent',
          target: target({ ...rows[0], id: 'more' }, more, {
            action: o.expanded ? 'collapse' : 'expand',
            emotion: o.emotion
          })
        },
        label(140, h - 22, more, 12, p.ui.muted, 600)
      )
    }
    for (const key of Object.keys(frame)) frame[key] = frame[key].map(shifted)
    return frame
  })
}
function validChannelTopics(topics: Params['channelTopics']) {
  if (topics === undefined) return true
  if (!Array.isArray(topics)) return false
  const names = new Set<string>()
  for (const topic of topics) {
    if (typeof topic?.series !== 'string' || names.has(topic.series)) return false
    if (!Number.isSafeInteger(topic.index) || topic.index < 0) return false
    if (topic.color !== undefined && (typeof topic.color !== 'string' || !hex(topic.color))) return false
    names.add(topic.series)
  }
  return true
}

function validate(p: Params) {
  return (
    ['positive', 'negative'].includes(p.emotion) &&
    ['count', 'growth'].includes(p.metric) &&
    ['keyword', 'words', 'author', 'opinion', 'views', 'channels', 'participants', 'score'].includes(p.variant) &&
    ['all', 'neutral', 'positive', 'negative'].includes(p.filter) &&
    (p.panelLayout === undefined || ['auto', 'mobile', 'compare', 'compareTablet', 'compareMobile'].includes(p.panelLayout)) &&
    (p.channelScale === undefined || p.channelScale === 'group' || p.channelScale === 'shared') &&
    validChannelTopics(p.channelTopics) &&
    validEmotionNames(p.emotionNames) &&
    (p.channelLabelHit === undefined || typeof p.channelLabelHit === 'boolean') &&
    (p.viewSeriesColors === undefined || typeof p.viewSeriesColors === 'boolean') &&
    (p.viewLabelHit === undefined || typeof p.viewLabelHit === 'boolean') &&
    typeof p.compact === 'boolean' &&
    typeof p.expanded === 'boolean' &&
    typeof p.title === 'string' &&
    typeof p.extraction === 'string' &&
    Number.isFinite(p.barHoverScale) &&
    p.barHoverScale >= 1 &&
    (p.authorAlign === undefined || p.authorAlign === 'auto' || p.authorAlign === 'left') &&
    (p.authorColors === undefined ||
      (Array.isArray(p.authorColors) && p.authorColors.every((c) => typeof c === 'string' && hex(c)))) &&
    (p.opinionColors === undefined ||
      (Array.isArray(p.opinionColors) && p.opinionColors.every((c) => typeof c === 'string' && hex(c)))) &&
    (p.opinionPercentFormat === undefined || p.opinionPercentFormat === 'fixed' || p.opinionPercentFormat === 'legacy') &&
    (p.opinionLayout === undefined || p.opinionLayout === 'auto' || p.opinionLayout === 'wrap') &&
    Array.isArray(p.authorIcons) &&
    p.authorIcons.every(
      (icon) =>
        typeof icon === 'string' &&
        (['reporter', 'celebrity'].includes(icon) || /^[Mm][\d\s,MLHVCSQTAZmlhvcsqtaz.e+-]+$/.test(icon))
    ) &&
    positive(p.maxBarWidth) &&
    validTotal(p.total) &&
    typeof p.percentName === 'string' &&
    p.percentName.length > 0 &&
    [p.limit, p.columnSize].every((n) => Number.isInteger(n) && n > 0)
  )
}
export const RankPanelPlot = defineChoosePlot<Params, Layers>(
  'RankPanelPlot',
  defaults,
  ['Header', 'Bar', 'SegmentBar', 'PercentBar'],
  ['RowLabel', 'Value', 'More', 'Percent', 'Crown', 'ScoreStars'],
  validate,
  prepare
)
