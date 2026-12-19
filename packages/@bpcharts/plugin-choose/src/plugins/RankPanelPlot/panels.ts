import { choosePalettes as p } from '@bpcharts/theme-choose'
import { comparisonLayout } from './comparison.js'
import { mobileLayout, opinionLayout } from './mobile.js'
import { truncate, type Frame, type Input, type Scene } from '../../shared/types.js'
import {
  amount,
  guide,
  valueBar,
  verticalSegment,
  format,
  groups,
  mark,
  more,
  rect,
  dot,
  text,
  topicColor,
  transition,
  short,
  names
} from '../../shared/transition.js'
import { authorIcon, crown } from '../../shared/icons.js'
import { empty } from '../../shared/contextObservables.js'
import type { RankPanelPlotPluginParams as Params } from './types.js'
import type { Ready } from './RankPanelPlot.js'

export const clusterPercent = (value: number, total: number) => (total > 0 ? (100 * value) / total : 0)

function opinionPercent(percent: number, mode: Params['opinionPercentFormat']) {
  if (mode !== 'legacy') return percent.toFixed(1) + '%'
  const rounded = Number(percent.toFixed(2))
  return (rounded < 1 ? rounded.toFixed(2) : (Math.trunc(rounded * 10) / 10).toFixed(1)) + '%'
}

