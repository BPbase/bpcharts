import { describe, expect, it } from 'vitest'
import {
  ComparisonPlot,
  topicBarRows,
  betaBarRows,
  SharePlot,
  TrendPlot,
  DotMatrixPlot,
  relationRowHeight,
  RadialRelationPlot,
  TimeWindow,
  ChooseLegend,
  legendLayout,
  StackedLegend,
  RankPanelPlot,
  comparisonPanelHeight,
  mobilePanelHeight,
  opinionPanelHeight,
  ChooseTooltip,
  bucket,
  calendar,
  windowBounds
} from '../index.js'
import { comparisonRows, prepareComparison } from '../plugins/ComparisonPlot/ComparisonPlot.js'
import { defaults as comparisons } from '../plugins/ComparisonPlot/defaults.js'
import { defaults as dots } from '../plugins/DotMatrixPlot/defaults.js'
import { defaults as trend } from '../plugins/TrendPlot/defaults.js'
import { timeSeries, prepareTrend } from '../plugins/TrendPlot/TrendPlot.js'
import { defaults as ranks } from '../plugins/RankPanelPlot/defaults.js'
import { defaults as relations } from '../plugins/RadialRelationPlot/defaults.js'
import { defaults as stacked } from '../plugins/StackedLegend/defaults.js'
import { dotScale, matrix, prepareMatrix } from '../plugins/DotMatrixPlot/DotMatrixPlot.js'
import { clusterPercent, panels } from '../plugins/RankPanelPlot/panels.js'
import { defaults as shares } from '../plugins/SharePlot/defaults.js'
import { emotionRingHeight, prepareShare, ratio } from '../plugins/SharePlot/SharePlot.js'
import { directional } from '../plugins/RadialRelationPlot/influence.js'
import { prepareRadialRelation } from '../plugins/RadialRelationPlot/RadialRelationPlot.js'
import { transition } from '../shared/transition.js'
import type { Datum, Scene } from '../shared/types.js'
function row(id: string, series: string, category: string, value: number, index = 0): Datum {
  return {
    id,
    index,
    series,
    category,
    value,
    seriesIndex: index,
    categoryIndex: index,
    name: category,
    modelType: 'series',
    color: '#ffffff',
    data: {},
    measures: { positive: 40, neutral: 30, negative: 20 }
  }
}
/** 依名稱指定不分方向的連線，模擬 graph 模型的 relation。 */
const links = (map: Record<string, Record<string, number>>) => (a: Datum, b: Datum) =>
  map[a.name]?.[b.name] ?? map[b.name]?.[a.name]
const none = () => undefined
/** radar 的「項目 × 主題」列：series 為項目，category 為主題，主題依第一次出現的順序編號。 */
function radarRows(items: [string, Record<string, number>][]): Datum[] {
  const topics = new Map<string, number>()
  return items.flatMap(([item, scores], i) =>
    Object.entries(scores).map(([topic, value]) => {
      if (!topics.has(topic)) topics.set(topic, topics.size)
      return { ...row(JSON.stringify([item, topic]), item, topic, value, i), name: item, categoryIndex: topics.get(topic)! }
    })
  )
}
const data = [
  row('a', 'A', 'one', 42),
  row('b', 'A', 'two', 55),
  row('c', 'B', 'one', 35, 1),
  row('d', 'B', 'two', 15, 1)
]

const topicEmotionColors = [
  { neutral: '#a5c3ef', positive: '#1357be', negative: '#263147' },
  { neutral: '#dfcac4', positive: '#9a4123', negative: '#463735' }
]

describe('Beta 比較的可選排版', () => {
  const beta = { ...comparisons, palette: 'beta' as const, betaLayout: 'compare' as const }
  const rows = [row('a', '', '山林', 120), row('b', '', '海岸', 25)]
  rows[0].measures = { positive: 55, neutral: 50, negative: 15 }
  rows[1].measures = { positive: 15, neutral: 7, negative: 3 }
  const draw = (params: typeof comparisons, input = rows, width = 1072) =>
    prepareComparison({
      params, width, height: 500, rows: input, mobile: false, reduced: false,
      assigned: (_, fallback) => fallback, redraw: () => {}
    }, () => ({}))({ enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined })
  it('僅 beta 單條、堆疊與分組可以啟用，不改出廠預設', () => {
    expect(comparisons.betaLayout).toBe('auto')
    for (const betaLayout of [undefined, 'auto', 'compare', 'wrong', null]) {
      expect(ComparisonPlot.manifest.validate({ ...beta, betaLayout })).toBe(betaLayout !== 'wrong' && betaLayout !== null)
    }
    for (const extra of [{ palette: 'keyword' }, { palette: 'topic' }, { mode: 'rate' }] as const)
      expect(draw({ ...beta, ...extra })).toEqual(draw({ ...beta, ...extra, betaLayout: 'auto' }))
  })
  it('B01 兩列距離 150，最大值占 95%，刻度與全隱藏前相同，仍區分無資料與零值', () => {
    const chart = draw(beta)
    expect(chart.Bar.map(b => [b.x, b.y])).toEqual([[180, 170], [180, 320]])
    expect(chart.Bar[0].width).toBeCloseTo(733.4)
    expect(chart.ValueAxis.map(t => t.text)).toEqual(['0', '20', '40', '60', '80', '100', '120', '則數'])
    const off = draw({ ...beta, hidden: ['山林', '海岸'] })
    expect(off.Bar).toHaveLength(0)
    expect(off.ValueAxis).toEqual(chart.ValueAxis)
    expect(off.RowLabel.map(s => s.text)).toEqual(['山林', '海岸'])
    expect(off.RowLabel.every(s => !s.target)).toBe(true)
    expect(draw(beta, []).RowLabel).not.toEqual(chart.RowLabel)
    const zero = draw(beta, [row('0', '', '無聲量', 0)])
    expect(zero.ValueAxis.map(t => t.text)).toEqual(['0', '1', '則數'])
    expect(zero.Bar).toHaveLength(0)
  })
  it('B02 堆疊收合，B03 分組留下原位，保留實際對應的正負面值與事件', () => {
    const stack = { ...beta, mode: 'stacked' as const }
    const group = { ...beta, mode: 'grouped' as const }
    const chart = draw(group)
    expect(chart.ValueAxis.map(t => t.text)).toEqual(['0', '20', '40', '則數'])
    expect(chart.GroupedBar[0].target?.payload).toMatchObject({ id: 'a-positive', emotion: 'positive', value: 55 })
    const hidden = ['positive']
    expect(draw({ ...group, hidden }).GroupedBar[0].y).toBe(chart.GroupedBar[1].y)
    const visible = draw({ ...stack, hidden }).StackedBar
    expect(visible[0].x + visible[0].width!).toBeCloseTo(visible[1].x)
    expect(visible.map(b => b.target?.payload.emotion)).toEqual(['negative', 'neutral', 'negative', 'neutral'])
    const none = draw({ ...stack, hidden: ['positive', 'neutral', 'negative'] })
    expect(none.StackedBar).toHaveLength(0)
    expect(none.ValueAxis).toEqual(draw(stack).ValueAxis)
    expect(draw({ ...group, hidden: ['山林'] }).GroupedBar[0].target?.payload).toMatchObject({ topic: '海岸' })
  })
  it('窄卡換行、避開八位數刻度及則數，十個主題不壓到相鄰列', () => {
    const name = '東部沿海自行車道生態旅行乙'
    const titles = Array.from({ length: 10 }, (_, i) => name + i)
    const layout = betaBarRows(288, titles, true)
    expect(layout.height).toBeGreaterThan(500)
    expect(layout.rows.every((r, i) => r.parts.join('') === titles[i] && r.size >= 38)).toBe(true)
    const chart = draw(beta, [row('a', '', name, 12000000)], 288)
    expect(chart.RowLabel.map(s => s.text).join('')).toBe(name)
    expect(chart.Bar[0].target?.payload).toMatchObject({ topic: name, value: 12000000 })
    expect(chart.ValueAxis[0].text).toBe('0')
    expect(chart.ValueAxis.length).toBeGreaterThanOrEqual(3)
    expect(chart.ValueAxis.at(-1)!.y).toBeGreaterThan(chart.ValueAxis[0].y + 16)
  })
  it('只剩一個主題，關閉最後一種情緒時，維持關閉前的刻度及主題', () => {
    const chart = (hidden: string[], previous: Scene = () => ({})) => prepareComparison({
      params: { ...beta, mode: 'grouped', hidden }, rows, width: 1072, height: 500,
      mobile: false, reduced: false, assigned: (_, fallback) => fallback, redraw: () => {}
    }, previous)
    const motion = { enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined }
    const hidden = ['山林', 'positive', 'neutral']
    const last = chart(hidden)
    const labels = last(motion).ValueAxis
    const empty = chart([...hidden, 'negative'], last)(motion)
    expect(empty.ValueAxis).toEqual(labels)
    expect(empty.RowLabel.map(s => s.text)).toEqual(['海岸'])
    expect(empty.GroupedBar).toHaveLength(0)
  })
})

describe('主題名稱和聲量排版', () => {
  const name = '東部沿海自行車道生態旅行乙'
  const high = row('long', '', name, 70370357)
  high.measures = { neutral: 12345678, positive: 23456789, negative: 34567890 }
  const rows = [high, row('low', '', '山林', 31, 1)]
  const draw = (params: typeof comparisons, width = 280, height = 320) =>
    prepareComparison({
      params, width, height, rows, mobile: false, reduced: false,
      assigned: (_, fallback) => fallback, redraw: () => {}
    }, () => ({}))({ enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined })
  const mobile = { ...comparisons, topicLayout: 'mobile' as const }
  it('只讓主題單條和堆疊選用換行配置', () => {
    expect(comparisons.topicLayout).toBe('auto')
    for (const topicLayout of [undefined, 'auto', 'desktop', 'mobile', 'bad', null]) {
      expect(ComparisonPlot.manifest.validate({ ...comparisons, topicLayout })).toBe(topicLayout !== 'bad' && topicLayout !== null)
    }
    for (const extra of [{ palette: 'keyword' }, { palette: 'beta' }, { mode: 'grouped' }, { mode: 'rate' }] as const) {
      expect(draw({ ...mobile, ...extra })).toEqual(draw({ ...comparisons, ...extra }))
    }
  })
  it('C01 手機長名稱完整、末行可點，最大值落在軸末，長刻度錯開', () => {
    const chart = draw(mobile)
    expect(chart.RowLabel.filter(v => v.text).map(v => v.text).join('')).toBe(name + '山林')
    expect(chart.RowLabel[0].height).toBeGreaterThan(50)
    expect(chart.RowLabel[0].target?.payload.id).toBe('row:long')
    expect(chart.Bar[0].x).toBe(120)
    expect(chart.ValueAxis[0].y).not.toBe(chart.ValueAxis[1].y)
    expect(chart.ValueAxis[1].text).toBe('70370357則')
    expect(chart.Value[0].text).toBe('70370357則')
    expect(draw({ ...mobile, topicLayout: 'desktop' }, 660).Bar[0].x).toBe(261)
    expect(draw({ ...mobile, topicLayout: 'desktop' }, 1000).Bar[0].x).toBe(310)
  })
  it('C02 依標題與三段數值分配列高，點擊保留原始主題與情緒', () => {
    const stacked = { ...mobile, mode: 'stacked' as const }
    const large = topicBarRows(280, 'mobile', true, [{ title: name, values: [12345678, 23456789, 34567890] }])
    expect(large.rows[0].size).toBeGreaterThan(35)
    const chart = draw(stacked)
    expect(chart.SegmentLabel.map(v => v.text).join('').replace(/\D/g, '')).toBe('123456782345678934567890304020')
    expect(chart.StackedBar[0].x).toBe(140)
    expect(chart.ValueAxis[3].y - chart.ValueAxis[1].y).toBeGreaterThan(18)
    expect(topicBarRows(660, 'desktop', true, [{ title: name, values: [1] }]).rows[0].parts).toEqual([
      '東部沿海自行車道生態', '旅行乙'
    ])
    expect(chart.StackedBar[1].target?.payload).toMatchObject({ topic: name, emotion: 'positive', value: 23456789 })
    expect(chart.RowLabel.filter(v => v.text).map(v => v.text).join('')).toBe(name + '山林')
    const filtered = draw({ ...stacked, metric: 'negative' }, 660)
    expect(filtered.StackedBar).toHaveLength(2)
    expect(filtered.ValueAxis.map(v => v.text)).toEqual(['0', '17283945則', '34567890則', '總聲量'])
    expect(filtered.SegmentLabel.map(v => v.text)).toEqual(['34567890', '20'])
  })
})

