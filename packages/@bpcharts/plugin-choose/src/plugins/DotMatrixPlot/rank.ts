import { bubbleFactor } from '../../shared/bubble.js'
import { choosePalettes as p } from '@bpcharts/theme-choose'
import { empty } from '../../shared/contextObservables.js'
import type { Frame, Input, Scene } from '../../shared/types.js'
import { dot, format, groups, guide, mark, text, transition } from '../../shared/transition.js'
import { bucket, calendar } from '../TrendPlot/calendar.js'
import type { DotMatrixPlotPluginParams as Params } from './types.js'

/** 依可見區間重新排名。顏色取自系列，不隨名次改變。 */
export function dateRank(input: Input<Params>, previous: Scene): Scene {
  const { width: w, height: h, params: o, rows } = input
  const days = rows
    .map((d) => bucket(d.category, 'day'))
    .filter(Boolean)
    .sort()
  const dates = calendar(days[0] ?? '', days.at(-1) ?? '', 'day')
  const start = o.start ? dates.findIndex((date) => date >= o.start) : 0
  const end = o.end ? dates.findLastIndex((date) => date <= o.end) : dates.length - 1
  if (start < 0 || end < start) return empty(input, 'RankAxis')
  const indices = new Map(dates.map((date, i) => [date, i]))
  const ranking = groups(rows)
    .map((list, index) => {
      const series = list[0].series
      // 依系列順序輪用色票。Encoding 以 color.assign 指定的系列色優先。
      const fill = input.assigned(list[0], p.dateRank[list[0].seriesIndex % p.dateRank.length] ?? p.dateRank[0])
      const points = new Map<number, (typeof list)[number]>()
      for (const d of list) {
        const day = bucket(d.category, 'day')
        const i = indices.get(day)
        if (i == null || i < start || i > end) continue
        points.set(i, {
          ...d,
          category: day,
          id: JSON.stringify([series, day]),
          value: (points.get(i)?.value ?? 0) + d.value
        })
      }
      return { series, fill, points, total: Array.from(points.values()).reduce((total, d) => total + d.value, 0) }
    })
    .filter((s) => !o.hidden.includes(s.series) && s.points.size)
    .sort((a, b) => b.total - a.total)
    .slice(0, o.limit)
  const max = ranking.reduce((v, s) => Array.from(s.points.values()).reduce((n, d) => Math.max(n, d.value), v), 1)
  const left = Math.min(200, w * 0.24),
    right = w - Math.min(80, w * 0.12),
    top = 40,
    bottom = Math.max(top + 1, h - o.footer - 50)
  const step = (bottom - top) / o.limit
  const stride = (right - left) / Math.max(1, end - start)
  const xAt = (i: number) => (end === start ? (left + right) / 2 : left + stride * (i - start))
  const scene = transition(previous, (t, { active }) => {
    const f: Frame = { Dot: [], RankAxis: [guide(left, bottom, right - left, 0, p.ui.body, false)] }
    for (let i = start; i <= end; i += Math.max(1, Math.ceil(80 / stride))) {
      const x = xAt(i)
      f.RankAxis.push(
        guide(x, bottom, 0, 5, p.ui.body, false),
        text(x, bottom + 24, dates[i].slice(5), 12, p.ui.body)
      )
    }
    ranking.forEach(({ series, fill, points }, j) => {
      const y = t('row:' + series, top + j * step, top + j * step)
      for (const [i, d] of points) {
        const x = t('x:' + d.id, xAt(i), xAt(i))
        const r = t('r:' + d.id, bubbleFactor(d.value, max, o.sizeScaleType) * step * 0.625)
        if (r > 0)
          f.Dot.push({
            ...dot(x, y, r, fill),
            opacity: active === d.id ? 1 : 0.78,
            target: mark(
              d,
              { channel: series, date: d.category, rank: j + 1 },
              series + ' · ' + d.category + ' · ' + format(d.value) + ' 則'
            )
          })
      }
    })
    return f
  })
  return Object.assign(
    scene,
    o.footer > 0 ? { viewport: { start, end, count: dates.length, top: 0, bottom, left, right } } : {}
  )
}