export function panels(input: Input<Ready>, previous: Scene): Scene {
  const { params: o, rows, width: w, height: h } = input
  const topics = o.variant === 'channels' ? o.channelTopics : undefined
  if (!rows.length && !topics?.length) return empty(input, 'RowLabel')
  let sets = groups(rows)
  if (topics?.length) {
    // 空主題只有標題，不建立資料列。未列入清單的系列仍按資料順序顯示。
    const rest = new Map(sets.map((list) => [list[0].series, list]))
    sets = topics.map(({ series }) => {
      const list = rest.get(series) ?? []
      rest.delete(series)
      return list
    })
    sets.push(...rest.values())
  }
  const splitChannel = o.variant === 'channels' && o.channelLabelHit
  const author = o.variant === 'author'
  const opinion = o.variant === 'opinion'
  const opinionColors = o.opinionColors?.length ? o.opinionColors : p.opinion
  const views = o.variant === 'views'
  const split = splitChannel ? 'channel' : views && o.viewLabelHit ? 'view' : undefined
  const canExpand = sets.some((rows) => rows.length > o.limit)
  const shown = sets.map((list) => (o.expanded ? list : list.slice(0, o.limit)))
  const mobile =
    o.panelLayout === 'mobile' && (o.variant === 'views' || o.variant === 'channels')
      ? mobileLayout(
          o.variant,
          w,
          shown.map((list) => list.map((d) => d.name))
        )
      : undefined
  const comparison =
    (o.panelLayout === 'compare' || o.panelLayout === 'compareTablet' || o.panelLayout === 'compareMobile') &&
    (o.variant === 'views' || o.variant === 'channels')
      ? comparisonLayout(
          o.variant,
          w,
          o.panelLayout,
          shown.map((list) => list.map((d) => ({ name: d.name, value: amount(d, o.filter) })))
        )
      : undefined
  const layout = comparison ?? mobile
  if (layout && (w < 100 || h <= 0)) return () => ({})
  // 高精度百分比仍用原值。先量好各列字寬，避免轉場期間重複測量。
  const viewLabels = views && comparison
    ? shown.map((list) => list.map((d, i) => {
        const count = amount(d, o.filter)
        const percent = d.measures?.[o.percentName] ?? clusterPercent(count, o.total)
        const label = count + '則 <' + percent + '%>'
        const size = i || comparison.mobile ? 14 : 18
        const left = comparison.stacked ? 40 : 370
        const right = comparison.mobile ? w - 12 : comparison.start - 12
        const available = right - left - label.length * (size === 18 ? 2 : 1.6)
        const font = Math.min(size, Math.max(1, size * available / comparison.measure(label, size)))
        return { label, font }
      }))
    : undefined
  const wrapped = opinion && o.opinionLayout === 'wrap'
    ? opinionLayout(w, shown.map((list) => list.map((d) => d.name)))
    : undefined
  const space = h - (canExpand ? 44 : 0) - (opinion ? 26 : 0)
  const left = views
    ? Math.max(w * 0.685, Math.min(170, w * 0.76))
    : opinion
      ? wrapped?.left ?? Math.min(166, w * 0.23)
      : Math.min(265, w * 0.36)
  const span = Math.max(1, w - left - (opinion ? wrapped?.tail ?? Math.min(135, w * 0.32) : views ? 28 : 57))
  const count = shown.reduce((n, list) => n + list.length, 0)
  // 共同比例取全部列，展開前後維持相同分母。只對長條取整，數字和點擊資料保留原值。
  const shared = o.variant === 'channels' && o.channelScale === 'shared'
  const maximum = shared ? rows.reduce((max, d) => Math.max(max, amount(d, o.filter)), 0) : 0
  // 所有頻道列共用欄寬，先保留最大數字所需的空間。
  const numberWidth =
    mobile && !views
      ? rows.reduce((max, d) => Math.max(max, mobile.measure(format(amount(d, o.filter)), 14) + 5), 35)
      : 0
  const start = Math.min(158, Math.max(80, w - 70))
  const headers = shown.map((list, i) => {
    const name = list[0]?.series ?? topics![i].series
    const pad = comparison && !comparison.mobile ? (views ? 100 : 296) : 60
    return layout ? truncate(name, w - pad, 14, layout.measure) : name
  })
  const channels =
    mobile && !views
      ? shown.map((list) => list.map((d) => truncate(d.name, start - numberWidth - 23, 14, mobile.measure)))
      : undefined
  return transition(previous, (t, { active }) => {
    const f: Frame = {
      Header: [],
      Bar: [],
      RowLabel: [],
      Value: [],
      Percent: [],
      More: [],
      SegmentBar: [],
      Crown: []
    }
    let offset = 0
    shown.forEach((list, g) => {
      const first = list[0]
      const fallback = topics?.[g]?.color ?? (author
        ? (o.authorColors?.[g] ?? (g === 0 ? p.author.news : p.author.social))
        : first
          ? topicColor(first.seriesIndex)
          : p.topics[topics![g].index % p.topics.length])
      const color = views && o.viewSeriesColors && first ? input.assigned(first, fallback) : fallback
      const head = opinion ? 0 : author ? 45 : views ? 75 : 50
      const step = Math.max(1, (space - head * sets.length) / Math.max(count, 1))
      const group = layout?.groups[g]
      if (group && comparison && !comparison.mobile) {
        const y = group.header + (views ? 42 : 31)
        f.Header.push(
          dot(views ? 53.5 : 249.5, y, 7.5, color),
          text(views ? 80 : 276, y, headers[g], 14, p.ui.label, 'start', views ? 700 : 400)
        )
        if (views) {
          const last = group.rows[group.rows.length - 1]
          f.Header.push(rect(20, group.header + 73, w - 40, 1, p.ui.stripe))
          if (last) f.Header.push(rect(20, last.top + last.height, w - 40, 1, p.ui.stripe))
        }
      } else if (group) {
        const y = group.header + (views ? 41 : 31)
        f.Header.push(
          dot(views ? 25.5 : 23.5, y, 7.5, color),
          text(views ? 50 : 40, y, headers[g], 14, p.ui.label, 'start', views ? 700 : 400)
        )
        if (views) f.Header.push(rect(10, group.header + 72, w - 20, 1, p.ui.stripe))
      } else if (!opinion && !author) {
        const x = views ? 44 : left - 24
        const y = offset + head / 2
        f.Header.push(dot(x, y, 7.5, color), text(x + 26, y, headers[g], 14, p.ui.label, 'start', 700))
      }
      offset += head
      if (!first) return
      const values = list.map((d) => amount(d, o.filter))
      const max = shared ? maximum : Math.max(0, ...values)

      if (opinion) {
        const limit = t('limit:' + first.series, max, max)
        for (const step of [0, 0.5, 1]) {
          const x = left + step * span
          f.Header.push(
            guide(x, 0, 0, space, p.ui.border, step > 0),
            text(
              x,
              space + 12,
              step ? format(limit * step) + (step === 1 ? '則' : '') : '',
              12,
              p.ui.border,
              'middle',
              700
            )
          )
        }
      }
      if (author) {
        const block = space / sets.length - head
        const bottom = offset + block - 41
        const axisHeight = Math.min(210, Math.max(1, block - 41))
        const top = bottom - axisHeight
        const width = Math.min(346, Math.max(1, w - 68))
        const autoLeft = (w - width) / 2 + Math.min(30, (w - width) / 2 - 26)
        // 左側留 26px 邊距和 20px 圖示半徑。窄圖保留原先的長條及標籤空間。
        const left = o.authorAlign === 'left' ? Math.min(46, autoLeft) : autoLeft
        const slot = width / list.length
        const bar = Math.min(10, slot * 0.24)
        f.Header.push(
          { x: left, y: top, path: 'M0 0V' + axisHeight, stroke: color, line: 1, dash: [3, 2], fill: 'none' },
          rect(left, bottom, width, 1, p.ui.muted),
          { ...dot(left, top - 20, 19, p.ui.background), stroke: color, line: 2 },
          { x: left - 11, y: top - 31, ...authorIcon(o.authorIcons[g] ?? o.authorIcons[0] ?? 'reporter', color, 22 / 24) },
          text(left + 30, top - 20, first.series, 14, color, 'start', 700)
        )
        f.Crown.push(crown(left - 20, bottom + 18))
        list.forEach((d, i) => {
          const dest = left + (i + 0.5) * slot
          const x = t('x:' + d.id, dest, dest)
          let y = bottom
          // Stack from the baseline up. Keep zero and filtered segments in the tween.
          const segments = (['negative', 'neutral', 'positive'] as const)
            .map((k) => {
              const key = d.id + '-' + k
              const value = o.filter === 'all' || o.filter === k ? amount(d, k) : 0
              const height = t('height:' + key, max ? ((value / max) * axisHeight * 135) / 210 : 0)
              return { k, key, value, height, current: t(key, value) }
            })
            .filter((s) => s.height > 0)
          const total = t('v:' + d.id, values[i])
          segments.forEach(({ k, key, height, value, current }, j) => {
            const fill = p.authorEmotion[k]
            const thickness = bar * (active === key ? o.barHoverScale : 1)
            y -= height
            f.SegmentBar.push({
              ...verticalSegment(x, y, thickness, height, fill, j === segments.length - 1),
              target: mark(
                { ...d, id: key },
                { emotion: k, value, series: first.series },
                d.name + ' ' + names[k] + ' ' + format(value) + ' 篇'
              ),
              opacity: active && active !== key ? 0.8 : 1
            })
            if (height >= 10)
              f.Value.push(
                text(
                  x + thickness / 2 + Math.min(15, slot * 0.27),
                  y + height - 6,
                  format(current),
                  slot < 48 ? 10 : 12,
                  fill,
                  'middle',
                  700
                )
              )
          })
          if (i === 0) f.Value.push(text(x, y - 13, format(total), 18, color, 'middle', 700))
          f.RowLabel.push(
            {
              ...rect(x - slot / 2, bottom, slot, 35, 'transparent'),
              target: mark(d, { rank: i + 1, series: first.series })
            },
            text(
              x,
              bottom + 17,
              short(d.category || d.name, Math.max(2, Math.floor(slot / 14))),
              slot < 48 ? 12 : 14,
              color
            )
          )
        })
        offset += block
        return
      }
      list.forEach((d, i) => {
        const cell = group?.rows[i]
        const title = wrapped?.groups[g][i]
        const dest = title ? title.top + 25 : cell ? cell.top + cell.height / 2 : offset + step * (i + 0.5)
        const y = opinion ? dest : t('y:' + d.id, dest, dest)
        const value = t('v:' + d.id, values[i])
        const fraction = max ? values[i] / max : 0
        const ratio = t('ratio:' + d.id, shared ? Math.round(fraction * 100) / 100 : fraction)
        // Channel rows report counts. Their normalized bar length is not a share of articles.
        const share =
          (views ? d.measures?.[o.percentName] : undefined) ?? clusterPercent(values[i], o.total)
        const percent = opinion || views ? t('percent:' + d.id, share) : 0
        const fill = opinion ? opinionColors[i % opinionColors.length] : color
        const description = viewLabels?.[g][i]
        const label = description?.label ?? (comparison
          ? String(values[i])
          : views
            ? format(value) + '則 <' + Number(percent.toFixed(2)) + '%>'
            : format(value) + (opinion ? '則' : ''))
        const width = views ? span * Math.min(1, percent / 100) : span * ratio
        const hit = mark(
          d,
          {
            rank: i + 1,
            series: first.series,
            value: values[i],
            ...(opinion || views
              ? { percent: share }
              : { channel: d.name, topic: d.series }),
            emotion: o.filter === 'all' ? undefined : o.filter
          },
          d.name + ' ' + label
        )
        const hovered = split
          ? active === split + '-label:' + d.id || active === split + '-bar:' + d.id
          : active === d.id
        // 兩區共用 payload，只有互動目標的 id 區分名稱與數值。
        function pushRow(x: number, top: number, width: number, height: number, background: string) {
          if (!split) {
            f.Bar.push({ ...rect(x, top, width, height, background), target: hit })
            return
          }
          // 手機觀點由上到下排列。分界取末行名稱與數字之間，隨換行移動。
          const vertical = views && cell && (!comparison || comparison.stacked)
          const cut = comparison
            ? vertical
              ? height - (comparison.mobile ? 80 : 44)
              : (views ? 360 : comparison.mobile ? 111 : 180) - x
            : vertical ? height - 80 : (views ? left - 115 : cell ? start - numberWidth - 6 : left - 65) - x
          if (cut <= 0 || cut >= (vertical ? height : width)) {
            f.Bar.push({ ...rect(x, top, width, height, background), target: hit })
            return
          }
          const dx = vertical ? 0 : cut
          const dy = vertical ? cut : 0
          f.Bar.push(
            {
              ...rect(x, top, vertical ? width : cut, vertical ? cut : height, background),
              target: { ...hit, label: d.name, datum: { ...d, id: split + '-label:' + d.id } }
            },
            {
              ...rect(x + dx, top + dy, width - dx, height - dy, background),
              target: { ...hit, datum: { ...d, id: split + '-bar:' + d.id } }
            }
          )
        }
        if (cell) {
          const top = y - cell.height / 2
          const bar = hovered ? 10 * o.barHoverScale : 10
          if (comparison && !(views && comparison.mobile)) {
            const { mobile, start, span, stacked } = comparison
            const pad = mobile ? 5 : 20
            const background = hovered ? p.ui.panel : i % 2 ? p.ui.stripe : 'transparent'
            pushRow(pad, top, w - pad * 2, cell.height, background)
            // 名稱折行時，頻道和寬版觀點的數字與長條仍對齊第一行。
            const barY = top + (views ? (stacked ? cell.height - 22 : 22) : 20)
            const x = views ? 80 : mobile ? 11 : 40
            if (views) f.RowLabel.push(text(54, top + 19, String(i + 1), 18, p.ui.muted, 'middle', 700))
            const ink = views || !(i % 2) ? p.ui.muted : p.ui.label
            cell.lines.forEach((line, index) => {
              const baseline = top + (views ? 18 + index * 16 : 20 + index * 20)
              f.RowLabel.push(text(x, baseline, line, 14, ink, 'start', views ? 700 : 400))
            })
            if (views) {
              f.Bar.push({ ...rect(start, barY - 5, span, 10, fill, 5), opacity: 0.5 })
            }
            const fraction = views ? Math.min(1, percent / 100) : ratio
            f.Value.push(text(start - 12, barY, label, description?.font ?? 14, views ? p.ui.muted : fill, 'end', 700))
            f.Bar.push(rect(start, barY - bar / 2, span * fraction, bar, fill, bar / 2))
            return
          }
          const pad = views ? 10 : 5
          const background = hovered ? p.ui.panel : !views && i % 2 ? p.ui.stripe : 'transparent'
          pushRow(pad, top, w - pad * 2, views ? cell.height - 8 : cell.height, background)
          if (views) {
            const barY = top + cell.height - 24
            const length = w - 80
            f.RowLabel.push(text(25, top + 19, String(i + 1), 14, p.ui.muted, 'middle', 700))
            cell.lines.forEach((line, index) => {
              f.RowLabel.push(text(40, top + 19 + index * 16, line, 14, p.ui.muted, 'start', 700))
            })
            f.Value.push(text(40, barY - 44, label, description?.font ?? 14, p.ui.muted, 'start', 700))
            f.Bar.push(
              { ...rect(40, barY - 5, length, 10, fill, 5), opacity: 0.5 },
              rect(40, barY - bar / 2, length * Math.min(1, percent / 100), bar, fill, bar / 2)
            )
          } else if (channels) {
            f.RowLabel.push(text(11, y, channels[g][i], 14, i % 2 ? p.ui.label : p.ui.muted, 'start', 400))
            f.Value.push(text(start - 12, y, label, 14, fill, 'end', 700))
            f.Bar.push(rect(start, y - bar / 2, Math.max(0, w - start - 22) * ratio, bar, fill, bar / 2))
          }
          return
        }
        if (wrapped && title) {
          pushRow(0, title.top, w, title.height, hovered ? p.ui.panel : 'transparent')
          title.lines.forEach((line, j) => {
            const baseline = title.top + 12 + (j + 0.5) * title.lineHeight
            f.RowLabel.push(text(wrapped.x, baseline, line, title.size, fill, 'start', 700))
          })
          const radius = Math.min(wrapped.compact ? 20 : 22, wrapped.tail * 0.3)
          const end = left + width
          const center = end + wrapped.tail - radius - 2
          const gap = center - radius - end
          const bar = hovered ? 10 * o.barHoverScale : 10
          f.Bar.push(guide(end, y, gap, 0, fill, false), valueBar(left, y, width, bar, fill))
          const size = wrapped.compact ? 11 : 14
          const countWidth = (label.length + 1) * size * 0.65
          // 大數字可往長條上方延伸，避免擋住右側的百分比。
          const right = end + gap - 2
          const font = Math.min(size, ((right - left) * size) / countWidth)
          f.Value.push(text(right, y - 13, label, Math.max(1, font), fill, 'end', 700))
          const percentLabel = opinionPercent(percent, o.opinionPercentFormat)
          const percentSize = Math.min(wrapped.compact ? 12 : 14, (radius * 3) / percentLabel.length)
          f.Percent.push(
            dot(center, y, radius, fill),
            text(center, y, percentLabel, percentSize, p.ui.background, 'middle', 700)
          )
          return
        }
        pushRow(
          8,
          y - step * 0.49,
          w - 16,
          step * 0.98,
          hovered ? p.ui.panel : !opinion && i % 2 ? p.ui.stripe : 'transparent'
        )
        if (views) f.Bar.push({ ...rect(left, y - 5, span, 10, fill, 5), opacity: 0.5 })
        const bar = hovered ? 10 * o.barHoverScale : 10
        if (opinion) f.Bar.push(guide(left + width, y, Math.min(60, w - left - width - 25), 0, fill, false))
        f.Bar.push(
          opinion ? valueBar(left, y, width, bar, fill) : rect(left, y - bar / 2, width, bar, fill, bar / 2)
        )
        f.RowLabel.push(
          text(
            views ? 70 : opinion ? 21 : 31,
            y,
            short(d.name, Math.max(2, Math.floor((views ? left - 185 : left - (opinion ? 26 : 76)) / 14))),
            w < 450 ? 11 : 14,
            opinion ? fill : p.ui.label,
            'start',
            600
          )
        )
        if (views) f.RowLabel.push(text(41, y, String(i + 1), 16, p.ui.muted, 'middle', 700))
        if (opinion) {
          f.Value.push(
            text(left + width + Math.min(12, w * 0.02), y - 13, label, w < 450 ? 11 : 14, fill, 'start', 700)
          )
          f.Percent.push(
            dot(left + width + Math.min(82, w * 0.23), y, Math.min(22, w * 0.06), fill),
            text(
              left + width + Math.min(82, w * 0.23),
              y,
              opinionPercent(percent, o.opinionPercentFormat),
              w < 450 ? 10 : 14,
              p.ui.background,
              'middle',
              700
            )
          )
        } else
          f.Value.push(
            text(left - (views ? 15 : 11), y, label, w < 480 ? 10 : 14, views ? p.ui.muted : fill, 'end', 700)
          )
      })
      offset += list.length * step
    })
    if (canExpand) more(f, rows[0], w, h - 21, o.expanded)
    return f
  })
}