describe('comparisons', () => {
  it('評價色票需提供完整的六位十六進位三色，省略或空陣列保留預設', () => {
    for (const colors of [undefined, [], topicEmotionColors, 'red', [null], [{ positive: '#123456' }],
      [{ ...topicEmotionColors[0], neutral: 'url(#a)' }]]) {
      const valid = colors === undefined || colors === topicEmotionColors || (Array.isArray(colors) && !colors.length)
      expect(ComparisonPlot.manifest.validate({ ...comparisons, topicEmotionColors: colors })).toBe(valid)
      expect(SharePlot.manifest.validate({ ...shares, topicEmotionColors: colors })).toBe(valid)
    }
  })
  it('只讓主題堆疊色點和各段依原始主題索引取色，單一情緒仍用正面色標示主題', () => {
    const params = { ...comparisons, mode: 'stacked' as const }
    const rows = [data[2], data[0], row('e', 'C', 'three', 1, 2)]
    const custom = comparisonRows(rows, { ...params, topicEmotionColors })
    expect(custom[0].color).toBe('#9a4123')
    expect(custom[0].segments.map(s => s.color)).toEqual(['#dfcac4', '#9a4123', '#463735'])
    expect(custom[1].color).toBe('#1357be')
    expect(custom[2]).toEqual(comparisonRows(rows, params)[2])
    const filtered = comparisonRows(rows, { ...params, topicEmotionColors, metric: 'negative' })[0]
    expect(filtered.color).toBe('#9a4123')
    expect(filtered.segments).toMatchObject([{ color: '#463735', value: 20, key: 'c-negative' }])
    for (const options of [{ mode: 'bar' }, { mode: 'grouped' }, { palette: 'beta' }, { palette: 'keyword' }] as const) {
      const original = { ...params, ...options }
      expect(comparisonRows(rows, { ...original, topicEmotionColors })).toEqual(comparisonRows(rows, original))
    }
  })
  it('分組主題可讓隱藏的數值參與比例，其他模式與預設仍依原本計算', () => {
    const options = { ...comparisons, mode: 'grouped' as const, hidden: ['山林'] }
    const fixed = { ...options, groupedScale: 'all' as const }
    expect(comparisons.groupedScale).toBe('visible')
    expect(ComparisonPlot.manifest.validate(fixed)).toBe(true)
    expect(ComparisonPlot.manifest.validate({ ...options, groupedScale: 'fixed' })).toBe(false)
    const high = row('high', '山林', '交通', 80)
    const low = row('low', '海岸', '交通', 70)
    high.measures!.positive = 9
    low.measures!.positive = 4
    const draw = (params: typeof comparisons) => prepareComparison(
      {
        params,
        rows: [high, low],
        width: 660,
        height: 140,
        mobile: false,
        reduced: false,
        assigned: (_, fallback) => fallback,
        redraw: () => {}
      },
      () => ({})
    )({ enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined })
    const before = draw({ ...fixed, hidden: [] })
    const after = draw(fixed)
    expect(after.GroupedBar).toHaveLength(1)
    expect(after.GroupedBar[0].target?.payload.value).toBe(70)
    expect(after.GroupedBar[0].path).toBe(before.GroupedBar[1].path)
    expect(after.ValueAxis.map((s) => s.text)).toEqual(['0', '40', '80則'])
    expect(draw(options).ValueAxis.map((s) => s.text)).toEqual(['0', '35', '70則'])
    expect(draw({ ...fixed, metric: 'positive' }).ValueAxis.at(-1)?.text).toBe('9則')
    expect(draw({ ...options, groupedScale: undefined })).toEqual(draw(options))
    for (const settings of [
      { ...options, mode: 'rate' as const },
      { ...options, palette: 'beta' as const },
      { ...options, palette: 'keyword' as const },
      { ...options, mode: 'stacked' as const }
    ]) expect(draw({ ...settings, groupedScale: 'all' })).toEqual(draw(settings))
  })
  it.each(['grouped', 'rate'] as const)('%s 主題可向上補位並在全數隱藏時保留項目與原刻度', (mode) => {
    const params = { ...comparisons, mode, groupedLayout: 'top' as const, groupedScale: 'all' as const }
    expect(comparisons.groupedLayout).toBe('auto')
    expect(ComparisonPlot.manifest.validate(params)).toBe(true)
    expect(ComparisonPlot.manifest.validate({ ...params, groupedLayout: 'other' })).toBe(false)
    const rows = ['交通', '風景'].flatMap((name) =>
      ['甲', '乙', '丙'].map((s, j) => row(name + s, s, name, 80 - j * 10, j))
    )
    const draw = (options: typeof comparisons, input = rows) => prepareComparison(
      { params: options, rows: input, width: 738, height: 244, mobile: false, reduced: false,
        assigned: (_, fallback) => fallback, redraw: () => {} },
      () => ({})
    )({ enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined })
    expect(draw(params).Value.map((d) => d.y)).toEqual([63, 81, 99, 135, 153, 171])
    const last = draw({ ...params, hidden: ['甲', '乙'] })
    expect(last.Value.map((d) => d.y)).toEqual([63, 123])
    expect(last.GroupedBar[0].target?.payload.id).toBe('交通丙')
    const none = draw({ ...params, hidden: ['甲', '乙', '丙'] })
    expect(none.GroupedBar).toHaveLength(0)
    expect(none.Track).toHaveLength(0)
    expect(none.RowLabel.map((d) => d.target?.payload.id).filter(Boolean)).toEqual(['row:交通', 'row:風景'])
    expect(none.ValueAxis.at(-1)?.text).toBe(mode === 'rate' ? '100%' : '80則')
    expect(comparisonRows([], params)).toEqual([])
    const auto = { ...params, groupedLayout: 'auto' as const, hidden: ['甲', '乙'] }
    expect(draw(auto).Value[0].y).toBe(72)
    expect(draw({ ...auto, groupedLayout: undefined })).toEqual(draw(auto))
    for (const other of [{ palette: 'beta' }, { palette: 'keyword' }, { mode: 'bar' }] as const) {
      expect(draw({ ...auto, ...other, groupedLayout: 'top' })).toEqual(draw({ ...auto, ...other }))
    }
  })
  it('總聲量可讓色點跟隨長條，預設與其他模式保留原色', () => {
    expect(comparisons.barMarkerColors).toBe(false)
    expect(ComparisonPlot.manifest.validate({ ...comparisons, barMarkerColors: true })).toBe(true)
    expect(ComparisonPlot.manifest.validate({ ...comparisons, barMarkerColors: 'true' })).toBe(false)
    const draw = (params: typeof comparisons) => prepareComparison(
      {
        params,
        rows: data.slice(0, 2),
        width: 660,
        height: 140,
        mobile: false,
        reduced: false,
        assigned: (d, fallback) => d.id === 'a' ? '#113355' : fallback,
        redraw: () => {}
      },
      () => ({})
    )({ enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined })
    const initial = draw(comparisons)
    const colored = draw({ ...comparisons, barMarkerColors: true })
    const dots = (f: typeof initial) => f.RowLabel.filter(s => s.radius).map(s => s.fill)
    expect(dots(initial)[0]).not.toBe('#113355')
    expect(dots(colored)).toEqual(['#113355', dots(initial)[1]])
    expect(colored.Bar[0].fill).toBe('#113355')
    expect(colored.Value[0].fill).toBe('#113355')
    expect(colored.Bar).toEqual(initial.Bar)
    expect(draw({ ...comparisons, barMarkerColors: undefined })).toEqual(initial)
    for (const mode of ['stacked', 'grouped', 'rate'] as const)
      expect(draw({ ...comparisons, mode, barMarkerColors: true })).toEqual(draw({ ...comparisons, mode }))
  })
  it('wraps comparison keys and keeps both filter rows inside the reserved height', () => {
    expect(legendLayout(900, 6, false, 'comparison')).toEqual({ columns: 3, slot: 300, height: 145 })
    expect(legendLayout(350, 6, false, 'comparison').height).toBe(190)
    expect(legendLayout(350, 6, true, 'comparison')).toEqual(legendLayout(350, 6, false, 'comparison'))
    expect(legendLayout(230, 6, false, 'comparison').columns).toBe(1)
    expect(legendLayout(310, 4, false, 'filter').height).toBe(121)
    expect(legendLayout(310, 4, true)).toEqual(legendLayout(310, 4, true, 'trend'))
  })
  it('keeps the Beta stack order separate from grouped order and filters both dimensions', () => {
    const o = { ...comparisons, palette: 'beta' as const, mode: 'stacked' as const }
    expect(comparisonRows(data, o)[0].segments.map((d) => d.value)).toEqual([20, 30, 40])
    const filtered = comparisonRows(data, { ...o, mode: 'grouped', hidden: ['one', 'neutral'] })
    expect(filtered.map((d) => d.title)).toEqual(['two', 'two'])
    expect(filtered[0].segments.map((d) => d.value)).toEqual([40, 20])
    expect(comparisonRows(data, { ...o, hidden: ['one', 'two'] })).toEqual([])
  })
  it('preserves percentage inputs and colors when reordering and hiding a group', () => {
    const settings = { ...comparisons, mode: 'rate' as const, sortBy: 'B', order: 'desc' as const }
    const groups = comparisonRows(data, settings)
    expect(groups.map((d) => d.title)).toEqual(['one', 'two'])
    expect(groups[0].segments.map((d) => d.value)).toEqual([42, 35])
    const one = comparisonRows(data, { ...settings, hidden: ['A'] })[0]
    expect(one.segments[0].color).toEqual(groups[0].segments[1].color)
    expect(one.segments[0].value).toBe(35)
    expect(comparisonRows(data, { ...settings, hidden: ['A', 'B'] })).toHaveLength(0)
  })
  it('separates emotional segments and supports empty selection', () => {
    const settings = { ...comparisons, mode: 'stacked' as const }
    expect(comparisonRows(data, settings)[0].segments.map((d) => d.value)).toEqual([30, 40, 20])
    expect(comparisonRows(data, { ...settings, metric: 'positive' })[0].sum).toBe(40)
    expect(comparisonRows(data, { ...settings, hidden: ['positive', 'negative', 'neutral'] })).toHaveLength(0)
  })
  it('uses the supplied denominator, including zero', () => {
    expect(clusterPercent(100, 1000)).toBe(10)
    expect(clusterPercent(1, 3)).toBeCloseTo(33.333)
    expect(clusterPercent(0, 0)).toBe(0)
    expect(ratio(1, 4)).toBe(0.25)
    expect(ratio(3, 0)).toBe(0)
  })
})
describe('calendar, range and relationships', () => {
  it('handles leap days, invalid input and year boundaries without losing a bucket', () => {
    expect(calendar('2024-02-28', '2024-03-01', 'day')).toEqual(['2024-02-28', '2024-02-29', '2024-03-01'])
    expect(bucket('2026-Q4', 'quarter')).toBe('2026-Q4')
    expect(bucket('2026-Q5', 'quarter')).toBe('')
    expect(bucket('2026-1', 'month')).toBe('')
    expect(bucket('2026-02-29', 'day')).toBe('')
    expect(calendar('2026-Q4', '2027-Q1', 'quarter')).toEqual(['2026-Q4', '2027-Q1'])
    expect(calendar('2026-12-31T23', '2027-01-01T00', 'hour')).toHaveLength(2)
    expect(calendar('2026', '2028', 'year')).toEqual(['2026', '2027', '2028'])
    expect(windowBounds(5, 2, -1)).toEqual([2, 4])
    expect(windowBounds(5, 2, 1)).toEqual([2, 2])
  })
  it('aggregates observations by period and preserves missing days', () => {
    const rows = [
      row('a', 'A', '2026-12-30', 40),
      row('b', 'A', '2027-01-01', 23),
      row('c', 'A', '2027-01-02', 20)
    ]
    const daily = timeSeries(rows, trend)
    expect(daily.dates.length).toBe(4)
    expect(daily.series[0].has('2026-12-31')).toBe(false)
    expect(timeSeries(rows, { ...trend, unit: 'month' }).series[0].get('2027-01')?.value).toBe(43)
    expect(timeSeries(rows, { ...trend, start: '2027-01-01' }).dates.length).toBe(2)
    expect(timeSeries(rows, { ...trend, hidden: ['A'] }).dates).toHaveLength(0)
    expect(matrix(rows, { ...dots, unit: 'month', period: '2027' }).sets[0].points.get('2027-01')?.value).toBe(43)
  })
  it('matches only visible items and reports none for all-zero rows', () => {
    const rows = [row('a', 'A', 'one', 30), row('b', 'A', 'two', 80), row('c', 'B', 'one', 0.3)]
    const settings = { ...dots, mode: 'relation' as const }
    const { sets } = matrix(rows, settings)
    expect(sets[0].best?.category).toBe('two')
    expect(sets[1].best).toBeUndefined()
    expect(sets[1].points.get('one')?.value).toBe(0)
    expect(matrix(rows, { ...settings, hidden: ['two'] }).sets[0].best?.category).toBe('one')
    const all = matrix(rows, { ...settings, hidden: ['two'], bestScope: 'all' })
    expect(all.columns).toEqual(['one'])
    expect(all.sets[0].best?.category).toBe('two')
  })
  it.each([298, 477])('places influence labels at the original spoke values at width %i', (width) => {
    const scene = prepareRadialRelation(
      {
        width,
        height: 550,
        mobile: width < 390,
        rows: data,
        params: relations,
        reduced: false,
        redraw: () => {},
        assigned: (_, fallback) => fallback,
        relation: none
      },
      () => ({})
    )
    const frame = scene({ enter: 1, hover: 0, pulse: 0, reduced: false })
    const axis = Math.PI * 0.3
    const radius = Math.min(width * 0.396, 189)
    const levels = { 高: 0.75, 中: 0.375, 低: 0.125, 相關度: -0.2 }
    for (const [name, level] of Object.entries(levels)) {
      const tick = frame.RelationLabel.find((shape) => shape.text === name)!
      const distance = radius * (1 - level / 1.3)
      expect(tick.x - (level < 0 ? 0 : tick.font! / 2)).toBeCloseTo(width / 2 + Math.cos(axis) * distance)
      expect(tick.y + tick.font! * 0.4).toBeCloseTo(275 + Math.sin(axis) * distance)
    }
  })
  it('calculates both directions using the correct count', () => {
    const a = row('a', 'A', 'a', 80),
      b = row('b', 'B', 'b', 40)
    const relation = links({ a: { b: 20 } })
    expect(directional(relation, a, b)).toEqual({ value: 20, ratio: 0.25, reverseRatio: 0.5 })
    // 共現不分方向，反向讀取同一條連線。
    expect(directional(relation, b, a)).toEqual({ value: 20, ratio: 0.5, reverseRatio: 0.25 })
    expect(directional(none, a, b).value).toBe(0)
  })
})
describe('reusable animation and control contract', () => {
  it('retargets the last visible value by stable id including a reversal to zero', () => {
    const draw = (old: Scene, dest: number) =>
      transition(old, (t) => ({ Bar: [{ fill: 'red', x: t('a', dest), y: 0 }] }))
    const at = (scene: Scene, enter: number) =>
      scene({ enter, active: undefined, hover: 0, pulse: 0, reduced: false }).Bar[0].x
    const initial = draw(() => ({}), 100)
    const interrupted = at(initial, 0.4)
    const next = draw(initial, 0)
    expect(at(next, 0)).toBe(interrupted)
    expect(at(next, 0.5)).toBeLessThan(interrupted)
    expect(at(next, 1)).toBe(0)
    expect(
      at(
        draw(() => ({}), 100),
        0
      )
    ).toBe(0)
  })
  it('publishes valid defaults and independent controls', () => {
    for (const Ctor of [
      ComparisonPlot,
      SharePlot,
      TrendPlot,
      DotMatrixPlot,
      RadialRelationPlot,
      TimeWindow,
      ChooseLegend,
      StackedLegend,
      ChooseTooltip
    ]) {
      const a = new Ctor(),
        b = new Ctor()
      expect(Ctor.manifest.validate(a.getParams() as never)).toBe(true)
      const layers = a.getShownLayerNames()
      expect(layers.length).toBeGreaterThan(0)
      a.hide(layers[0] as never)
      expect(b.getShownLayerNames().length).toBe(layers.length)
      a.destroy()
      b.destroy()
    }
    expect(ComparisonPlot.manifest.validate({ ...comparisons, barHeight: -1 })).toBe(false)
    expect(ComparisonPlot.manifest.validate({ ...comparisons, barHoverScale: 0.8 })).toBe(false)
    expect(RankPanelPlot.manifest.validate({ ...ranks, barHoverScale: 1.4 })).toBe(true)
    expect(RankPanelPlot.manifest.validate({ ...ranks, authorIcons: ['not a path'] })).toBe(false)
    expect(RadialRelationPlot.manifest.validate({ ...relations, showRelationPercent: false })).toBe(true)
    expect(StackedLegend.manifest.validate({ ...stacked, right: -1 })).toBe(false)
    expect(DotMatrixPlot.manifest.validate({ ...dots, limit: 0 })).toBe(false)
  })
})

