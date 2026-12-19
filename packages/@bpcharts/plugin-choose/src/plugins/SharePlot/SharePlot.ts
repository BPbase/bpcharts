import { validEmotionNames } from '../../shared/measures.js'
import { prepareSocial } from './social.js'
import { origins } from '../../shared/social.js'
import { arc } from 'd3'
import { crown } from '../../shared/icons.js'
import { choosePalettes as p, chooseCardColors } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { measureText, truncate, validTopicEmotionColors, type Measure, type Frame, type Input, type Scene } from '../../shared/types.js'
import {
  amount,
  feelings,
  mark,
  rect,
  format,
  text,
  dot,
  topicColor,
  transition,
  names
} from '../../shared/transition.js'
import type { SharePlotPluginParams as Params, SharePlotAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'
export const ratio = (v: number, sum: number) => (sum > 0 ? v / sum : 0)
export const sector = (radius: number, thickness: number, start: number, end: number) =>
  arc<unknown>()
    .innerRadius(radius - thickness)
    .outerRadius(radius)
    .startAngle(start * Math.PI * 2)
    .endAngle(end * Math.PI * 2)({}) || ''
// 只計算需要顯示的行，保留完整名稱給點擊資料和輔助標籤。
function wrapName(name: string | string[], width: number, limit: number, size: number, measure: Measure) {
  const lines: string[] = []
  let line = ''
  for (const char of name) {
    if (line && measure(line + char, size) > width) {
      if (lines.length + 1 === limit) {
        lines.push(truncate(line + char, width, size, measure))
        return lines
      }
      lines.push(line)
      line = ''
    }
    line += char
  }
  lines.push(line)
  return lines
}

// 中英混排時優先保留完整的英文與數字。單字本身超過欄寬時才逐字換行。
function emotionTitle(name: string, width: number, limit: number, size: number, measure: Measure) {
  const parts = name.split(/([a-zA-Z0-9]+)/).flatMap((part, i) =>
    i % 2 && measure(part, size) <= width ? [part] : Array.from(part)
  )
  return wrapName(parts, width, limit, size, measure)
}

const ringHeight = 299
const lineHeight = 22
const titleWidth = 145

/** emotion 換行模式一排的建議高度。每欄至少 190px，色點與標題各自保留空間。 */
export function emotionRingHeight(names: string[]) {
  const measure = measureText()
  let lines = 2
  for (const name of names) lines = Math.max(lines, emotionTitle(name, titleWidth, Infinity, 14, measure).length)
  return ringHeight + (lines - 2) * lineHeight
}

function emotionLayout(rows: Input<Params>['rows'], width: number, step: number, measure: Measure) {
  // 高度不足時仍保留圓環和三行數字，窄欄只縮小名稱可用寬度。
  const scale = Math.min(1, step / ringHeight, width / 130)
  const extra = Math.max(0, step - ringHeight)
  const indent = Math.min(titleWidth / 2, width / 2 - 32 * scale)
  const available = Math.max(1, Math.min(titleWidth, width / 2 + indent - 6 * scale))
  const limit = 2 + Math.floor(extra / lineHeight)
  const titles = rows.map(d => emotionTitle(d.name, available, limit, 14 * scale, measure))
  return { scale, extra, indent, titles }
}

function channelLayout(rows: Input<Params>['rows'], width: number, height: number, top: number, measure: Measure) {
  const count = Math.min(rows.length, top)
  const slot = Math.min(150, width / Math.max(1, count))
  const radius = Math.min(slot * 0.4, height * 0.105, 55)
  const ringTop = height - 2 * radius - Math.min(20, height * 0.03)
  const mainRadius = Math.min(width * 0.34, height * 0.28, 150)
  const space = ringTop - (height * 0.37 + mainRadius)
  const maxLines = Math.max(1, Math.min(4, Math.floor((space - 60) / 20)))
  const available = Math.min(110, slot - 12)
  const labels = rows.slice(0, count).map((d) => wrapName(d.name, available * 0.93, maxLines, 14, measure))
  const extra = (Math.max(2, ...labels.map((lines) => lines.length)) - 2) * 20
  const scale = Math.min(1, mainRadius / 106)
  const center = new Map(
    rows.map((d) => {
      const title = wrapName(d.name, mainRadius * 1.2, 2, 18 * scale, measure)
      const countSize = 20 * Math.min(scale, (mainRadius * 1.35) / Math.max(1, measure(format(d.value) + ' 則', 20)))
      return [d.id, { title, countSize }]
    })
  )
  return { labels, extra, scale, center }
}

export function prepareShare(input: Input<Params>, prev: Scene) {
  const { width: w, height: h, params: o, rows } = input
  if (!rows.length) return empty(input, 'CenterText')
  if (o.mode !== 'channel' && o.mode !== 'emotion') return prepareSocial(input, prev, sector)
  const measure = measureText()
  const channel = o.mode === 'channel'
  const layout = channel && o.channelLayout === 'wrap' ? channelLayout(rows, w, h, o.top, measure) : undefined
  const columns = channel ? 1 : Math.max(1, Math.min(3, Math.floor(w / 180))),
    step = h / Math.ceil((channel ? 1 : rows.length) / columns)
  const wrap = !channel && o.emotionLayout === 'wrap' ? emotionLayout(rows, w / columns, step, measure) : undefined
  const emphasize = !channel && o.emotionEmphasis === 'metric'
  const fixed = emphasize && o.metric !== 'all'
  const sets = channel
    ? [
        rows.map((d, i) => ({
          d,
          value: d.value,
          key: d.id,
          title: d.name,
          emotion: undefined,
          fill: input.assigned(d, p.channelShare[d.categoryIndex % 10] ?? p.channelShare[0])
        }))
      ]
    : rows.map((row, i) => {
        const index = row.categoryIndex
        const colors = o.topicEmotionColors?.[index] ?? p.topicEmotion[index % 10] ?? p.topicEmotion[0]
        return feelings.map((emotion) => ({
          d: row,
          value: amount(row, emotion),
          key: row.id + '-' + emotion,
          title: names[emotion],
          emotion,
          fill: colors[emotion],
          emphasisColor: emotion === 'neutral' ? colors.positive : colors[emotion]
        }))
      })
  return transition(prev, (t, { active }) => {
    const f: Frame = { Slice: [], CenterText: [], PanelTitle: [], SliceLabel: [], Ranking: [] }
    sets.forEach((list, g) => {
      const total = list.reduce((n, d) => n + d.value, 0)
      const key = channel ? 'channel' : rows[g].id
      const cx = (w / columns) * ((g % columns) + 0.5),
        cy = Math.floor(g / columns) * step
      const scale = wrap?.scale ?? 1
      const centerY = cy + (wrap ? 132 * scale + wrap.extra : step * (channel ? 0.37 : 0.38))
      const x = t('x:' + key, cx, cx), y = t('y:' + key, centerY, centerY)
      const r = wrap ? 55 * scale : Math.min((w / columns) * 0.34, step * (channel ? 0.28 : 0.2), channel ? 150 : 55)
      const line = wrap ? 10 * scale : r * 0.18
      const currentTotal = t('total:' + key, total)
      const focused = list.find((d) => fixed ? d.emotion === o.metric : d.key === active || 'rank:' + d.key === active)
      const focusColor = fixed && focused && 'emphasisColor' in focused ? focused.emphasisColor : focused?.fill
      // 固定情緒的版面直接在白底上淡化其他弧段。零則主題只保留文字。
      if (!emphasize) f.Slice.push({ x, y, path: sector(r, line, 0, 1), fill: p.ringSurface.track })
      let angle = 0
      const rankCount = Math.min(list.length, o.top)
      list.forEach(({ d, key: id, value, title, fill, emotion }, i) => {
        const percent = ratio(value, total)
        const extent = t('extent:' + id, percent)
        const selected = focused?.key === id
        const enabled = o.metric === 'all' || emotion === o.metric || channel
        const hit = mark(
          { ...d, id },
          {
            value,
            emotion,
            topic: channel ? undefined : d.name,
            channel: channel ? d.name : undefined,
            percent: percent * 100
          },
          title + ' ' + format(value) + '則 ' + format(percent * 100) + '%'
        )
        if (extent > 0)
          f.Slice.push({
            x,
            y,
            path: sector(
              r + (selected ? 3 * scale : 0),
              line + (selected ? (channel ? 3 : emphasize ? 6 * scale : 5) : 0),
              angle,
              angle + extent
            ),
            fill: selected && fixed ? focusColor ?? fill : fill,
            opacity: enabled ? 1 : emphasize ? 0.2 : 0.18,
            target: hit
          })
        angle += extent
        if (channel && i < rankCount) {
          const slot = Math.min(150, w / rankCount),
            rx = w / 2 + slot * (i + 0.5 - rankCount / 2),
            rr = Math.min(slot * 0.4, h * 0.105, 55),
            ry = h - rr - Math.min(20, h * 0.03)
          const start = rx - rr
          const heading = ry - rr - 70 - (layout?.extra ?? 0)
          const target = mark(
            { ...d, id: 'rank:' + id },
            { id: d.id, channel: d.name, percent: percent * 100, rank: i + 1 }
          )
          const crownGap = layout && slot < 90 ? 20 : 24
          if (i === 0) f.Ranking.push(crown(start, heading))
          f.Ranking.push(
            text(start + (i === 0 ? crownGap : 0), heading, 'NO.' + (i + 1), 14, p.ui.muted, 'start', 700),
            ...(layout?.labels[i] ?? [title]).map((line, j) =>
              text(start, heading + 30 + j * 20, line, 14, p.ui.muted, 'start', 700)
            ),
            { ...dot(rx, ry, rr, p.ringSurface.track), target: layout ? undefined : target },
            { x: rx, y: ry, path: sector(rr, rr * 0.18, 0, extent), fill },
            ...(extent > 0
              ? [0, extent * 2 * Math.PI].map((a) =>
                  dot(rx + rr * 0.91 * Math.sin(a), ry - rr * 0.91 * Math.cos(a), rr * 0.09, fill)
                )
              : []),
            { ...dot(rx, ry, rr * 0.82, p.ui.background), shadow: true },
            text(rx - 6, ry, format(extent * 100), Math.min(24, rr * 0.48), fill, 'middle', 700),
            text(
              rx + Math.min(rr * 0.36, measure(format(extent * 100), Math.min(24, rr * 0.48)) / 2 + 3),
              ry + 3,
              '%',
              Math.min(14, rr * 0.3),
              fill,
              'middle',
              700
            )
          )
          if (layout) {
            const top = heading - 12
            const left = (w - slot * rankCount) / 2 + i * slot
            f.Ranking.push({ ...rect(left, top, slot, ry + rr - top, 'transparent'), target })
          }
        } else if (!channel) {
          const label = text(
            x,
            wrap ? cy + (219 + i * 26) * scale + wrap.extra : cy + step * 0.67 + i * Math.min(30, step * 0.1),
            title + '：' + format(extent * 100) + '%',
            14 * scale,
            fill,
            'middle',
            wrap ? 400 : 700
          )
          if (emphasize) label.opacity = enabled ? 1 : 0.2
          f.SliceLabel.push(label)
        }
      })
      if (channel) {
        const scale = layout?.scale ?? 1
        const center = focused && layout?.center.get(focused.key)
        const title = center?.title ?? [focused?.title ?? (o.channelTitle || '頻道聲量')]
        title.forEach((line, i) =>
          f.CenterText.push(
            text(
              x,
              y - (24 + (title.length - 1 - i) * 21) * scale,
              line,
              layout ? 18 * scale : Math.min(18, r * 0.22),
              focused?.fill ?? chooseCardColors.S09,
              'middle',
              700
            )
          )
        )
        if (focused) {
          f.CenterText.push(
            text(
              x,
              y + 12 * scale,
              format(focused.value) + ' 則',
              center?.countSize ?? 20,
              p.ui.centerText,
              'middle',
              700
            ),
            text(
              x,
              y + 46 * scale,
              format(ratio(focused.value, total) * 100) + ' %',
              20 * scale,
              p.ui.centerText,
              'middle',
              700
            )
          )
        } else {
          const totalText = format(currentTotal)
          const size = Math.min(
            30,
            r * 0.29,
            (30 * Math.max(1, r * 1.45 - 24)) / Math.max(1, measure(totalText, 30))
          )
          const unitWidth = size * 0.83
          f.CenterText.push(
            text(x - unitWidth / 2, y + 18, totalText, size, p.ui.label, 'middle', 700),
            text(x + measure(totalText, size) / 2 + 2, y + 21, '則', (size * 2) / 3, p.ui.label, 'middle', 700)
          )
        }
      } else {
        const marker = o.topicEmotionColors?.[rows[g].categoryIndex]?.positive ?? topicColor(rows[g].categoryIndex)
        if (wrap) {
          const left = x - wrap.indent
          f.PanelTitle.push(
            dot(left - 15 * scale, cy + 31.5 * scale, 7.5 * scale, marker),
            ...wrap.titles[g].map((name, i) =>
              text(left, cy + (31 + i * lineHeight) * scale, name, 14 * scale, p.ui.label, 'start', 700)
            )
          )
        } else {
          f.PanelTitle.push(
            dot(x - (w / columns) * 0.25, cy + 17, 7.5, marker),
            text(x - (w / columns) * 0.25 + 15, cy + 17, rows[g].name, 14, p.ui.label, 'start', 700)
          )
        }
        if (focused || (!total && !emphasize))
          f.CenterText.push(
            text(x, y - (wrap ? 18 * scale : 11), focused?.title ?? '', 14 * scale, focusColor, 'middle', wrap ? 400 : 700),
            text(
              x,
              y + (wrap ? 4 * scale : 14),
              format(ratio(focused?.value ?? 0, total) * 100) + '%',
              24 * scale,
              focusColor,
              'middle',
              wrap ? 500 : 700
            )
          )
      }
    })
    return f
  })
}
export const SharePlot = defineChoosePlot<Params, Layers>(
  'SharePlot',
  defaults,
  ['Slice', 'Rose', 'Treemap'],
  ['Ranking', 'CenterText', 'PanelTitle', 'SliceLabel', 'CenterIcon', 'ReactionIcon'],
  (o) =>
    ['channel', 'emotion', 'reply', 'donut', 'rose', 'treemap'].includes(o.mode) &&
    validTopicEmotionColors(o.topicEmotionColors) &&
    validEmotionNames(o.emotionNames) &&
    (o.emotionEmphasis === undefined || o.emotionEmphasis === 'hover' || o.emotionEmphasis === 'metric') &&
    (o.emotionLayout === undefined || o.emotionLayout === 'auto' || o.emotionLayout === 'wrap') &&
    (o.channelTitle === undefined || typeof o.channelTitle === 'string') &&
    (o.channelLayout === undefined || o.channelLayout === 'auto' || o.channelLayout === 'wrap') &&
    origins.includes(o.origin) &&
    Object.hasOwn(names, o.metric) &&
    Number.isInteger(o.top) &&
    o.top >= 0,
  prepareShare
)