describe('Choose visual details', () => {
  it('keeps new opinion rows at the same height while their values grow from the left', () => {
    const rows = Array.from({ length: 10 }, (_, i) => row('r' + i, 'topic', 'cluster' + i, 100 - i))
    const render = (expanded: boolean, height: number, prev: Scene) =>
      panels(
        {
          width: 980,
          height,
          rows,
          params: { ...ranks, variant: 'opinion', total: 1000, expanded },
          mobile: false,
          reduced: false,
          redraw: () => {},
          assigned: (_, color) => color
        },
        prev
      )
    const at = (scene: Scene, enter: number) =>
      scene({ enter, active: undefined, hover: 0, pulse: 0, reduced: false })
    const collapsed = render(false, 480, () => ({}))
    const original = at(collapsed, 1)
    const expanded = render(true, 890, collapsed)
    const frames = [0, 0.25, 1].map((time) => at(expanded, time))
    for (const frame of frames) {
      expect(frame.RowLabel.slice(0, 5).map((v) => v.y)).toEqual(original.RowLabel.map((v) => v.y))
      expect(frame.RowLabel[9].y).toBe(779)
      expect(frame.Bar.at(-1)!.y).toBe(774)
      expect(frame.Bar.at(-1)!.x).toBe(166)
    }
    const positions = frames.map((frame) => frame.Value[9].x)
    expect(positions[0]).toBeLessThan(positions[1])
    expect(positions[1]).toBeLessThan(positions[2])
  })
  it('keeps counts and percentages distinct for channel, cluster and opinion rows', () => {
    const d = row('id', 'Travel', 'Food', 92)
    d.measures = { ...d.measures, 占比: 23 }
    const payload = (variant: 'channels' | 'views' | 'opinion', total: number) => {
      const scene = panels(
        {
          rows: [d],
          width: 650,
          height: 310,
          params: { ...ranks, variant, total },
          mobile: false,
          reduced: false,
          redraw: () => {},
          assigned: (_, color) => color
        },
        () => ({})
      )
      return scene({ enter: 1, active: undefined, hover: 0, pulse: 0, reduced: false }).Bar[0].target!.payload
    }
    for (const total of [0, 1000]) {
      const channel = payload('channels', total)
      expect(channel).toMatchObject({ topic: 'Travel', channel: 'Food', value: 92 })
      expect(channel).not.toHaveProperty('percent')
    }
    expect(payload('views', 1000).percent).toBe(23)
    expect(payload('opinion', 1000).percent).toBeCloseTo(9.2)
  })
  it('samples the calendar scale at interval ends without inverted intervals', () => {
    expect(dotScale(72).map((v) => v.label)).toEqual(['1–18 則', '19–36 則', '37–54 則', '55 則'])
    expect(dotScale(72).map((v) => v.r)).toEqual([5.5, 11 * Math.sqrt(0.5), 11 * Math.sqrt(0.75), 11])
    expect(dotScale(72, 'radius').map((v) => v.r)).toEqual([2.75, 5.5, 8.25, 11])
    expect(dotScale(2).map((v) => v.label)).toEqual(['1 則', '2 則'])
  })
  it.each(['views', 'opinion', 'channels'] as const)('centers opt-in hover thickness for %s bars', (variant) => {
    for (const scale of [ranks.barHoverScale, 1.4]) {
      const plot = panels(
        {
          rows: [row('id', 'Series', 'Category', 90)],
          width: 650,
          height: 310,
          params: { ...ranks, variant, total: 100, barHoverScale: scale },
          mobile: false,
          reduced: false,
          redraw: () => {},
          assigned: (_, color) => color
        },
        () => ({})
      )
      const bar = (active?: string) => plot({ enter: 1, hover: 1, pulse: 1, reduced: false, active }).Bar.at(-1)!
      const a = bar(),
        b = bar('id')
      if (variant === 'opinion') {
        expect(a.path).toContain('V5')
        expect(b.path).toContain('V' + 5 * scale)
        expect(b.y + 5 * scale).toBe(a.y + 5)
        return
      }
      expect(a.height).toBe(10)
      expect(b.height).toBe(10 * scale)
      expect(b.width).toBe(a.width)
      expect(b.y + b.height! / 2).toBe(a.y + a.height! / 2)
    }
  })
  it('uses category labels, replaceable axis icons, rounded top and matching segment colors', () => {
    const d = row('id', 'Reporter', 'Category', 90)
    d.name = 'Other'
    const plot = panels(
      {
        rows: [d],
        width: 480,
        height: 340,
        params: { ...ranks, variant: 'author', authorIcons: ['M1 1H2V2Z'] },
        mobile: false,
        reduced: false,
        redraw: () => {},
        assigned: (_, fallback) => fallback
      },
      () => ({})
    )
    const motion = { enter: 1, hover: 1, pulse: 1, reduced: false, active: undefined }
    const frame = plot(motion)
    expect(frame.Header.some((v) => v.path === 'M1 1H2V2Z')).toBe(true)
    expect(frame.Header.some((v) => v.dash)).toBe(true)
    expect(frame.RowLabel.filter((v) => v.text).map((v) => v.text)).toEqual(['Category'])
    expect(frame.SegmentBar.map((v) => !!v.path)).toEqual([false, false, true])
    expect(frame.SegmentBar.map((v) => v.fill)).toEqual(frame.Value.slice(0, 3).map((v) => v.fill))
    expect(plot({ ...motion, active: 'id-positive' }).SegmentBar.map((v) => v.path)).toEqual(
      frame.SegmentBar.map((v) => v.path)
    )
  })
})

describe('Choose trend viewport', () => {
  const days = ['2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13']
  const rows = days.map((day, i) => row('p' + i, 'all', day, 60 + 2 * i))
  const render = (prev: Scene, start = '', end = '', data = rows, params: typeof trend = trend, width = 904, height = 500) =>
    prepareTrend(
      {
        width,
        height,
        mobile: false,
        rows: data,
        params: { ...params, start, end },
        reduced: false,
        redraw: () => {},
        assigned: (_, fallback) => fallback
      },
      prev
    )
  const at = (scene: Scene, enter: number, active?: string) =>
    scene({ enter, active, hover: 0, pulse: 0, reduced: false })
  it('選用日曆刻度會對齊閏年月初，保留整年資料和滑入日', () => {
    const data = calendar('2024-01-01', '2024-12-31', 'day').map((day, i) => row(String(i), 'all', day, i === 275 ? 12003 : i))
    const params = { ...trend, calendarAxis: true }
    expect(TrendPlot.manifest.validate(params)).toBe(true)
    expect(TrendPlot.manifest.validate({ ...trend, calendarAxis: 'yes' })).toBe(false)
    const scene = render(() => ({}), '', '', data, params)
    const frame = at(scene, 1)
    const labels = (f: typeof frame) => f.TimeAxis.flatMap((s) => s.text ? [s.text] : [])
    expect(labels(frame)).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0') + '-01'))
    expect(frame.Point).toHaveLength(366)
    expect(frame.Point[275].target!.payload).toMatchObject({ date: '2024-10-02', value: 12003 })
    expect(labels(at(scene, 1, frame.Point[275].target!.datum.id))).toContain('10-02')
    expect(labels(at(render(() => ({}), '', '', data), 1))[1]).toBe('02-07')
    const zoomed = render(() => ({}), '2024-02-28', '2024-03-01', data, params)
    expect(labels(at(zoomed, 1))).toEqual(['02-28', '02-29', '03-01'])
  })
  it('窄卡保留完整數字與繪圖區，一個時段也有標示', () => {
    const data = [row('a', 'all', '2024-01-01', 12345678)]
    const scene = render(() => ({}), '', '', data, { ...trend, calendarAxis: true }, 184)
    const frame = at(scene, 1)
    expect(frame.TimeAxis.filter((s) => s.text).map((s) => s.text)).toEqual(['01-01'])
    const tick = frame.ValueAxis.find((s) => s.text === '12000000')!
    expect(tick.x).toBeGreaterThanOrEqual(8 * 12)
    expect(frame.Grid[0].width).toBeGreaterThan(20)
    expect(frame.Point[0].target!.payload.value).toBe(12345678)
  })
  it('可見範圍比資料長時只補刻度，預設仍截在資料末端', () => {
    const data = rows.slice(0, 2)
    const params = { ...trend, extendDomain: true, timeAxisHit: true }
    expect(TrendPlot.manifest.validate(params)).toBe(true)
    expect(TrendPlot.manifest.validate({ ...params, extendDomain: 'yes' })).toBe(false)
    const draw = (extendDomain: boolean) =>
      at(render(() => ({}), days[0], days[3], data, { ...params, extendDomain }), 1)
    const frame = draw(true)
    expect(draw(false).TimeAxis.filter((s) => s.target)).toHaveLength(2)
    expect(frame.TimeAxis.flatMap((s) => s.target ? [s.target.payload.date] : [])).toEqual(days)
    expect(frame.Point.map((s) => s.target!.payload.date)).toEqual(days.slice(0, 2))
    expect(frame.Point[1].target!.payload.trend!.x).toBeCloseTo(50 + 814 / 3)
    expect(frame.TimeAxis.at(-1)!.target!.payload.trend!.rows[0].value).toBeUndefined()
  })
  it('各線標示可見期間第一個峰值，數字避開同點，事件仍指向原資料', () => {
    const data = ['山林', '海岸'].flatMap((key) =>
      [99, 0, 8, 8].map((n, i) => row(key + i, key, days[i], n))
    )
    const params = { ...trend, showPeaks: true }
    expect(TrendPlot.manifest.validate(params)).toBe(true)
    expect(TrendPlot.manifest.validate({ ...params, showPeaks: 1 })).toBe(false)
    const draw = (options: typeof trend) => at(render(() => ({}), days[1], days[3], data, options), 1)
    expect(draw(trend).Guide).toEqual([])
    const frame = draw(params)
    const labels = frame.Guide.filter((s) => s.text)
    expect(labels.map((s) => s.text)).toEqual(['8', '8'])
    expect(Math.abs(labels[0].y - labels[1].y)).toBeGreaterThanOrEqual(16)
    expect(frame.Guide.filter((s) => s.radius)).toHaveLength(2)
    for (const label of labels) {
      const point = frame.Point.find((p) => p.target!.payload.id === label.target!.payload.id)!
      expect(label.target!.payload).toEqual(point.target!.payload)
      expect(label.target!.payload.date).toBe(days[2])
    }
    expect(draw({ ...params, hidden: ['山林'] }).Guide.filter((s) => s.text)).toHaveLength(1)
  })
  it('手機十二條線同時達到峰值時，連續使用圓點下方可用的空間', () => {
    const data = Array.from({ length: 12 }, (_, i) => row(String(i), '主題' + i, days[1], 90))
    const scene = render(() => ({}), days[0], days[3], data, { ...trend, extendDomain: true, showPeaks: true }, 194, 320)
    const labels = at(scene, 1).Guide.filter((s) => s.text).sort((a, b) => a.y - b.y)
    expect(labels).toHaveLength(12)
    expect(new Set(labels.map((s) => s.target!.payload.series)).size).toBe(12)
    for (const [i, label] of labels.entries()) {
      expect(label.y).toBeGreaterThanOrEqual(10)
      expect(label.y).toBeLessThanOrEqual(260)
      if (i) expect(label.y - labels[i - 1].y).toBeGreaterThanOrEqual(17)
    }
  })
  it('時間刻度預設不接收事件，啟用時與可見刻度一一對應，資料點不變', () => {
    const before = at(render(() => ({})), 1)
    expect(before.TimeAxis.some((s) => s.target)).toBe(false)
    const params = { ...trend, timeAxisHit: true }
    expect(TrendPlot.manifest.validate(params)).toBe(true)
    expect(TrendPlot.manifest.validate({ ...trend, timeAxisHit: 'yes' })).toBe(false)
    const frame = at(render(() => ({}), '', '', rows, params), 1)
    expect(frame.Point).toEqual(before.Point)
    expect(frame.TimeAxis.filter((s) => !s.target)).toEqual(before.TimeAxis)
    const targets = frame.TimeAxis.filter((s) => s.target)
    expect(targets.map((s) => s.target!.payload.date)).toEqual(days)
    expect(targets.every((s) => s.y > frame.Point[0].y + frame.Point[0].height!)).toBe(true)
    expect(targets[0].target!.payload).toMatchObject({ id: 'time-axis:' + days[0], date: days[0] })
    expect(targets[0].target!.payload.series).toBeUndefined()
    const zoomed = at(render(() => ({}), days[1], days[1], rows, params), 1)
    expect(zoomed.TimeAxis.filter((s) => s.target).map((s) => s.target!.payload.date)).toEqual([days[1]])
  })
  it('小時顯示保留完整日期及零時，動態刻度接收焦點後仍可操作', () => {
    const hours = calendar('2024-02-29T00', '2024-02-29T23', 'hour')
    const data = hours.map((h) => row(h, 'all', h, 2))
    const scene = render(() => ({}), '', '', data, { ...trend, unit: 'hour', timeAxisHit: true })
    const frame = at(scene, 1)
    const ticks = frame.TimeAxis.filter((s) => s.target)
    expect(ticks[0].target!.label).toContain(hours[0])
    expect(ticks.length).toBeLessThan(hours.length)
    expect(ticks.length).toBe(frame.TimeAxis.filter((s) => s.text).length)
    const hover = at(scene, 1, frame.Point[1].target!.datum.id)
    const id = 'time-axis:' + hours[1]
    expect(hover.TimeAxis.some((s) => s.target?.datum.id === id)).toBe(true)
    expect(at(scene, 1, id).TimeAxis.some((s) => s.target?.datum.id === id)).toBe(true)
  })
  it('preserves the curve and last drawn frame when a date zoom reverses', () => {
    const initial = render(() => ({}))
    const full = at(initial, 1)
    const zoom = render(initial, days[1], days[2])
    expect(at(zoom, 0).Line[0].path).toBe(full.Line[0].path)
    const mid = at(zoom, 0.4)
    expect(mid.Line[0].clip).toEqual({ x: 50, y: 40, width: 814, height: 410 })
    expect(mid.Line[0].path).toMatch(/^M-/)
    expect(mid.Line[0].path?.split('C')).toHaveLength(4)
    expect(mid.Point).toHaveLength(2)
    const reverse = render(zoom)
    expect(at(reverse, 0).Line[0].path).toBe(mid.Line[0].path)
    expect(at(reverse, 1).Line[0].path).toBe(full.Line[0].path)
  })
  it('snaps across the whole column, preserves missing values and marks incomplete observations', () => {
    const extra = row('x', 'positive', days[1], 40)
    const scene = render(() => ({}), '', '', [...rows, extra], { ...trend, incompleteCategories: [days[1]] })
    const { Point } = at(scene, 1)
    const first = Point[0].target!.payload.trend!
    expect(first.rows.map((d) => d.value)).toEqual([60, undefined])
    expect(first.x).toBe(50)
    expect(Point[0].height).toBe(410)
    const next = Point[1].target!
    expect(next.payload.trend?.incomplete).toBe(true)
    const guide = at(scene, 1, next.datum.id).Guide
    expect(guide.map((d) => d.radius)).toEqual([undefined, 4, 4])
    expect(guide[2].fill).toBe('#fff')
  })
})

describe('Choose bubble scales and single-category influence', () => {
  const motion = { enter: 1, hover: 1, pulse: 1, reduced: false, active: undefined }
  const view = {
    width: 488,
    height: 580,
    mobile: false,
    reduced: false,
    redraw: () => {},
    assigned: (_: Datum, color: string) => color,
    relation: (a: Datum, b: Datum) => links(relationMap)(a, b)
  }
  const empty: Scene = () => ({})
  const relationMap: Record<string, Record<string, number>> = {}
  // graph 節點：category 為關鍵字類別，連線另以 relation 提供。
  const person = (name: string, value: number, relation: Record<string, number> = {}) => {
    if (Object.keys(relation).length) relationMap[name] = relation
    return { ...row(name, '', 'people', value), name }
  }
  const linear = { ...relations, mode: 'linear' as const, category: 'people', center: '旅行', total: 1000 }
  it('defaults to area, validates the switch and uses actual values within each former band', () => {
    expect(relations.sizeScaleType).toBe('area')
    expect(dots.sizeScaleType).toBe('area')
    expect(RadialRelationPlot.manifest.validate({ ...relations, sizeScaleType: 'invalid' } as never)).toBe(false)
    expect(DotMatrixPlot.manifest.validate({ ...dots, sizeScaleType: 'invalid' } as never)).toBe(false)
    for (const sizeScaleType of ['area', 'radius'] as const) {
      const expected = sizeScaleType === 'area' ? 2 : 4
      for (const mode of ['calendar', 'relation', 'rank'] as const) {
        const rows = [
          row('a', 'channel', '2026-12-01', 100),
          row('b', 'channel', '2026-12-02', 16),
          row('c', 'channel', '2026-12-03', 4)
        ]
        const scene = prepareMatrix({ ...view, rows, params: { ...dots, mode, sizeScaleType } }, empty)
        const points = scene(motion).Dot
        expect(points[1].radius! / points[2].radius!).toBeCloseTo(expected)
      }
      for (const mode of ['orbit', 'linear'] as const) {
        const scene = prepareRadialRelation(
          { ...view, rows: [person('a', 80), person('b', 20)], params: { ...linear, mode, sizeScaleType } },
          empty
        )
        const points = scene(motion)[mode === 'orbit' ? 'Node' : 'LinearNode']
        expect(points[0].radius! / points[1].radius!).toBeCloseTo(expected)
      }
    }
  })
  it('separates the query share from directional link thresholds, including the diagonal count', () => {
    const rows = [
      person('b', 70),
      person('a', 254, { a: 80, b: 20, c: 40, d: 60, e: 19 }),
      person('c', 60),
      person('d', 60),
      person('e', 30)
    ]
    const scene = prepareRadialRelation({ ...view, rows, params: linear }, empty)
    const f = scene({ ...motion, active: 'a' })
    expect(f.LinearNode.map((n) => n.y)).toEqual([75.4, 128.4, 181.4, 234.4, 287.4])
    expect(f.LinearNode.every((n) => n.x === 244)).toBe(true)
    expect(f.LinearNode[0].target?.payload).toMatchObject({
      id: 'a',
      value: 254,
      ratio: 0.254,
      displayValue: '25.4%'
    })
    expect(f.Index[0].anchor).toBe('end')
    expect(f.Index[1].anchor).toBe('start')
    // a 依自身對角線次數 80 連出三條；共現不分方向，其他詞再以各自聲量為分母連回 a。
    expect(f.ArcLink.map((n) => n.line)).toEqual([1, 5, 10, 1, 5, 10, 5])
    expect(f.Glow).toHaveLength(2)
    expect(f.LinearNode[1].opacity).toBe(1)
    expect(f.Index.at(-1)?.opacity).toBeCloseTo(0.2)
    expect(f.RelationLabel.map((n) => n.text).join('')).toContain('相關度旅行人物')
    // b 只與 a 相連，a 保持清楚，其他詞淡出。
    const fromB = scene({ ...motion, active: 'b' }).LinearNode
    expect(fromB[0].opacity).toBe(1)
    expect(fromB[2].opacity).toBeCloseTo(0.2)
  })
  it('filters before ranking, fits ten rows, and retargets interrupted motion by ID', () => {
    const rows = Array.from({ length: 12 }, (_, i) => person('term' + i, i))
    const render = (prev: Scene, value: number, total = 100) =>
      prepareRadialRelation(
        {
          ...view,
          width: 280,
          height: 390,
          rows: [row('other', 'A', 'other', 1000), ...rows, person('a', value)],
          params: { ...linear, total }
        },
        prev
      )
    const first = render(empty, 20)
    const nodes = first(motion).LinearNode
    expect(nodes).toHaveLength(10)
    expect(nodes[0].target?.payload.id).toBe('a')
    expect(nodes[9].y + nodes[9].radius!).toBeLessThan(390)
    const second = render(first, 5)
    const position = (scene: Scene, enter: number) =>
      scene({ ...motion, enter }).LinearNode.find((n) => n.target?.payload.id === 'a')!
    const middle = position(second, 0.3)
    const next = render(second, 25)
    expect(position(next, 0).y).toBe(middle.y)
    expect(position(next, 0).radius).toBe(middle.radius)
    expect(position(next, 1).radius).toBeGreaterThan(middle.radius!)
    const zero = prepareRadialRelation(
      { ...view, rows: [person('z', 0)], params: { ...linear, total: 0 } },
      empty
    )(motion)
    expect(zero.LinearNode[0].radius).toBe(0)
    expect(zero.Index[1].text).toBe('—')
  })
})

describe('比較項目手機排版', () => {
  const motion = { enter: 1, hover: 0, pulse: 0, active: undefined, reduced: false }
  const base = {
    width: 350,
    height: 638,
    mobile: true,
    rows: data,
    reduced: false,
    redraw: () => {},
    assigned: (_: Datum, fallback: string) => fallback,
    relation: none
  }
  const items = radarRows(['交通', '住宿'].map((name) => [name, { 山林: 38, 海岸: 12 }]))
  const relation = { ...dots, mode: 'relation' as const }
  const radar = { ...relations, mode: 'radar' as const }
  const stacked = { itemLayout: 'stacked' as const }
  const colors = ['#1357be', '#9a4123']
  const wrap = { itemLabels: 'wrap' as const }
  const title = '東部沿海自行車步道甲'
  it('三種項目標籤預設維持單行，其他模式不受換行影響', () => {
    expect([comparisons.itemLabels, dots.itemLabels, relations.itemLabels]).toEqual(['auto', 'auto', 'auto'])
    for (const itemLabels of [undefined, 'auto', 'wrap', 'force', null, 1]) {
      const valid = itemLabels === undefined || itemLabels === 'auto' || itemLabels === 'wrap'
      expect(ComparisonPlot.manifest.validate({ ...comparisons, itemLabels })).toBe(valid)
      expect(DotMatrixPlot.manifest.validate({ ...relation, itemLabels })).toBe(valid)
      expect(RadialRelationPlot.manifest.validate({ ...radar, itemLabels })).toBe(valid)
    }
    for (const options of [comparisons, { ...comparisons, mode: 'grouped' as const, palette: 'beta' as const }]) {
      const draw = (params: typeof comparisons) => prepareComparison({ ...base, params }, () => ({}))(motion)
      expect(draw(options)).toEqual(draw({ ...options, ...wrap }))
    }
    const calendar = (params: typeof dots) => prepareMatrix({ ...base, params }, () => ({}))(motion)
    expect(calendar(dots)).toEqual(calendar({ ...dots, ...wrap }))
    const orbit = (params: typeof relations) => prepareRadialRelation({ ...base, params }, () => ({}))(motion)
    expect(orbit(relations)).toEqual(orbit({ ...relations, ...wrap }))
  })
  it.each(['grouped', 'rate'] as const)('%s 項目可逐列換行，末行可點且保留長數值與刻度空間', (mode) => {
    const rows = [row('a', '山林', title, mode === 'rate' ? 99.99 : 12345600), row('b', '山林', '交通', 12)]
    const draw = (width: number, options: Partial<typeof comparisons>) =>
      prepareComparison({ ...base, rows, width, params: { ...comparisons, mode, ...options } }, () => ({}))(motion)
    expect(draw(738, {}).RowLabel[1].text).toContain('…')
    const wide = draw(738, { ...wrap, groupedLayout: 'top' })
    expect(wide.RowLabel.slice(1, 3).map((s) => s.text).join('')).toBe(title)
    expect(wide.RowLabel[0].target?.payload.item).toBe(title)
    expect(wide.RowLabel[0].y + wide.RowLabel[0].height!).toBeGreaterThan(wide.RowLabel[2].y)
    expect(wide.Value.map((s) => s.y)).toEqual([63, 143])
    expect(draw(330, wrap).RowLabel.slice(1, 3).map((s) => s.text)).toEqual(['東部沿海自行', '車步道甲'])
    const narrow = draw(280, wrap)
    expect(narrow.Value[0].x).toBeGreaterThan(narrow.ValueAxis.at(-1)!.x)
    expect(narrow.ValueAxis.at(-1)?.text).toBe(mode === 'rate' ? '100%' : '12,345,600則')
    expect(narrow.RowLabel.filter((s) => s.text).map((s) => s.text).join('')).toBe(title + '交通')
  })
  it('手機直排仍用原本的文字欄寬，十字項目在兩張圖都保留第二行', () => {
    const rows = [row('a', title, '山林', 60)]
    const matrixParams = { ...relation, ...stacked, ...wrap }
    const matrix = prepareMatrix({ ...base, rows, params: matrixParams }, () => ({}))(motion)
    expect(matrix.RowLabel.map((s) => s.text).filter(Boolean)).toEqual(['東部沿海自行', '車步道甲'])
    const params = { ...radar, ...stacked, ...wrap }
    const long = radarRows([title, title.slice(0, -1) + '乙'].map((name) => [name, { 山林: 38, 海岸: 12 }]))
    const frame = prepareRadialRelation({ ...base, rows: long, params }, () => ({}))(motion)
    const [a, b] = frame.SideList.filter((s) => s.target)
    expect(b.y - a.y).toBe(60)
    expect(a.width).toBe(150)
  })
  it.each([738, 520, 280])('相關性在 %ipx 保留兩欄的完整名稱、命中區及圓點順序', (width) => {
    const topic = '中部山區森林遊樂園第二停車場入口管理站'
    const rows = [row('a', title, topic, 100), row('b', '海岸', topic, 70)]
    const params = { ...relation, ...wrap, ...(width < 400 ? stacked : {}) }
    const frame = prepareMatrix({ ...base, rows, width, height: 900, params }, () => ({}))(motion)
    expect(frame.RowLabel.map((s) => s.text).join('')).toBe(title + '海岸')
    expect(frame.BestMatch.map((s) => s.text).join('')).toBe(topic.repeat(2))
    expect(frame.BestMatch[0].target?.payload.topic).toBe(topic)
    expect(frame.BestMatch[0].height).toBeGreaterThan(22)
    expect(frame.Dot[0].y).toBeLessThan(frame.Dot[1].y)
    if (width === 738) expect(frame.Dot[1].y - frame.Dot[0].y).toBe(66)
  })
  it.each([738, 520, 280])('雷達清單在 %ipx 續行仍屬同一編號，與下一列分開', (width) => {
    // 項目以 series 辨識，兩個長名稱只差最後一字。
    const names = [title.repeat(2), title + title.slice(0, -1) + '乙']
    const rows = radarRows(names.map((name) => [name, { 山林: 38, 海岸: 12 }]))
    const params = { ...radar, ...wrap, ...(width < 400 ? stacked : {}) }
    const { SideList } = prepareRadialRelation({ ...base, rows, width, params }, () => ({}))(motion)
    expect(SideList.map((s) => s.text).join('')).toBe('1' + names[0] + '2' + names[1])
    const [a, b] = SideList.filter((s) => s.target)
    expect(a.height).toBeGreaterThan(26)
    expect(a.target?.payload.id).toBe(names[0])
    expect(a.x).toBe(SideList[3].x)
    expect(a.x >= b.x + b.width! || a.y + a.height! < b.y).toBe(true)
  })
  it('比較卡以繪圖寬度定位圖例、標題和分級點列，隱藏主題仍保留列高和最佳主題', () => {
    const params = { ...relation, ...wrap, relationLayout: 'compare' as const, bestScope: 'all' as const }
    expect(DotMatrixPlot.manifest.validate(params)).toBe(true)
    const rows = [1, 25.8, 26, 50, 51, 75.7, 76, 100, 0, 0].map((v, i) =>
      row(String(i), '項目' + Math.floor(i / 2), i % 2 ? '海岸' : '山林', v)
    )
    const draw = (width: number, options: typeof dots = params) =>
      prepareMatrix({ ...base, width, rows, params: options }, () => ({}))(motion)
    for (const [width, start, x, gap, first] of [[980, 573, 584, 41, 122], [640, 144, 464.5, 22, 139]]) {
      const frame = draw(width)
      expect(frame.TimeHeader[0]).toMatchObject({ x: start, y: 0, width: 352 })
      expect(frame.ColumnHeader[0]).toMatchObject({ x: 137, y: first - 38 })
      expect(frame.RowLabel[0]).toMatchObject({ x: 42, y: first - 23, width: 95, height: 44 })
      expect(frame.BestMatch[0]).toMatchObject({ x: 137, y: first - 23, width: 172, height: 44 })
      expect(frame.Dot.map((s) => s.radius)).toEqual([4, 4, 6, 6, 9, 9, 11, 11])
      expect(frame.Dot[0]).toMatchObject({ x, y: first })
      expect(frame.Dot[1].x).toBe(x + gap)
      expect(frame.Dot[2].x).toBe(x + 1)
      expect(frame.Grid[0].path).toBe(width === 980 ? 'M0 0l440 0' : 'M0 0l273 0')
      expect(frame.Dot.at(-1)?.y).toBe(first + 132)
      expect(frame.Grid[1]).toMatchObject({ x: 15, y: first + 21, width: width - 30, height: 44 })
      const off = draw(width, { ...params, hidden: ['山林', '海岸'] })
      expect(off.Dot).toEqual([])
      expect(off.BestMatch).toEqual(frame.BestMatch)
      expect(off.RowLabel).toEqual(frame.RowLabel)
    }
    expect(draw(640, { ...dots, relationLayout: 'compare' })).toEqual(draw(640, dots))
  })
  it('比較卡換行後的文字命中區、點列和下一項保持對齊，手機十個主題保留四種直徑', () => {
    const params = { ...relation, ...wrap, relationLayout: 'compare' as const }
    const rows = [row('a', title, '海岸', 1), row('b', '六字項目名稱', '海岸', 100)]
    const frame = prepareMatrix({ ...base, width: 640, rows, params }, () => ({}))(motion)
    expect(frame.RowLabel[0]).toMatchObject({ y: 116, height: 66 })
    expect(frame.RowLabel[3]).toMatchObject({ y: 182, height: 44 })
    expect(frame.Dot[1].y).toBe(205)
    const many = [1, 25, 26, 50, 51, 75, 76, 100, 100, 100].map((v, i) => row(String(i), '甲', String(i), v))
    const mobile = prepareMatrix({ ...base, width: 280, rows: many, params: { ...params, ...stacked } }, () => ({}))(motion)
    expect(mobile.Dot.map((s) => s.radius)).toEqual([4, 4, 6, 6, 9, 9, 11, 11, 11, 11])
    expect(mobile.Dot[9].x - mobile.Dot[0].x).toBe(198)
    expect(mobile.Dot.every((s) => s.x >= 11 && s.x <= 269)).toBe(true)
  })
  it('雷達圖可指定整數主題的著色、繪製及同分順序，隱藏時仍按原順序決定最大點', () => {
    const rows = radarRows(
      ['交通', '住宿', '餐飲'].map((name, i) => [name, i === 1 ? { '2025': 35 } : { '2026': 35, '2025': i ? 81 : 35 }])
    )
    const draw = (params: typeof relations) =>
      prepareRadialRelation({ ...base, rows, params }, () => ({}))(motion)
    const params = { ...radar, radarColors: colors, radarTopicOrder: ['未知', '2026', '2026'] }
    const frame = draw(params)
    expect(frame.Edge.map((s) => s.fill)).toEqual(colors)
    expect(frame.Node.slice(0, 6).map((s) => [s.target?.payload.topic, s.fill, s.radius])).toEqual([
      ['2026', colors[0], 8], ['2025', colors[1], 4],
      ['2026', colors[0], 4], ['2025', colors[1], 8],
      ['2026', colors[0], 4], ['2025', colors[1], 8]
    ])
    const hidden = draw({ ...params, hidden: ['2026'] })
    expect(hidden.Edge.map((s) => s.fill)).toEqual([colors[1]])
    expect(hidden.Node[0]).toMatchObject({ fill: colors[1], radius: 4 })
    expect(draw(radar).Node[0].target?.payload.topic).toBe('2025')
    expect(draw({ ...radar, radarTopicOrder: [] })).toEqual(draw(radar))
    expect(draw({ ...relations, radarTopicOrder: params.radarTopicOrder })).toEqual(draw(relations))
  })
  it('雷達編號和清單可只讀出序號與全名，保留資料點百分比和事件', () => {
    const draw = (params: typeof relations) =>
      prepareRadialRelation({ ...base, rows: items, params }, () => ({}))(motion)
    const original = draw(radar)
    expect(original.Node[4].target?.label).toBe('交通 · 38 則')
    for (const layout of [{}, stacked, { itemLabels: 'wrap' as const }, { ...stacked, itemLabels: 'wrap' as const }]) {
      const frame = draw({ ...radar, ...layout, radarItemLabel: 'rank' })
      expect(frame.Node[4].target?.label).toBe('1 交通')
      expect(frame.SideList.filter((s) => s.target).map((s) => s.target?.label)).toEqual(['1 交通', '2 住宿'])
      expect(frame.Node[0].target?.label).toBe('交通 山林 38%')
      expect(frame.Node[4].target?.payload).toEqual(original.Node[4].target?.payload)
      expect(frame.SideList[0].target?.payload).toEqual(original.SideList[0].target?.payload)
    }
    const network = { ...relations, mode: 'network' as const }
    expect(draw({ ...network, radarItemLabel: 'rank' })).toEqual(draw(network))
  })
  it('雷達主題順序和編號標籤選項的型別及預設值', () => {
    expect(relations.radarTopicOrder).toEqual([])
    expect(relations.radarItemLabel).toBe('auto')
    for (const order of [undefined, [], ['2026'], null, '2026', [2026]]) {
      const valid = order === undefined || (Array.isArray(order) && order.every((v) => typeof v === 'string'))
      expect(RadialRelationPlot.manifest.validate({ ...radar, radarTopicOrder: order })).toBe(valid)
    }
    for (const value of [undefined, 'auto', 'rank', 'other', null, false]) {
      const valid = value === undefined || value === 'auto' || value === 'rank'
      expect(RadialRelationPlot.manifest.validate({ ...radar, radarItemLabel: value })).toBe(valid)
    }
  })
  it('項目配色只接受六位十六進位色碼陣列，預設不指定', () => {
    expect(dots.relationColors).toEqual([])
    expect(relations.radarColors).toEqual([])
    for (const value of [undefined, colors, null, '#123456', ['red'], ['url(#a)'], [1]]) {
      const valid = value === undefined || value === colors
      expect(DotMatrixPlot.manifest.validate({ ...relation, relationColors: value })).toBe(valid)
      expect(RadialRelationPlot.manifest.validate({ ...radar, radarColors: value })).toBe(valid)
    }
  })
  it('分級相關性以截整後的百分比決定點徑、列距與命中位置，隱藏時同步補位', () => {
    const params = { ...relation, relationLayout: 'bands' as const, bestScope: 'all' as const }
    expect(dots.relationLayout).toBe('auto')
    expect(DotMatrixPlot.manifest.validate(params)).toBe(true)
    expect(DotMatrixPlot.manifest.validate({ ...params, relationLayout: 'other' })).toBe(false)
    const rows = [0, 1, 25.9, 26, 50, 51, 75, 76, 100].map((v, i) => row(String(i), '甲', String(i), v))
    rows.push(row('extra', '乙', '1', 50))
    const draw = (options: typeof dots, width = 738) =>
      prepareMatrix({ ...base, width, rows, params: options }, () => ({}))(motion)
    const frame = draw(params)
    expect(frame.Dot.map((s) => s.radius)).toEqual([4, 4, 6, 6, 9, 9, 11, 11, 6])
    expect(frame.Dot[1].x - frame.Dot[0].x).toBe(41)
    expect(frame.TimeHeader.map((s) => s.text).filter(Boolean)).toEqual(['0-25%', '26-50%', '51-75%', '76-100%'])
    expect(frame.TimeHeader[0].x).toBe(332)
    expect(frame.Dot[0].y).toBe(frame.RowLabel[1].y)
    expect(frame.Dot[0].y).toBe(frame.BestMatch[2].y)
    expect(frame.Dot.at(-1)?.y).toBe(125 + relationRowHeight(100))
    const last = draw({ ...params, hidden: ['6', '7', '8'] })
    expect(last.Dot.at(-1)?.y).toBe(125 + relationRowHeight(51))
    const none = draw({ ...params, hidden: rows.map((r) => r.category) })
    expect(none.Dot).toHaveLength(0)
    expect(none.BestMatch[2].text).toBe('8')
    expect(none.RowLabel[3].y).toBe(125 + relationRowHeight(0))
    expect(relationRowHeight(25.9)).toBe(52)
    expect(draw({ ...params, ...stacked }, 350).Dot[0].radius).toBe(4)
    expect(draw({ ...relation, relationLayout: undefined })).toEqual(draw(relation))
    expect(draw({ ...dots, relationLayout: 'bands' })).toEqual(draw(dots))
  })
  it('相關性最相關主題和圓點依原主題索引配色，隱藏不改變索引', () => {
    const rows = [data[0], { ...data[1], categoryIndex: 1 }]
    const draw = (params: typeof dots) => prepareMatrix({ ...base, rows, params }, () => ({}))(motion)
    const params = { ...relation, ...stacked, relationColors: colors, bestScope: 'all' as const }
    const frame = draw(params)
    expect(frame.Dot.map((d) => d.fill)).toEqual(colors)
    expect(frame.BestMatch[1].fill).toBe(colors[1])
    expect(draw({ ...params, hidden: ['one'] }).Dot[0].fill).toBe(colors[1])
    expect(draw({ ...params, hidden: ['two'] }).BestMatch[1].fill).toBe(colors[1])
    expect(draw({ ...params, relationColors: colors.slice(0, 1) }).Dot[1]).toEqual(draw({ ...params, relationColors: [] }).Dot[1])
    expect(draw({ ...dots, relationColors: colors })).toEqual(draw(dots))
  })
  it('雷達圖區塊和圓點共用原主題色，隱藏後保留，其他模式不受影響', () => {
    const rows = radarRows([
      ['交通', { 山林: 38, 海岸: 12 }],
      ['住宿', { 山林: 38, 海岸: 12 }],
      ['餐飲', { 山林: 38 }]
    ])
    const draw = (params: typeof relations) =>
      prepareRadialRelation({ ...base, rows, params }, () => ({}))(motion)
    const params = { ...radar, radarColors: colors }
    const frame = draw(params)
    expect(frame.Edge.map((d) => d.fill)).toEqual(colors)
    expect(frame.Node.slice(0, 4).map((d) => d.fill)).toEqual([...colors, ...colors])
    const hidden = draw({ ...params, ...stacked, hidden: ['山林'] })
    expect(hidden.Edge[0].fill).toBe(colors[1])
    expect(hidden.Node[0].fill).toBe(colors[1])
    expect(draw({ ...radar, radarColors: colors.slice(0, 1) }).Node[1]).toEqual(draw(radar).Node[1])
    expect(draw({ ...relations, radarColors: colors })).toEqual(draw(relations))
  })
  it('預設沿用自動排版，僅接受已知的項目排版', () => {
    expect(dots.itemLayout).toBe('auto')
    expect(relations.itemLayout).toBe('auto')
    for (const value of [undefined, 'auto', 'stacked', 'unknown', null]) {
      const valid = value === undefined || value === 'auto' || value === 'stacked'
      expect(DotMatrixPlot.manifest.validate({ ...relation, itemLayout: value })).toBe(valid)
      expect(RadialRelationPlot.manifest.validate({ ...radar, itemLayout: value })).toBe(valid)
    }
    const a = prepareMatrix({ ...base, params: relation }, () => ({}))(motion)
    expect(a.RowLabel[1].y).toBe(a.BestMatch[2].y)
    expect(a.RowLabel[1].x).toBeLessThan(a.BestMatch[2].x)
    const b = prepareRadialRelation({ ...base, rows: items, params: radar }, () => ({}))(motion)
    expect(b.SideList[0].y).toBe(b.SideList[2].y)
    expect(b.SideList[0].x).toBeGreaterThan(b.SideList[2].x)
  })
  it.each([280, 350, 727])('相關性在寬度 %i 依序排列兩組欄位及點擊範圍', (width) => {
    const offset = width === 280 ? 16 : 0
    const params = { ...relation, ...stacked, bestScope: 'all' as const, hidden: ['two'] }
    const frame = prepareMatrix({ ...base, width, height: 638 + offset, params }, () => ({}))(motion)
    expect(frame.ColumnHeader.filter((s) => s.text === 'PK項目').map((s) => s.y)).toEqual([
      234 + offset,
      434 + offset
    ])
    expect(frame.RowLabel[1]).toMatchObject({ text: 'A', x: 45, y: 264 + offset })
    expect(frame.BestMatch[0]).toMatchObject({
      x: 45,
      y: 313 + offset,
      target: { payload: { item: 'A', topic: 'two' } }
    })
    expect(frame.BestMatch[2]).toMatchObject({ text: 'two', x: 72, y: 324 + offset })
    expect(frame.Dot).toHaveLength(2)
    expect(frame.Dot[0]).toMatchObject({
      y: 369 + offset,
      target: { payload: { item: 'A', topic: 'one', percent: 42 } }
    })
    expect(frame.TimeHeader.filter((s) => s.radius).map((s) => s.radius)).toEqual([4, 6, 8, 11])
  })
  it('相關性展開後保持列距，零值不產生點擊區', () => {
    const rows = Array.from({ length: 11 }, (_, i) => row(String(i), '項目' + i, '山林', i))
    for (const expanded of [true, false]) {
      const count = expanded ? 11 : 10
      const params = { ...relation, ...stacked, expanded }
      const frame = prepareMatrix({ ...base, height: 293 + 200 * count, rows, params }, () => ({}))(motion)
      expect(frame.Dot).toHaveLength(count - 1)
      expect(frame.BestMatch[1].text).toBe('無')
      expect(frame.Dot.at(-1)?.y).toBe(369 + (count - 1) * 200)
      expect(frame.More.some((s) => s.target)).toBe(true)
    }
  })
  it.each([280, 350, 727])('連結度在寬度 %i 由上到下排列並保留標號、點擊和滑入資料', (width) => {
    const params = { ...radar, ...stacked, hidden: ['海岸'] }
    const scene = prepareRadialRelation({ ...base, width, height: 501, rows: items, params }, () => ({}))
    const frame = scene({ ...motion, active: 'side:交通', hover: 1 })
    expect(frame.Orbit[0]).toMatchObject({ x: width / 2, y: 184, radius: Math.min(144, width / 2 - 18) })
    expect(frame.SideList.filter((s) => s.text).map((s) => s.text)).toEqual(['1', '交通', '2', '住宿'])
    expect(frame.SideList.filter((s) => s.target).map((s) => [s.x, s.y, s.target?.payload.id])).toEqual([
      [40, 347, '交通'],
      [40, 387, '住宿']
    ])
    const label = frame.RelationLabel[0]
    expect(label.text).toBe('38%')
    expect(label.x).toBeLessThanOrEqual(width - 24)
    expect(Math.hypot(label.x - frame.Node[2].x, label.y - frame.Node[2].y)).toBeGreaterThan(20)
    expect(frame.Node[0].target?.payload).toMatchObject({ item: '交通', topic: '山林', percent: 38 })
    expect(frame.Node).toHaveLength(4)
  })
  it('保留其他圖表模式的畫面', () => {
    const calendar = { ...dots, period: '2026-02' }
    const plot = (params: typeof calendar) => prepareMatrix({ ...base, params }, () => ({}))(motion)
    expect(plot({ ...calendar, ...stacked })).toEqual(plot(calendar))
    for (const mode of ['network', 'orbit', 'linear'] as const) {
      const draw = (params: typeof relations) =>
        prepareRadialRelation({ ...base, params }, () => ({}))(motion)
      expect(draw({ ...relations, mode, ...stacked })).toEqual(draw({ ...relations, mode }))
    }
  })
})

describe('主題觀點與頻道來源的選用手機排版', () => {
  const motion = { enter: 1, hover: 0, pulse: 0, reduced: false, active: undefined }
  const rows = [row('a', '山林', '景色優美', 12), row('b', '海岸', '旅遊通訊', 5, 1)]
  rows[0].measures = { ...rows[0].measures, 占比: 50 }
  rows[1].measures = { ...rows[1].measures, 占比: 40 }
  function draw(
    variant: 'channels' | 'views' | 'opinion',
    options: Partial<typeof ranks> = {},
    width = 350,
    items = rows,
    previous: Scene = () => ({}),
    assigned = (_: Datum, fallback: string) => fallback
  ) {
    const params = { ...ranks, variant, ...options }
    return panels(
      {
        params,
        rows: items,
        width,
        height: 370,
        mobile: true,
        reduced: false,
        assigned,
        redraw: () => {}
      },
      previous
    )
  }
  it('觀點色票逐列循環，文字、長條、則數及百分比底色一致', () => {
    const opinionColors = ['#113355', '#833869', '#247760']
    const items = Array.from({ length: 6 }, (_, i) => row('r' + i, '山林', '觀點' + i, 10 - i))
    const frame = draw('opinion', { opinionColors, expanded: true }, 760, items)(motion)
    const expected = [...opinionColors, ...opinionColors]
    expect(frame.RowLabel.map((s) => s.fill)).toEqual(expected)
    expect(frame.Bar.filter((s) => s.fill === 'none').map((s) => s.stroke)).toEqual(expected)
    expect(frame.Bar.filter((s) => s.path && s.fill !== 'none').map((s) => s.fill)).toEqual(expected)
    expect(frame.Value.map((s) => s.fill)).toEqual(expected)
    expect(frame.Percent.filter((_, i) => i % 2 === 0).map((s) => s.fill)).toEqual(expected)
    expect(RankPanelPlot.manifest.validate({ ...ranks, opinionColors })).toBe(true)
  })
  it('觀點色票維持原預設，拒絕錯誤色碼且不影響其他排行', () => {
    expect(ranks.opinionColors).toEqual([])
    expect(draw('opinion')(motion)).toEqual(draw('opinion', { opinionColors: undefined })(motion))
    for (const opinionColors of [null, '#FFFFFF', [12], ['#abc'], ['invalid']])
      expect(RankPanelPlot.manifest.validate({ ...ranks, opinionColors })).toBe(false)
    for (const variant of ['views', 'channels'] as const)
      expect(draw(variant, { opinionColors: ['#113355'] })(motion)).toEqual(draw(variant)(motion))
  })
  it('只有選用舊格式的觀點依百分比大小調整精度，事件保留原比例', () => {
    const items = [27, 20, 1, 0].map((count, i) => row('r' + i, '河岸', '觀點' + i, count))
    const render = (options: Partial<typeof ranks>) =>
      draw('opinion', { total: 2000, ...options }, 760, items)(motion)
    const legacy = render({ opinionPercentFormat: 'legacy' })
    const labels = (frame: ReturnType<typeof render>) => frame.Percent.filter((s) => s.text).map((s) => s.text)
    expect(ranks.opinionPercentFormat).toBe('fixed')
    expect(render({ opinionPercentFormat: undefined })).toEqual(render({}))
    expect(labels(render({}))).toEqual(['1.4%', '1.0%', '0.1%', '0.0%'])
    expect(labels(legacy)).toEqual(['1.3%', '1.0%', '0.05%', '0.00%'])
    expect(legacy.Bar.find((s) => s.target)?.target?.payload.percent).toBeCloseTo(1.35)
    expect(RankPanelPlot.manifest.validate({ ...ranks, opinionPercentFormat: 'legacy' })).toBe(true)
    expect(RankPanelPlot.manifest.validate({ ...ranks, opinionPercentFormat: 'wrong' })).toBe(false)
    expect(draw('views', { opinionPercentFormat: 'legacy' })(motion)).toEqual(draw('views')(motion))
  })
  it.each([268, 330, 760])('觀點換行完整保留名稱與點擊列，圖寬 %i', (width) => {
    const names = ['水岸步道1', '水岸步道2', '沿岸林蔭密集適合夏季健行'.repeat(5), '天光']
    const items = names.map((name, i) => row('r' + i, '河岸', name, 27 - i))
    const options = { opinionLayout: 'wrap' as const, total: 2000 }
    const frame = draw('opinion', options, width, items)(motion)
    expect(frame.RowLabel.map((s) => s.text).join('')).toBe(names.join(''))
    const hits = frame.Bar.filter((s) => s.target)
    expect(hits).toHaveLength(4)
    expect(hits.map((s) => s.target?.payload.name)).toEqual(names)
    const last = hits[3]
    expect(last.y + last.height! + 26).toBe(opinionPanelHeight(width, [names]))
    expect(opinionPanelHeight(width, [names], 2)).toBe(2 * 84 + 26 + 44)
    expect(opinionPanelHeight(width, [names], 2, true)).toBe(opinionPanelHeight(width, [names]) + 44)
    for (const [i, hit] of hits.entries()) {
      const lines = frame.RowLabel.filter((s) => s.y >= hit.y && s.y < hit.y + hit.height!)
      expect(lines.map((s) => s.text).join('')).toBe(names[i])
      const circle = frame.Percent[i * 2]
      expect(circle.x + circle.radius!).toBeLessThan(width)
      expect(frame.Value[i].x).toBeLessThan(circle.x - circle.radius!)
    }
  })
  it('只在觀點換行模式調整排版', () => {
    expect(ranks.opinionLayout).toBe('auto')
    expect(draw('opinion')(motion)).toEqual(draw('opinion', { opinionLayout: undefined })(motion))
    expect(RankPanelPlot.manifest.validate({ ...ranks, opinionLayout: 'wrap' })).toBe(true)
    expect(RankPanelPlot.manifest.validate({ ...ranks, opinionLayout: 'wrong' })).toBe(false)
    for (const variant of ['channels', 'views'] as const)
      expect(draw(variant, { opinionLayout: 'wrap' })(motion)).toEqual(draw(variant)(motion))
  })
  it.each([['compare', 660, 342], ['compare', 1000, 682], ['compareMobile', 350, 40]] as const)(
    '主題觀點 %s 寬 %i 完整換行、百分比和命中列',
    (panelLayout, width, x) => {
      const name = '東部沿海自行車道生態旅行'.repeat(3)
      const first = row('one', '山林', name, 12345678)
      first.measures = { ...first.measures, 占比: 50.358 }
      const items = [first, rows[0], rows[1]]
      const frame = draw('views', { panelLayout }, width, items)(motion)
      const hits = frame.Bar.filter((s) => s.target)
      expect(frame.Value[0].text).toBe('12345678則 <50.358%>')
      expect(hits[0].target?.payload).toMatchObject({ name, rank: 1, value: 12345678, percent: 50.358 })
      expect(hits[0].target?.label).toBe(name + ' 12345678則 <50.358%>')
      expect(frame.RowLabel.map((s) => s.text).join('')).toBe('1' + name + '2景色優美1旅遊通訊')
      expect(frame.Bar[1].x).toBe(x)
      expect(frame.Bar[2].width! / frame.Bar[1].width!).toBeCloseTo(0.50358, 6)
      expect(hits[0].height!).toBeGreaterThan(hits[1].height!)
      expect(hits[0].y + hits[0].height!).toBeLessThanOrEqual(hits[1].y)
      expect(frame.Value[0].y).toBeLessThan(hits[1].y)
      expect(frame.Value[0].y).toBe(width === 1000 ? hits[0].y + 22 : hits[0].y + hits[0].height! - (width === 350 ? 60 : 22))
      expect(hits[2].y + hits[2].height!).toBeLessThanOrEqual(
        comparisonPanelHeight('views', width, panelLayout, [[first, rows[0]], [rows[1]]])
      )
    }
  )
  it.each([
    ['compareTablet', 660, 274, 320],
    ['compareTablet', 1072, 274, 732],
    ['compareTablet', 560, 274, 220],
    ['compare', 1000, 274, 580],
    ['compareMobile', 350, 158, 170]
  ] as const)(
    '頻道 %s 寬 %i 優先單行、超長時換行，跨組長度和空標題保留',
    (panelLayout, width, x, length) => {
      const name = '東部沿海自行車道生態旅行日報1'
      const items = [row('one', '山林', name, 12345678), row('two', '山林', '旅行生活報導網', 10), row('three', '海岸', '甲', 6172839)]
      const channelTopics = [{ series: '空組', index: 0 }]
      const frame = draw('channels', { panelLayout, channelScale: 'shared', channelTopics }, width, items)(motion)
      expect(frame.Value[0].text).toBe('12345678')
      expect(frame.RowLabel.map((s) => s.text).join('')).toBe(name + '旅行生活報導網甲')
      expect(frame.Header.filter((s) => s.text).map((s) => s.text)).toEqual(['空組', '山林', '海岸'])
      expect(frame.Bar[1]).toMatchObject({ x, width: length })
      expect(frame.Bar[5].width).toBe(length / 2)
      const hits = frame.Bar.filter((s) => s.target)
      expect(hits).toHaveLength(3)
      expect(hits[0].height!).toBeGreaterThan(40)
      expect(hits[0].target?.payload).toMatchObject({ name, series: '山林', value: 12345678 })
      expect(hits[0].y + hits[0].height!).toBe(hits[1].y)
      expect(hits[1].height).toBe(40)
      expect(hits[2].y + hits[2].height!).toBeLessThanOrEqual(
        comparisonPanelHeight('channels', width, panelLayout, [[], items.slice(0, 2), items.slice(2)])
      )
    }
  )
  it('極長百分比在窄卡保留原值，調整字級但不改變事件', () => {
    const first = row('one', '山林', '觀點', 12345678)
    first.measures = { ...first.measures, 占比: 100 / 3 }
    const frame = draw('views', { panelLayout: 'compareMobile' }, 280, [first])(motion)
    expect(frame.Value[0].text).toBe('12345678則 <33.333333333333336%>')
    expect(frame.Value[0].font!).toBeLessThan(14)
    expect(frame.Bar[0].target?.payload.percent).toBe(100 / 3)
  })
  it('比較排版須指定，其他排行及展開規則不變', () => {
    for (const panelLayout of ['compare', 'compareTablet', 'compareMobile'] as const) {
      expect(RankPanelPlot.manifest.validate({ ...ranks, panelLayout })).toBe(true)
      expect(draw('opinion', { panelLayout })(motion)).toEqual(draw('opinion')(motion))
      const list = [rows[0], row('two', '山林', '乙', 0)]
      const h = (limit: number, expanded = false) => comparisonPanelHeight('channels', 350, panelLayout, [list], limit, expanded)
      expect(h(1, true) - h(1)).toBe(40)
      expect(h(1, true) - h(2)).toBe(44)
    }
  })
  it('未傳參數與原有的每組比例相同，其他排行不套用選項', () => {
    expect(ranks).toMatchObject({ panelLayout: 'auto', channelScale: 'group' })
    for (const key of ['panelLayout', 'channelScale'] as const) {
      expect(RankPanelPlot.manifest.validate({ ...ranks, [key]: undefined })).toBe(true)
      expect(RankPanelPlot.manifest.validate({ ...ranks, [key]: 'invalid' })).toBe(false)
    }
    const optional = { panelLayout: 'mobile' as const, channelScale: 'shared' as const }
    expect(RankPanelPlot.manifest.validate({ ...ranks, ...optional })).toBe(true)
    expect(draw('opinion', optional)(motion)).toEqual(draw('opinion')(motion))
    expect(draw('channels', { panelLayout: undefined, channelScale: undefined })(motion)).toEqual(
      draw('channels')(motion)
    )
    const bars = draw('channels')(motion).Bar
    expect(bars[1].width).toBe(bars[3].width)
  })
  it.each([280, 350, 727])('觀點列在 %i 分行，標題與圓點一一配對，轉場不移動初次定位', (w) => {
    const plot = draw('views', { panelLayout: 'mobile', barHoverScale: 1.4 }, w)
    const first = plot({ ...motion, enter: 0 })
    const frame = plot(motion)
    expect(first.RowLabel).toEqual(frame.RowLabel)
    expect(frame.Header.filter((v) => v.radius).map((v) => v.y)).toEqual([41, 211])
    expect(frame.Header.filter((v) => v.text).map((v) => v.y)).toEqual([41, 211])
    expect(frame.RowLabel[1]).toMatchObject({ x: 40, y: 91, text: '景色優美' })
    expect(frame.Value[0]).toMatchObject({ x: 40, y: 131, text: '12則 <50%>' })
    expect(frame.Bar[2]).toMatchObject({ x: 40, y: 170, width: (w - 80) / 2, height: 10 })
    expect(frame.Bar[0].target!.payload).toMatchObject({ id: 'a', value: 12, percent: 50 })
    expect(plot({ ...motion, active: 'a' }).Bar[2]).toMatchObject({ height: 14, y: 168 })
    expect(mobilePanelHeight('views', w, [['景色優美'], ['旅遊通訊']])).toBe(370)
  })
  it('長標題換行、展開與收合都使用相同的高度計算，零寬時停止繪製', () => {
    const titles = ['甲'.repeat(25), '乙']
    const items = titles.map((name, i) => row('v' + i, '主題', name, 0))
    const options = { panelLayout: 'mobile' as const, limit: 1 }
    const small = draw('views', options, 350, items)(motion)
    expect(
      small.RowLabel.slice(1)
        .map((s) => s.text)
        .join('')
    ).toBe(titles[0])
    expect(small.RowLabel).toHaveLength(3)
    expect(small.Bar[2].width).toBe(0)
    expect(small.More[0].target?.payload.action).toBe('expand')
    expect(mobilePanelHeight('views', 350, [titles], 1)).toBe(260)
    expect(mobilePanelHeight('views', 727, [titles], 1)).toBe(244)
    expect(mobilePanelHeight('views', 350, [titles], 1, true)).toBe(387)
    expect(draw('views', options, 0, items)(motion)).toEqual({})
    const expanded = draw('views', { ...options, expanded: true }, 350, items)(motion)
    expect(expanded.More[0].target?.payload.action).toBe('collapse')
    expect(expanded.Bar[3].target?.payload.id).toBe('v1')
  })
  it.each(['auto', 'mobile'] as const)('頻道 %s 依全組最大值計算長度，保留則數與點擊資料', (panelLayout) => {
    const options = { panelLayout, channelScale: 'shared' as const }
    const frame = draw('channels', options)(motion)
    expect(frame.Bar[3].width).toBeCloseTo(frame.Bar[1].width! * 0.42)
    expect(frame.Bar[2].target?.payload).toMatchObject({
      id: 'b',
      value: 5,
      channel: '旅遊通訊',
      topic: '海岸'
    })
    expect(frame.Bar[2].target?.payload).not.toHaveProperty('percent')
    if (panelLayout === 'mobile') {
      expect(frame.RowLabel[1]).toMatchObject({ text: '旅遊通訊', x: 11, y: 172 })
      expect(frame.Value[0]).toMatchObject({ text: '12', x: 146, y: 76 })
      expect(frame.Bar[1]).toMatchObject({ x: 158, width: 170 })
      expect(mobilePanelHeight('channels', 350, [['甲'], ['乙']])).toBe(222)
    }
    const list = [rows[0], row('more', '山林', '最大', 24), rows[1]]
    const before = draw('channels', { ...options, limit: 1 }, 350, list)
    const initial = before(motion)
    const after = draw('channels', { ...options, limit: 1, expanded: true }, 350, list, before)(motion)
    expect(initial.Bar[1].width).toBeCloseTo(after.Bar[3].width! / 2)
    expect(after.Bar[1].width).toBe(initial.Bar[1].width)
    expect(draw('channels', options, 350, [row('z', '零', '頻道', 0)])(motion).Bar[1].width).toBe(0)
  })
  it('觀點比較的系列色與名稱點擊區預設關閉且僅接受布林值', () => {
    expect(ranks).toMatchObject({ viewSeriesColors: false, viewLabelHit: false })
    for (const key of ['viewSeriesColors', 'viewLabelHit']) {
      expect(RankPanelPlot.manifest.validate({ ...ranks, [key]: 1 })).toBe(false)
      expect(RankPanelPlot.manifest.validate({ ...ranks, [key]: true })).toBe(true)
    }
    const options = { viewSeriesColors: true, viewLabelHit: true }
    for (const kind of ['channels', 'opinion'] as const)
      expect(draw(kind, options, 350, rows, undefined, () => '#113355')(motion)).toEqual(draw(kind)(motion))
    expect(draw('views', {}, 350, rows, undefined, () => '#113355')(motion)).toEqual(draw('views')(motion))
  })
  it.each(['auto', 'mobile'] as const)('主題觀點 %s 的分區跟著名稱及長條，保留編號、百分比與未指定的色票', (panelLayout) => {
    const options = { panelLayout, viewSeriesColors: true, viewLabelHit: true, barHoverScale: 1.4 }
    const assign = (d: Datum, fallback: string) => d.series === '山林' ? '#113355' : fallback
    const width = panelLayout === 'mobile' ? 350 : 740
    const plot = draw('views', options, width, rows, undefined, assign)
    const frame = plot(motion)
    const original = draw('views', { panelLayout }, width)(motion)
    const dots = frame.Header.filter(s => s.radius)
    expect(dots[0].fill).toBe('#113355')
    expect(dots[1].fill).toBe(original.Header.filter(s => s.radius)[1].fill)
    const [label, bar, track, value] = frame.Bar
    expect([track.fill, value.fill]).toEqual(['#113355', '#113355'])
    expect(label.target!.datum.id).toBe('view-label:a')
    expect(bar.target!.datum.id).toBe('view-bar:a')
    expect(label.target!.payload).toEqual(bar.target!.payload)
    expect(bar.target!.payload).toMatchObject({ id: 'a', value: 12, percent: 50 })
    expect(label.width! * label.height! + bar.width! * bar.height!).toBeCloseTo(
      original.Bar[0].width! * original.Bar[0].height!
    )
    const axis = panelLayout === 'mobile' ? 'y' : 'x'
    const end = label[axis] + (axis === 'y' ? label.height! : label.width!)
    expect(end).toBeCloseTo(bar[axis])
    expect(frame.RowLabel.find(s => s.text === '景色優美')![axis]).toBeLessThan(end)
    expect(frame.Value[0][axis]).toBeGreaterThan(end)
    expect(value[axis]).toBeGreaterThan(end)
    for (const active of ['view-label:a', 'view-bar:a'])
      expect(plot({ ...motion, active }).Bar[3].height).toBe(14)
  })
  it('頻道名稱點擊區預設不啟用，拒絕錯誤色碼及非布林設定', () => {
    expect(ranks.channelLabelHit).toBe(false)
    expect(RankPanelPlot.manifest.validate({ ...ranks, channelLabelHit: 1 })).toBe(false)
    for (const color of ['', 'red', '#123', '#00000000', 'url(x)', 0]) {
      const channelTopics = [{ series: '山林', index: 0, color }]
      expect(RankPanelPlot.manifest.validate({ ...ranks, channelTopics })).toBe(false)
    }
  })
  it.each(['auto', 'mobile'] as const)('頻道 %s 分區保留原資料、色票、懸停與空主題', (panelLayout) => {
    const channelTopics = [{ series: '山林', index: 0, color: '#113355' }, { series: '海岸', index: 1, color: '#550077' }]
    const options = { panelLayout, channelTopics, channelLabelHit: true, barHoverScale: 1.4 }
    expect(RankPanelPlot.manifest.validate({ ...ranks, variant: 'channels', ...options })).toBe(true)
    const plot = draw('channels', options)
    const frame = plot(motion)
    expect(frame.Header.filter(s => s.radius).map(s => s.fill)).toEqual(['#113355', '#550077'])
    expect(frame.Value.map(s => s.fill)).toEqual(['#113355', '#550077'])
    const [name, bar, value] = frame.Bar
    expect(name.target!.datum.id).toBe('channel-label:a')
    expect(bar.target!.datum.id).toBe('channel-bar:a')
    expect(name.target!.payload).toEqual(bar.target!.payload)
    expect(bar.target!.payload).toMatchObject({ id: 'a', value: 12, topic: '山林' })
    expect(name.x + name.width!).toBeCloseTo(bar.x)
    expect(name.width!).toBeGreaterThan(0)
    expect(name.width! + bar.width!).toBeCloseTo(draw('channels', { panelLayout })(motion).Bar[0].width!)
    expect(value.fill).toBe('#113355')
    for (const active of ['channel-label:a', 'channel-bar:a'])
      expect(plot({ ...motion, active }).Bar[2].height).toBe(14)
    const blank = draw('channels', options, 350, [])(motion)
    expect(blank.Header.filter(s => s.radius).map(s => s.fill)).toEqual(['#113355', '#550077'])
    expect(blank.Bar).toHaveLength(0)
    expect(draw('views', options)(motion)).toEqual(draw('views', { panelLayout, barHoverScale: 1.4 })(motion))
    const fallback = draw('channels', { panelLayout, channelLabelHit: undefined })(motion)
    expect(fallback).toEqual(draw('channels', { panelLayout })(motion))
  })
  it('頻道主題清單可省略，名稱不得重複且色票位置必須有效', () => {
    const topic = { series: '山林', index: 2 }
    const valid = (channelTopics: typeof topic[] | undefined) =>
      RankPanelPlot.manifest.validate({ ...ranks, channelTopics })
    expect(ranks.channelTopics).toEqual([])
    expect(valid(undefined)).toBe(true)
    expect(valid([topic])).toBe(true)
    expect(valid([topic, { ...topic, index: 3 }])).toBe(false)
    expect(valid([{ ...topic, index: -1 }])).toBe(false)
    expect(valid([{ ...topic, index: 1.25 }])).toBe(false)
    expect(draw('views', { channelTopics: [topic] })(motion)).toEqual(draw('views')(motion))
    expect(draw('channels', { channelTopics: [] })(motion)).toEqual(draw('channels')(motion))
  })
  it.each(['auto', 'mobile'] as const)('頻道 %s 保留空主題與原色，沒有額外的列或點擊目標', (panelLayout) => {
    const channelTopics = [
      { series: '山林', index: 0 },
      { series: '海岸', index: 1 }
    ]
    const options = { channelTopics, panelLayout, channelScale: 'shared' as const }
    const full = draw('channels', options)(motion)
    const plot = draw('channels', options, 350, [rows[1]])
    const frame = plot(motion)
    expect(frame.Header.filter((s) => s.text).map((s) => s.text)).toEqual(['山林', '海岸'])
    expect(frame.Header.filter((s) => s.radius).map((s) => s.fill)).toEqual(
      full.Header.filter((s) => s.radius).map((s) => s.fill)
    )
    expect(frame.RowLabel).toHaveLength(1)
    expect(frame.Bar).toHaveLength(2)
    expect(frame.Bar[0].target?.payload).toMatchObject({ id: 'b', topic: '海岸', value: 5 })
    expect(frame.More).toHaveLength(0)
    if (panelLayout === 'mobile') {
      expect(frame.Header.filter((s) => s.radius).map((s) => s.y)).toEqual([31, 87])
      expect(frame.RowLabel[0].y).toBe(132)
      expect(mobilePanelHeight('channels', 350, [[], ['旅遊通訊']])).toBe(182)
    }
    const none = draw('channels', options, 350, [], plot)(motion)
    expect(none.Header).toEqual(frame.Header)
    expect(none.Bar).toHaveLength(0)
    expect(none.Value).toHaveLength(0)
    expect(none.RowLabel).toHaveLength(0)
    expect(none.More).toHaveLength(0)
    const restored = draw('channels', { ...options, channelTopics: [channelTopics[0]] })(motion)
    expect(restored).toEqual(full)
  })
})

describe('頻道日曆的手機排版', () => {
  const name = '風景日報10'
  const rows = [row('a', name, '2026-04-04', 10), row('b', name, '2026-04-05', 7)]
  const auto = { ...dots, period: '2026-04' }
  const mobile = { ...auto, calendarLayout: 'mobile' as const }
  const draw = (
    params: typeof dots,
    width = 326,
    source = rows,
    assigned = (_: Datum, fallback: string) => fallback
  ) =>
    prepareMatrix(
      {
        width,
        height: 296,
        rows: source,
        params,
        mobile: true,
        reduced: false,
        redraw: () => {},
        assigned
      },
      () => ({})
    )({ enter: 1, hover: 0, pulse: 0, active: undefined, reduced: false })

  it('僅日曆選用系列色時同步變更列名和泡泡，未指定顏色的列保留原色', () => {
    const source = [...rows, row('c', '晨報', '2026-04-05', 5, 1)]
    const assign = (d: Datum, fallback: string) => (d.series === name ? '#113355' : fallback)
    expect(DotMatrixPlot.manifest.validate({ ...auto, calendarSeriesColors: 'true' })).toBe(false)
    for (const options of [auto, mobile]) {
      const original = draw(options, 760, source)
      expect(draw(options, 760, source, assign)).toEqual(original)
      const params = { ...options, calendarSeriesColors: true }
      expect(DotMatrixPlot.manifest.validate(params)).toBe(true)
      const colored = draw(params, 760, source, assign)
      expect(colored.RowLabel[1].fill).toBe('#113355')
      expect(colored.RowLabel[3]).toEqual(original.RowLabel[3])
      const circles = colored.Dot.filter((d) => d.radius)
      expect(circles.slice(0, 2).map((d) => d.fill)).toEqual(['#113355', '#113355'])
      expect(circles[2]).toEqual(original.Dot.filter((d) => d.radius)[2])
      expect(draw(params, 760, source)).toEqual(original)
    }
    for (const mode of ['relation', 'rank'] as const)
      expect(draw({ ...auto, mode, calendarSeriesColors: true }, 760, rows, assign)).toEqual(
        draw({ ...auto, mode }, 760, rows, assign)
      )
  })
  it('僅接受已知排版，預設及其他模式不受影響', () => {
    expect(dots.calendarLayout).toBe('auto')
    for (const value of [undefined, 'auto', 'mobile', 'stacked', null]) {
      expect(DotMatrixPlot.manifest.validate({ ...auto, calendarLayout: value })).toBe(
        value === undefined || value === 'auto' || value === 'mobile'
      )
    }
    expect(draw(auto)).toEqual(draw({ ...auto, calendarLayout: undefined }))
    expect(draw(auto).RowLabel[1].text).not.toBe(name)
    for (const mode of ['relation', 'rank'] as const)
      expect(draw({ ...mobile, mode })).toEqual(draw({ ...auto, mode }))
  })
  it.each([256, 326, 703])('寬度 %i 保留列名、每五日刻度和獨立點擊區', (width) => {
    const frame = draw(mobile, width)
    expect(frame.RowLabel[1]).toMatchObject({ text: name, y: 258 })
    expect(frame.ColumnHeader.map((s) => s.text)).toEqual(['1', '5', '10', '15', '20', '25', '30'])
    const circles = frame.Dot.filter((s) => s.radius)
    expect(circles[0].radius).toBe(11)
    expect(circles[1].radius).toBeCloseTo(11 * Math.sqrt(0.7))
    const targets = frame.Dot.filter((s) => s.target)
    expect(targets.map((s) => s.target?.payload.date)).toEqual(['2026-04-04', '2026-04-05'])
    expect(targets[0].x + targets[0].width!).toBeLessThanOrEqual(targets[1].x + 0.001)
    expect(targets[1].target?.payload.channel).toBe(name)
    const key = frame.TimeHeader.filter((s) => s.text?.endsWith('則'))
    expect(key).toHaveLength(4)
    expect(new Set(key.map((s) => s.y)).size).toBe(width === 703 ? 1 : 2)
  })
  it.each([256, 326, 703])('寬度 %i 的月檢視保留十二個刻度，零值不產生點擊區', (width) => {
    const frame = draw({ ...mobile, unit: 'month', period: '2026' }, width, [
      row('a', name, '2026-04', 4),
      row('b', name, '2026-05', 0)
    ])
    expect(frame.ColumnHeader.map((s) => s.text)).toEqual(Array.from({ length: 12 }, (_, i) => String(i + 1)))
    const key = frame.TimeHeader[0]
    expect(key.x + key.width! / 2).toBeCloseTo(width / 2)
    expect(frame.Dot.filter((s) => s.target)).toHaveLength(1)
    expect(frame.TimeHeader.at(-1)?.text).toBe('2026年')
  })
})

describe('SharePlot 評價比例', () => {
  const motion = { enter: 1, hover: 1, pulse: 0, active: undefined, reduced: false }
  const title = '東部沿海自行車道生態旅行'
  const item = row('a', '', title, 90)
  function draw(options: Partial<typeof shares>, rows = [item], width = 220, height = 299) {
    return prepareShare(
      { params: { ...shares, mode: 'emotion', topicEmotionColors, ...options }, rows, width, height,
        mobile: width < 400, reduced: false, assigned: (_, color) => color, redraw: () => {} },
      () => ({})
    )
  }
  it('預設、關閉和其他模式維持原樣，只接受已列出的選項', () => {
    for (const key of ['emotionLayout', 'emotionEmphasis']) {
      expect(SharePlot.manifest.validate({ ...shares, [key]: 'unknown' })).toBe(false)
    }
    expect(SharePlot.manifest.validate({ ...shares, emotionLayout: 'wrap', emotionEmphasis: 'metric' })).toBe(true)
    const metric = 'positive'
    const original = draw({ metric })(motion)
    expect(original.CenterText).toEqual([])
    expect(original.PanelTitle).toHaveLength(2)
    expect(draw({ metric, emotionLayout: 'auto', emotionEmphasis: 'hover' })(motion)).toEqual(original)
    const other = { mode: 'channel' as const }
    expect(draw({ ...other, emotionLayout: 'wrap', emotionEmphasis: 'metric' })(motion)).toEqual(draw(other)(motion))
  })
  it('固定選中的情緒並保留其他弧段的點擊值，切回全部才跟隨滑入', () => {
    const opts = { emotionEmphasis: 'metric' as const }
    const scene = draw({ ...opts, metric: 'positive' })
    const frame = scene(motion)
    expect(frame.CenterText).toMatchObject([{ text: '正面', fill: '#1357be' }, { text: '44%', fill: '#1357be' }])
    expect(frame.SliceLabel.map(s => s.opacity)).toEqual([0.2, 1, 0.2])
    expect(frame.Slice.map(s => s.opacity)).toEqual([0.2, 1, 0.2])
    expect(frame.Slice[1].path).not.toEqual(draw({ metric: 'positive' })(motion).Slice[2].path)
    expect(frame.Slice[2].target).toEqual(draw({})(motion).Slice[3].target)
    const hover = { ...motion, active: 'a-negative' }
    expect(scene(hover)).toEqual(frame)
    expect(draw(opts)(hover).CenterText).toMatchObject([{ text: '負面' }, { text: '22%' }])
    expect(draw(opts)(motion).CenterText).toEqual([])
    const neutral = draw({ ...opts, metric: 'neutral' })(motion)
    expect(neutral.CenterText).toMatchObject([{ text: '中立', fill: '#1357be' }, { text: '33%' }])
    expect(neutral.Slice[0].fill).toBe('#1357be')
    expect(neutral.SliceLabel[0].fill).toBe('#a5c3ef')
  })
  it('零值與空主題不製造可點的弧段，零值仍可顯示選項', () => {
    const opts = { emotionEmphasis: 'metric' as const }
    const zero = { ...item, categoryIndex: 0, measures: { positive: 0, neutral: 0, negative: 0 }, value: 0 }
    const frame = draw({ ...opts, metric: 'negative' }, [zero])(motion)
    expect(frame.Slice).toHaveLength(0)
    expect(frame.CenterText).toMatchObject([{ text: '負面' }, { text: '0%' }])
    expect(draw(opts, [zero])(motion).CenterText).toEqual([])
    expect(draw(opts, [])(motion).Slice?.length ?? 0).toBe(0)
  })
  it('兩行標題、色點與圓環依欄寬對齊，更多行數需要相應圖高', () => {
    const opts = { emotionLayout: 'wrap' as const }
    const frame = draw(opts)(motion)
    expect(frame.PanelTitle.map(v => v.x)).toEqual([22.5, 37.5, 37.5])
    expect(frame.PanelTitle.slice(1).map(v => v.text).join('')).toBe(title)
    expect(frame.PanelTitle.slice(1).map(v => v.y)).toEqual([31, 53])
    expect(frame.Slice[0]).toMatchObject({ x: 110, y: 132 })
    expect(frame.SliceLabel.map(v => v.y)).toEqual([219, 245, 271])
    const mixed = 'CityWalk 2026春末'
    const mixedTitle = draw(opts, [{ ...item, name: mixed }])(motion).PanelTitle.slice(1).map(v => v.text)
    expect(mixedTitle.join('')).toBe(mixed)
    expect(mixedTitle.some(line => line?.includes('CityWalk'))).toBe(true)
    expect(mixedTitle.some(line => line?.includes('2026'))).toBe(true)
    const longer = title.repeat(3)
    const h = emotionRingHeight([title, longer])
    expect(h).toBeGreaterThan(299)
    const more = draw(opts, [{ ...item, name: longer }, data[1]], 440, h)(motion)
    expect(more.PanelTitle.filter(v => v.x === 37.5).map(v => v.text).join('')).toBe(longer)
    expect(more.Slice[0].y).toBe(more.Slice[4].y)
    expect(more.SliceLabel[2].y).toBeLessThan(h)
    const narrow = draw(opts, [{ ...item, name: longer }], 130)(motion)
    expect(narrow.PanelTitle[0].x).toBeGreaterThanOrEqual(7.5)
    expect(narrow.PanelTitle.at(-1)?.text).toContain('…')
  })
})

describe('SharePlot 頻道排名', () => {
  const title = '新聞資訊站全國天氣快報第1台'
  const items = [12, 9, 8, 2].map((n, i) => row(String(i), '', title, n, i))
  const motion = { enter: 1, hover: 1, pulse: 0, active: undefined, reduced: false }
  function draw(width: number, options: Partial<typeof shares> = {}, rows = items) {
    return prepareShare(
      {
        params: { ...shares, ...options },
        rows,
        width,
        height: 620,
        mobile: width < 400,
        reduced: false,
        assigned: (_, color) => color,
        redraw: () => {}
      },
      () => ({})
    )
  }
  it('評價環依原始主題索引同步色點、扇區、百分比及滑入文字，頻道模式不受影響', () => {
    const params = { mode: 'emotion' as const }
    const scene = draw(760, { ...params, topicEmotionColors }, [data[2]])
    const frame = scene(motion)
    expect(frame.PanelTitle[0].fill).toBe('#9a4123')
    const colors = ['#dfcac4', '#9a4123', '#463735']
    expect(frame.Slice.slice(1).map(s => s.fill)).toEqual(colors)
    expect(frame.SliceLabel.map(s => s.fill)).toEqual(colors)
    expect(scene({ ...motion, active: 'c-negative' }).CenterText).toMatchObject([
      { fill: '#463735' }, { fill: '#463735', text: '22%' }
    ])
    const missing = [row('e', '', 'three', 1, 2)]
    expect(draw(760, { ...params, topicEmotionColors }, missing)(motion)).toEqual(draw(760, params, missing)(motion))
    expect(draw(760, { topicEmotionColors })(motion)).toEqual(draw(760)(motion))
  })
  it('自訂頻道中央標題只在未指向頻道時顯示', () => {
    expect(SharePlot.manifest.validate({ ...shares, channelTitle: 1 })).toBe(false)
    expect(SharePlot.manifest.validate({ ...shares, channelTitle: '自訂聲量' })).toBe(true)
    const original = draw(760)(motion)
    expect(original.CenterText[0].text).toBe('頻道聲量')
    expect(draw(760, { channelTitle: '' })(motion)).toEqual(original)
    expect(draw(760, { channelTitle: undefined })(motion)).toEqual(original)
    const scene = draw(760, { channelTitle: '自訂聲量' })
    expect(scene(motion).CenterText[0].text).toBe('自訂聲量')
    for (const active of ['0', 'rank:0']) expect(scene({ ...motion, active }).CenterText[0].text).toBe(title)
    expect(scene(motion).CenterText[0].text).toBe('自訂聲量')
    expect(draw(760, { mode: 'emotion', channelTitle: '自訂聲量' })(motion)).toEqual(
      draw(760, { mode: 'emotion' })(motion)
    )
  })
  it('維持預設的單行、圓環點擊與其他模式', () => {
    expect(shares.channelLayout).toBe('auto')
    expect(SharePlot.manifest.validate({ ...shares, channelLayout: undefined })).toBe(true)
    expect(SharePlot.manifest.validate({ ...shares, channelLayout: 'wrap' })).toBe(true)
    expect(SharePlot.manifest.validate({ ...shares, channelLayout: 'invalid' })).toBe(false)
    const original = draw(330)(motion)
    expect(original.Ranking.filter((s) => s.text === title)).toHaveLength(3)
    expect(original.Ranking.filter((s) => s.target && s.radius)).toHaveLength(3)
    expect(draw(330, { channelLayout: undefined })(motion)).toEqual(original)
    expect(draw(330, { mode: 'emotion', channelLayout: 'wrap' })(motion)).toEqual(
      draw(330, { mode: 'emotion' })(motion)
    )
    expect(draw(330, { channelLayout: 'wrap', top: 0 })(motion).Ranking).toEqual([])
  })
  it.each([475, 330, 260])('整欄可點，保留同名來源與整體比例，寬度 %i', (width) => {
    const scene = draw(width, { channelLayout: 'wrap' })
    const { Ranking, Slice } = scene(motion)
    expect(Slice).toEqual(draw(width)(motion).Slice)
    const regions = Ranking.filter((s) => s.target)
    expect(regions).toHaveLength(3)
    for (const [i, region] of regions.entries()) {
      const end = region.x + region.width!
      expect(region.x).toBeGreaterThanOrEqual(i ? regions[i - 1].x + regions[i - 1].width! - 0.01 : 0)
      expect(end).toBeLessThanOrEqual(width + 0.01)
      expect(region.target!.payload).toMatchObject({
        id: String(i), channel: title, rank: i + 1, percent: (items[i].value / 31) * 100
      })
      const labels = Ranking.filter((s) => s.text && s.x >= region.x && s.x < end && s.anchor === 'start')
      expect(labels[0].text).toBe('NO.' + (i + 1))
      expect(labels.slice(1).map((s) => s.text).join('')).toBe(title)
      for (const line of labels) {
        expect(line.x + line.text!.length * line.font!).toBeLessThanOrEqual(end)
        expect(line.y).toBeGreaterThan(region.y)
      }
      const focus = scene({ ...motion, active: region.target!.datum.id })
      expect(focus.CenterText.map((s) => s.text)).toContain(items[i].value + ' 則')
      expect(focus.CenterText).toEqual(scene({ ...motion, active: String(i) }).CenterText)
    }
  })
  it('超長名稱僅縮略顯示文字，保留明細及零值排名', () => {
    const name = title.repeat(12)
    const scene = draw(260, { channelLayout: 'wrap' }, [row('a', '', name, 0)])
    const frame = scene({ ...motion, active: 'rank:a' })
    expect(frame.Ranking.find((s) => s.target)?.target?.payload).toMatchObject({ name, percent: 0 })
    for (const layer of [frame.Ranking, frame.CenterText])
      expect(layer.some((s) => s.text?.endsWith('…'))).toBe(true)
  })
})

describe('RankPanelPlot 作者軸與來源配色', () => {
  const motion = { enter: 1, hover: 0, pulse: 0, active: undefined, reduced: false }
  const authors = [row('a', '社群作者', '小青', 90), row('b', '新聞作者', '小林', 90)]
  const options = { authorAlign: 'left' as const, authorColors: ['#71bfbd', '#71a075'] }
  function draw(width: number, params: Partial<typeof ranks>, rows = authors) {
    return panels(
      {
        rows,
        width,
        height: 350 * rows.length,
        params: { ...ranks, variant: 'author', ...params },
        mobile: width < 400,
        reduced: false,
        redraw: () => {},
        assigned: (_, fallback) => fallback
      },
      () => ({})
    )(motion)
  }
  it('未指定時保留原位置與依組次配色，其他面板不套用作者選項', () => {
    expect(ranks).toMatchObject({ authorAlign: 'auto', authorColors: [] })
    const frame = draw(475, {})
    expect(frame).toEqual(draw(475, { authorAlign: undefined, authorColors: undefined }))
    expect(frame.Header.filter((s) => s.dash).map(({ x, stroke }) => [x, stroke])).toEqual([
      [94.5, '#71A075'],
      [94.5, '#71BFBD']
    ])
    for (const variant of ['channels', 'views', 'opinion'] as const)
      expect(draw(475, { variant, ...options })).toEqual(draw(475, { variant }))
  })
  it('限制對齊方式與六位十六進位色碼', () => {
    expect(RankPanelPlot.manifest.validate({ ...ranks, ...options })).toBe(true)
    for (const value of ['right', null, 1])
      expect(RankPanelPlot.manifest.validate({ ...ranks, authorAlign: value })).toBe(false)
    for (const value of ['#abcdef', null, [12], [['#123abc']], ['url(#ref)'], ['#abcdef', '#FFF']])
      expect(RankPanelPlot.manifest.validate({ ...ranks, authorColors: value })).toBe(false)
  })
  it('大圖對齊左側時移動圖軸、姓名與長條命中區，窄圖保留左右空間', () => {
    const before = draw(475, {})
    const after = draw(475, { authorAlign: 'left' })
    for (const layer of ['Header', 'Crown', 'SegmentBar', 'Value', 'RowLabel']) {
      expect(after[layer]).toEqual(before[layer].map((shape) => ({ ...shape, x: shape.x - 48.5 })))
    }
    for (const width of [280, 305, 330, 414, 418])
      expect(draw(width, { authorAlign: 'left' })).toEqual(draw(width, {}))
  })
  it('依顯示順序指定來源色，維持情緒色與資料，未指定的組沿用原色', () => {
    const first = draw(475, options, authors.slice(0, 1))
    expect(first.Header.filter((s) => s.dash || s.radius).map((s) => s.stroke)).toEqual(['#71bfbd', '#71bfbd'])
    expect(first.Header.find((s) => s.text)?.fill).toBe('#71bfbd')
    expect(first.RowLabel.find((s) => s.text)?.fill).toBe('#71bfbd')
    expect(first.Value.find((s) => s.text === '90')?.fill).toBe('#71bfbd')
    const frame = draw(475, { authorColors: ['#134abc'] })
    expect(frame.RowLabel.filter((s) => s.text).map((s) => s.fill)).toEqual(['#134abc', '#71BFBD'])
    expect(frame.SegmentBar).toEqual(draw(475, {}).SegmentBar)
  })
})

describe('熱詞網絡的關聯弧線', () => {
  const network = { ...relations, mode: 'network' as const, total: 1000 }
  const linked = { ...network, networkLayout: 'linked' as const }
  const rows = [40, 80, 4, 0, 5].map((v, i) => ({ ...row('id' + i, '', 'keyword', v, i), name: '詞' + i }))
  const relation = links({ 詞0: { 詞0: 40, 詞1: 10, 詞2: 11, 詞4: 12, 缺席: 40 }, 詞1: { 詞0: 40 }, 詞3: { 詞4: 1 } })
  function draw(params: typeof relations, active?: string, source = rows) {
    return prepareRadialRelation(
      {
        width: 740,
        height: 550,
        rows: source,
        params,
        mobile: false,
        reduced: false,
        redraw: () => {},
        assigned: (d, color) => (d.id === 'id0' ? '#113355' : color),
        relation
      },
      () => ({})
    )({ enter: 1, hover: 1, pulse: 0, active, reduced: false })
  }
  it('只套用於選用 linked 的網絡圖', () => {
    expect(relations.networkLayout).toBe('auto')
    expect(RadialRelationPlot.manifest.validate(linked)).toBe(true)
    expect(RadialRelationPlot.manifest.validate({ ...network, networkLayout: 'invalid' })).toBe(false)
    expect(draw(network)).toEqual(draw({ ...network, networkLayout: undefined }))
    expect(draw(network).ArcLink).toHaveLength(0)
    expect(draw(network).Node[0].fill).not.toBe('#113355')
    for (const mode of ['orbit', 'linear', 'radar'] as const)
      expect(draw({ ...linked, mode })).toEqual(draw({ ...network, mode }))
  })
  it('依前一詞的共現比例嚴格大於四分之一連線，略過不存在與零分母的節點', () => {
    const original = draw(linked)
    expect(original.ArcLink).toHaveLength(2)
    expect(original.ArcLink.every((a) => a.opacity === 0.3 && a.path?.includes('A'))).toBe(true)
    expect(original.Node[0].fill).toBe('#113355')
    for (const active of ['id2', 'side:id2']) {
      const frame = draw(linked, active)
      expect(frame.ArcLink.map((a) => a.opacity)).toEqual([1, 0.3])
      const lit = [true, false, true, false, false]
      expect(frame.Node.map((n) => n.opacity === 1)).toEqual([...lit, ...lit])
      expect(frame.SideList.filter((s) => s.text).map((s) => s.opacity === 1)).toEqual(lit)
    }
  })
  it('奇數清單先填右欄，自訂文字色與節點色一致', () => {
    const list = draw(linked).SideList.filter((s) => s.text)
    expect(list.map((s) => s.x > 370)).toEqual([true, true, true, false, false])
    expect(list[0].y).toBe(list[3].y)
    expect(list[0].fill).toBe('#113355')
  })
  it('百分比小於一保留兩位有效小數，先取百分點後再格式化', () => {
    const values = [1, 100, 3000].map((v, i) => ({ ...row('id' + i, '', 'keyword', v, i), name: '詞' + i }))
    const frame = draw({ ...linked, total: 3000 }, undefined, values)
    expect(frame.RelationLabel.slice(0, 3).map((s) => s.text)).toEqual(['0.03%', '3.3%', '100%'])
    expect(frame.RelationLabel[0].fill).toBe('#113355')
  })
})
