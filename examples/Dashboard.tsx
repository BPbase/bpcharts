'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { OrbCharts, type RawDataColumn } from '@orbcharts/core'
import { choose, chooseCardColors, choosePalettes as colors } from '@bpcharts/theme-choose'
import {
  ComparisonPlot,
  ProgressPlot,
  RankPanelPlot,
  SharePlot,
  TrendPlot,
  DotMatrixPlot,
  RadialRelationPlot,
  TimeWindow,
  ChooseLegend,
  StackedLegend,
  ChooseTooltip,
  RankBubblePlot,
  RankBadgePlot,
  evaluationRecipe,
  bucket,
  calendar,
  windowBounds,
  legendLayout,
  type TimeWindowPluginParams,
  type ChooseLegendPluginParams,
  type PickData,
  type TrendPlotPluginParams
} from '@bpcharts/plugin-choose'
import { GalleryNav, Chart, BubbleScale, type Scale } from './Gallery'
import {
  standardCases,
  topics,
  comparisonTopics,
  keys,
  feelingTitles,
  dataFor,
  type Code,
  type StandardCase,
  type Scenario
} from './standard'
import { keywords, topics as topicRows } from './rankings'
import { references } from './references'
import { CardIcon, KeywordFilters } from './CardControls'
import { downloadChart } from './export'

type Renderer = 'svg' | 'canvas'
type CardCode = Code | 'S01' | 'S02' | 'S05'
type Unit = TrendPlotPluginParams['unit']
type Selection = PickData & { part: string }
type Sample = { code: CardCode; zh: string; en: string }
const early: Sample[] = [
  { code: 'S01', zh: '熱詞排行榜', en: 'Keywords' },
  { code: 'S02', zh: '議題排行榜', en: 'Topics' },
  { code: 'S05', zh: '評價分析', en: 'Sentiment analysis' }
]
const samples: Sample[] = [...early, ...standardCases]
const plots = {
  ProgressPlot,
  RankBubblePlot,
  ComparisonPlot,
  RankPanelPlot,
  SharePlot,
  TrendPlot,
  DotMatrixPlot,
  RadialRelationPlot
}
const layouts: Record<string, CardCode[]> = {
  search5: ['S01', 'S02', 'S03', 'S04', 'S05'],
  search10: ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10'],
  compare6: ['C01', 'C02', 'C03', 'C04', 'C05', 'C06'],
  compare8: ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08'],
  compare10: ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10'],
  beta: ['B01', 'B03', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'C09', 'C10']
}
const narrow = ['S03', 'S04', 'S09', 'S10']
const legendName = (s: string) => feelingTitles[keys.findIndex((k) => k === s)] ?? s
const toggle = (list: string[], s: string) => (list.includes(s) ? list.filter((k) => k !== s) : [...list, s])
const findCase = (code: string) => standardCases.find((x) => x.code === code)
const reports = [
  ['normal', '預設資料', 'Default'],
  ['update', '更新數值', 'Update'],
  ['zero', '全部為零', 'All zero'],
  ['empty', '無資料', 'Empty'],
  ['uneven', '不同欄長', 'Unequal rows'],
  ['extra', '更多頻道', 'More channels'],
  ['sparse', '部分熱詞有關聯', 'Partial connections'],
  ['cross', '跨年與缺值', 'Year boundary and gaps'],
  ['legacy', '原版小數樣本', 'Legacy fractions']
] as const

export function Surface({
  sample,
  data,
  params,
  height,
  range,
  legend,
  select
}: {
  /** encoding 隨範例固定，例如情緒的 value.fold；切換範例時重建圖表。 */
  sample: { type: keyof typeof plots; code: string; encoding?: object }
  data: RawDataColumn[]
  params: object
  height: number
  range: TimeWindowPluginSettings
  legend: LegendSettings
  select: (hit: PickData) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const onPick = useRef(select)
  onPick.current = select
  const trend = sample.type === 'TrendPlot' || sample.code === 'D02'
  const current = useRef<{
    chart: OrbCharts
    plot: InstanceType<(typeof plots)[keyof typeof plots]>
    window: InstanceType<typeof TimeWindow>
    legend: InstanceType<typeof ChooseLegend>
    snapshots: string[]
  } | null>(null)
  useEffect(() => {
    const plot = new plots[sample.type](params)
    const window = new TimeWindow(range),
      key = new ChooseLegend(legend)
    const controls = trend
      ? [window, key]
      : sample.code === 'S10'
        ? [new StackedLegend({ top: 60, right: 21 })]
        : []
    const tooltip =
      sample.code === 'D02' ||
      sample.code === 'W02' ||
      !['SharePlot', 'DotMatrixPlot', 'RankBubblePlot'].includes(sample.type)
        ? [new ChooseTooltip()]
        : []
    const chart = new OrbCharts(ref.current!, {
      theme: choose,
      data,
      encoding: sample.encoding ?? {},
      plugins: [plot, ...controls, ...tooltip]
    })
    const subscription = chart.context.event$.subscribe((event) => {
      if ((event.eventName === 'click' || event.eventName === 'drag' || event.eventName === 'zoom') && event.data)
        onPick.current(event.data)
    })
    current.current = {
      chart,
      plot,
      window,
      legend: key,
      snapshots: [data, params, range, legend].map((x) => JSON.stringify(x))
    }
    return () => {
      subscription.unsubscribe()
      chart.destroy()
      if (!trend) {
        window.destroy()
        key.destroy()
      }
      current.current = null
    }
  }, [sample.type, sample.code, trend])
  useEffect(() => {
    const mounted = current.current
    if (!mounted) return
    const sync = () =>
      [data, params, range, legend].forEach((item, i) => {
        const signature = JSON.stringify(item)
        if (mounted.snapshots[i] === signature) return
        mounted.snapshots[i] = signature
        if (i === 0) mounted.chart.setData(data)
        if (i === 1) mounted.plot.updateParams(params)
        if (i === 2 && trend) mounted.window.updateParams(range)
        if (i === 3 && trend) mounted.legend.updateParams(legend)
      })
    if (sample.code !== 'S06') return sync()
    // ResizeObserver reports the taller surface after React updates the expanded flag.
    // Apply both together so the additional bars never enter at the collapsed row spacing.
    const sub = mounted.chart.context.size$.subscribe((size) => {
      if (Math.round(size.height) === height) sync()
    })
    return () => sub.unsubscribe()
  })
  return <div ref={ref} data-part={sample.code} className="bp-part" style={{ height, width: '100%' }} />
}
type TimeWindowPluginSettings = TimeWindowPluginParams
type LegendSettings = ChooseLegendPluginParams
// The same SVG control can live below a chart, a comparison grid or a table.
export function LegendRow({
  settings,
  width,
  toggleKeys
}: {
  settings: LegendSettings
  width: number
  toggleKeys: (keys: string[]) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const active = useRef<InstanceType<typeof ChooseLegend> | null>(null)
  const onToggle = useRef({ toggleKeys, items: settings.items })
  onToggle.current = { toggleKeys, items: settings.items }
  useEffect(() => {
    const key = new ChooseLegend(settings)
    active.current = key
    const chart = new OrbCharts(ref.current!, { theme: choose, data: [], plugins: [key] })
    const sub = chart.context.event$.subscribe(({ eventName, data }) => {
      if (eventName !== 'click') return
      const { items, toggleKeys } = onToggle.current
      if (data?.action === 'toggleGroup') toggleKeys(items.map((item) => item.key))
      else if (data?.action === 'toggle' && data.series) toggleKeys([data.series])
    })
    return () => {
      sub.unsubscribe()
      chart.destroy()
      active.current = null
    }
  }, [])
  useEffect(() => {
    active.current?.updateParams(settings)
  }, [settings])
  const { height } = legendLayout(width, settings.items.length, settings.grouped, settings.variant)
  return (
    <div data-legend={settings.variant} aria-label={settings.title} ref={ref} style={{ height, width: '100%' }} />
  )
}

function MetricSelect({
  value,
  change,
  english
}: {
  value: string
  change: (metric: string) => void
  english: boolean
}) {
  return (
    <select aria-label="情緒篩選" value={value} onChange={(e) => change(e.target.value)}>
      {keys.map((k) => (
        <option key={k} value={k}>
          {english ? (k === 'all' ? 'All sentiments' : k) : k === 'all' ? '全部情緒' : legendName(k)}
        </option>
      ))}
    </select>
  )
}

type PanelProps = {
  sample: StandardCase
  renderer: Renderer
  scenario: Scenario
  select: (e: Selection) => void
  english: boolean
  single: boolean
  sizeScaleType?: Scale
  showRelationPercent: boolean
  barHoverScale: number
  headerMetric?: string
  switchBeta: (code: Code) => void
}

export function StandardPanel({
  sample,
  renderer,
  scenario,
  select,
  english,
  single,
  switchBeta,
  barHoverScale,
  showRelationPercent,
  sizeScaleType = 'area',
  headerMetric
}: PanelProps) {
  const c = sample
  const { code, type } = c
  const [expanded, setExpanded] = useState(false)
  const [order, setOrder] = useState<string>('order' in c.params ? c.params.order : 'input')
  const [sortBy, setSort] = useState(comparisonTopics[0])
  const [hidden, setHidden] = useState<string[]>([])
  const [localMetric, setMetric] = useState('all')
  const metric = headerMetric ?? localMetric
  const [category, setCategory] = useState('all')
  const [unit, setUnit] = useState<Unit>('day')
  const [table, setTable] = useState(false)
  const [win, setWin] = useState([0, -1])
  const [period, setPeriod] = useState('')
  const [width, setWidth] = useState(700)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    watch.observe(panel.current!)
    return () => watch.disconnect()
  }, [])
  const trend = type === 'TrendPlot',
    pk = ['C07', 'C08', 'C09', 'C10'].includes(code),
    isBeta = code.startsWith('B')
  const raw = dataFor(code, scenario, category)
  const data = raw.filter((d) => {
    if (code === 'S03' && category !== 'all' && d.category !== category) return false
    return true
  })
  const dates = Array.from(new Set(data.map((d) => bucket(d.category ?? '', unit)).filter(Boolean))).sort()
  const stamps = dates.length ? calendar(dates[0], dates[dates.length - 1], unit) : []
  const [start, end] = windowBounds(stamps.length, win[0], win[1])
  const periodOptions = Array.from(new Set(data.map((d) => (d.category ?? '').slice(0, unit === 'day' ? 7 : 4)))).sort()
  const legend: LegendSettings = {
    variant: 'trend',
    items: (code === 'S07' ? keys : topics).map((key, i) => ({
      key,
      label: key === 'all' ? '文章總量' : legendName(key),
      color: code === 'S07' ? colors.trend[key as keyof typeof colors.trend] : colors.topics[i]
    })),
    title: code === 'S07' ? '總聲量' : '比較主題',
    grouped: code === 'S07',
    hidden
  }
  const bottom = legendLayout(width, legend.items.length, legend.grouped).height
  const overview = new Map<string, number>()
  if (trend)
    for (const d of data) {
      if (d.series !== data[0].series) continue
      const stamp = bucket(d.category ?? '', unit)
      overview.set(stamp, (overview.get(stamp) ?? 0) + d.value)
    }
  const range: TimeWindowPluginSettings = {
    dates: stamps,
    values: stamps.map((stamp) => overview.get(stamp) ?? ''),
    start,
    end,
    bottom
  }
  const startDay = stamps[start] ?? '',
    endDay = stamps[end] ?? ''
  const settings: Record<string, unknown> = { ...c.params, graphicRenderer: renderer }
  if (type === 'ComparisonPlot' || type === 'RankPanelPlot') settings.barHoverScale = barHoverScale
  if (type === 'ComparisonPlot') Object.assign(settings, { order, metric, sortBy, hidden })
  if (type === 'RankPanelPlot') Object.assign(settings, { expanded, filter: metric })
  if (type === 'SharePlot') Object.assign(settings, { metric })
  if (type === 'RadialRelationPlot')
    Object.assign(settings, {
      hidden,
      category,
      ...(code === 'S04'
        ? { mode: category === 'all' ? 'orbit' : 'linear', showRelationPercent, sizeScaleType }
        : {})
    })
  if (type === 'DotMatrixPlot')
    Object.assign(settings, {
      sizeScaleType,
      period: periodOptions.includes(period) ? period : '',
      unit,
      expanded,
      hidden
    })
  if (trend) Object.assign(settings, { unit, start: startDay, end: endDay, hidden, footer: bottom + 144 })
  const apply = (hit: PickData) => {
    if (hit.action === 'pan' && hit.range) {
      const [a, b] = hit.range
      const delta = Math.max(
        -a,
        Math.min(stamps.length - 1 - b, Math.round((hit.ratio ?? 0) * (stamps.length - 1)))
      )
      setWin([a + delta, b + delta])
    }
    if (hit.action === 'expand' || hit.action === 'collapse') setExpanded(hit.action === 'expand')
    if (hit.action === 'toggle' && hit.series) setHidden((old) => toggle(old, hit.series!))
    if ((hit.action === 'start' || hit.action === 'end') && hit.ratio !== undefined) {
      const index = Math.round(hit.ratio * Math.max(0, stamps.length - 1))
      setWin(hit.action === 'start' ? [Math.min(index, end), end] : [start, Math.max(index, start)])
    }
    if (!hit.action) select({ ...hit, part: code })
  }
  const label = (zh: string, en: string) => (english ? en : zh)
  let height = c.height as number
  if (trend) height = 644 + bottom
  if (code === 'C03')
    height = 300 * Math.ceil(data.length / Math.min(3, Math.max(1, Math.floor(width / 180)))) || 250
  if (code === 'S06' && expanded) height += Math.max(0, data.length - 5) * 82
  if (code === 'S08' && expanded) height = 905
  if (code === 'C09' && width < 540) height = 480
  if (code === 'C10' && width < 620) height = 500
  if (code === 'S04' && category !== 'all') height = 580
  if (code === 'S03' && category !== 'all') height = 200
  if (!data.length) height = 165
  const classes = ['S03', 'S04', 'H01'].includes(code)
  const options = code === 'S07' ? keys : topics
  const filtered = options.filter((s) => !hidden.includes(s))
  const showMetric = ['S03', 'C02', 'C03', 'C07', 'C08', 'S10', 'S06'].includes(code)
  const names = (key: string) => (english ? key : legendName(key))
  const dateSelect = (side: 0 | 1) => (
    <select
      aria-label={side ? '結束時間' : '開始時間'}
      value={side ? end : start}
      onChange={(e) => setWin(side ? [start, +e.target.value] : [+e.target.value, end])}
    >
      {stamps.map((s, i) => (
        <option key={s} value={i} disabled={side ? i < start : i > end}>
          {s}
        </option>
      ))}
    </select>
  )
  const toggleKeys = (items: string[]) =>
    setHidden((prev) => {
      const group = new Set(items)
      return items.some((key) => !prev.includes(key))
        ? [...new Set([...prev, ...items])]
        : prev.filter((key) => !group.has(key))
    })
  const legendPad = width < 540 ? 12 : isBeta ? 39 : code === 'C07' || code === 'C08' ? 76 : 41
  const legends: LegendSettings[] = []
  if (pk || isBeta) {
    const items = pk ? comparisonTopics : [...topics].reverse()
    legends.push({
      variant: pk ? 'comparison' : 'filter',
      grouped: false,
      hidden,
      title: pk ? label('點選比較主題', 'Select comparison topics') : label('主題篩選', 'Filter topics'),
      items: items.map((key, i) => ({ key, label: key, color: pk ? colors.topics[i] : colors.betaLegend[i] }))
    })
    if (isBeta && code !== 'B01')
      legends.push({
        variant: 'filter',
        grouped: false,
        hidden,
        title: label('情緒篩選', 'Filter sentiment'),
        items: keys.slice(1).map((key) => ({ key, label: names(key), color: colors.beta[key] }))
      })
  }
  return (
    <div className={'bp-standard-panel' + (trend ? ' bp-trend' : '')} ref={panel}>
      <div className="bp-options">
        {isBeta && single && (
          <select
            aria-label="Beta 圖型"
            value={code}
            onChange={(e) => {
              switchBeta(e.target.value as Code)
              setHidden([])
            }}
          >
            {standardCases
              .filter((x) => x.code.startsWith('B'))
              .map((b) => (
                <option key={b.code} value={b.code}>
                  {english ? b.en : b.zh}
                </option>
              ))}
          </select>
        )}
        {type === 'ComparisonPlot' && (
          <select aria-label="排序" value={order} onChange={(e) => setOrder(e.target.value)}>
            <option value="input">{label('原始順序', 'Original')}</option>
            <option value="desc">{label('由大到小', 'Descending')}</option>
            <option value="asc">{label('由小到大', 'Ascending')}</option>
          </select>
        )}
        {['C07', 'C08'].includes(code) && (
          <select
            aria-label="排序主題"
            value={sortBy}
            onChange={(e) => {
              setSort(e.target.value)
              setOrder('desc')
            }}
          >
            {comparisonTopics.map((i) => (
              <option key={i}>{i}</option>
            ))}
          </select>
        )}
        {showMetric && headerMetric === undefined && (
          <MetricSelect value={metric} change={setMetric} english={english} />
        )}
        {(trend || code === 'S08') && (
          <select
            aria-label="時間粒度"
            value={unit}
            onChange={(e) => {
              setUnit(e.target.value as Unit)
              setPeriod('')
              setWin([0, -1])
            }}
          >
            {(['hour', 'day', 'month', 'quarter', 'year'] as const).map((k, i) =>
              !trend && i !== 1 && i !== 2 ? null : (
                <option key={k} value={k}>
                  {english ? k : ['時', '日', '月', '季', '年'][i]}
                </option>
              )
            )}
          </select>
        )}
        {code === 'S08' && (
          <select
            aria-label="日曆區間"
            value={(settings.period as string) || periodOptions[0] || ''}
            onChange={(e) => setPeriod(e.target.value)}
          >
            {periodOptions.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
        {trend && (
          <>
            <button
              aria-label={table ? label('切換圖表', 'Chart') : label('切換列表', 'Table')}
              onClick={() => setTable(!table)}
            >
              {table ? label('切換圖表顯示', 'Chart') : label('切換列表顯示', 'Table')}
            </button>
          </>
        )}
      </div>
      {trend && !table && data.length > 0 && (
        <div className="bp-trend-dates">
          {dateSelect(0)}
          <span>{label('至', 'to')}</span>
          {dateSelect(1)}
          {(start !== 0 || end !== stamps.length - 1) && (
            <button onClick={() => setWin([0, -1])}>{label('完整區間', 'Reset')}</button>
          )}
        </div>
      )}
      {trend && table ? (
        <div className="bp-tabular">
          <table>
            <thead>
              <tr>
                <th>{label('時間', 'Date')}</th>
                {filtered.map((k) => (
                  <th key={k}>{names(k)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stamps.slice(start, end + 1).map((date) => (
                <tr key={date}>
                  <td>{date}</td>
                  {filtered.map((s) => {
                    const subset = data.filter((d) => d.series === s && bucket(d.category ?? '', unit) === date)
                    return (
                      <td key={s}>
                        {subset.length ? (
                          <button
                            onClick={() =>
                              apply({
                                id: date + s,
                                name: s,
                                date,
                                series: s,
                                value: subset.reduce((n, d) => n + d.value!, 0)
                              })
                            }
                          >
                            {subset.reduce((n, d) => n + d.value!, 0)}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <LegendRow settings={legend} width={Math.max(1, width - 24)} toggleKeys={toggleKeys} />
        </div>
      ) : (
        <Surface
          sample={c}
          data={data}
          params={settings}
          height={height}
          range={range}
          legend={data.length ? legend : { ...legend, items: [] }}
          select={apply}
        />
      )}
      {legends.length > 0 && raw.length > 0 && (
        <div className="bp-legend-rows" style={{ paddingInline: legendPad }}>
          {legends.map((settings) => (
            <LegendRow
              key={settings.title}
              settings={settings}
              width={Math.max(1, width - 2 * legendPad)}
              toggleKeys={toggleKeys}
            />
          ))}
        </div>
      )}
      {classes && <KeywordFilters category={category} change={setCategory} english={english} />}
      {code === 'H01' && <small>{label('僅供展示', 'Demonstration only')}</small>}
    </div>
  )
}

function EarlyPanel({
  code,
  renderer,
  scenario,
  select
}: {
  code: CardCode
  renderer: Renderer
  scenario: Scenario
  select: (hit: Selection) => void
}) {
  const [expanded, setExpanded] = useState({})
  const empty = scenario === 'empty',
    zero = scenario === 'zero',
    update = scenario === 'update'
  const val = (n: number) => (empty || zero ? 0 : update ? Math.floor(n * 0.7) : n)
  if (empty) return <div className="bp-status">沒有搜尋結果。</div>
  if (code === 'S01' || code === 'S02') {
    const word = code === 'S01'
    const params = { graphicRenderer: renderer }
    const data = word
      ? keywords().map((d) => ({ ...d, value: val(d.value) }))
      : topicRows(5, zero ? 'zero' : 'sample').map((d) => ({ ...d, value: val(d.value) }))
    return (
      <Chart
        spec={{
          id: code,
          type: word ? 'RankBubblePlot' : 'RankBadgePlot',
          data,
          params,
          height: word ? 535 : 600,
          create: () => (word ? new RankBubblePlot(params) : new RankBadgePlot(params))
        }}
        select={select}
      />
    )
  }
  const part = (count: number) => ({
    count: val(count),
    words: keywords().map((d) => ({ ...d, value: val(d.value) }))
  })
  const parts = evaluationRecipe(
    { positive: part(420), neutral: part(update ? 650 : 350), negative: part(230) },
    { graphicRenderer: renderer, expanded }
  )
  return (
    <div className="bp-analysis">
      {['ProgressPlot', 'RankPanelPlot'].map((type, i) => (
        <div key={type} className={i ? 'bp-panel-row' : 'bp-ring-row'}>
          {parts
            .filter((s) => s.type === type)
            .map((s) => (
              <Chart
                key={s.id}
                spec={s}
                select={(e) => {
                  if (e.action && e.emotion)
                    setExpanded((old) => ({ ...old, [e.emotion!]: e.action === 'expand' }))
                  else select(e)
                }}
              />
            ))}
        </div>
      ))}
    </div>
  )
}
export function Dashboard({
  id,
  base,
  english = false,
  playground,
  paletteLink
}: {
  id: string
  base: string
  english?: boolean
  playground?: string
  paletteLink?: boolean
}) {
  const t = (zh: string, en: string) => (english ? en : zh)
  const initial = standardCases.find((c) => c.id === id)
  const [layout, setLayout] = useState('compare6')
  const [codes, setCodes] = useState<CardCode[]>(initial ? [initial.code] : layouts.compare6)
  const direct = initial ? findCase(codes[0]) : undefined
  const [sizeScaleType, setScale] = useState<Scale>('area')
  const [showRelationPercent, setShowRelationPercent] = useState(true)
  const [barHoverScale, setBarHoverScale] = useState(1)
  const [headerMetric, setHeaderMetric] = useState('all')
  const inHeader = direct && ['S06', 'S10', 'C03'].includes(direct.code)
  const [scenario, setScenario] = useState<Scenario>('normal')
  const [renderer, setRenderer] = useState<Renderer>('svg')
  const [reference, setReference] = useState(false)
  const [picked, setPicked] = useState<Selection>()
  const [failure, setFailure] = useState<CardCode>()
  const [accents, setAccents] = useState<Partial<Record<CardCode, string>>>({})
  const grid = useRef<HTMLDivElement>(null)
  const title = (c: Sample) => (english ? c.en : c.zh)
  const move = (i: number, to: number) => {
    const order = codes.slice()
    order.splice(to, 0, ...order.splice(i, 1))
    setCodes(order)
  }
  const save = async (el: HTMLElement, name: string) => {
    setDownloadError('')
    try {
      await downloadChart(el, name)
    } catch {
      setDownloadError(t('沒有可匯出的圖形，請切回圖表後重試。', 'No chart available. Switch back to chart view.'))
    }
  }
  const [downloadError, setDownloadError] = useState('')
  const scenarios = reports.filter(
    ([v]) =>
      !direct ||
      ['normal', 'empty', 'zero', 'update'].includes(v) ||
      (v === 'cross' && ['S07', 'C04', 'S08'].includes(direct.code)) ||
      (v === 'uneven' && ['S10', 'C05', 'C06'].includes(direct.code)) ||
      (v === 'legacy' && ['C09', 'C10'].includes(direct.code)) ||
      (v === 'sparse' && direct.code === 'S04') ||
      (v === 'extra' && direct.code === 'S08')
  )
  return (
    <section className="bp-gallery bp-dashboard">
      <GalleryNav base={base} english={english} paletteLink={paletteLink} />
      <header className="bp-gallery-heading">
        <div>
          <div className="bp-kicker">{direct ? direct.code + '　/　' + direct.type : 'BPCharts　/　Choose'}</div>
          <h1>{direct ? title(direct) : t('搜尋與比較', 'Search and comparison')}</h1>
        </div>
        {direct && playground && (
          <a href={playground + '/' + direct.id + '?theme=choose'}>{t('在遊樂場編輯', 'Edit in playground')} ↗</a>
        )}
      </header>
      <nav className="bp-catalog">
        {['S', 'C', 'B', 'H'].map((prefix, i) => (
          <details key={prefix} open={direct ? direct.code.startsWith(prefix) : i === 1}>
            <summary>
              {(english ? ['Search', 'Compare', 'Beta', 'Archive'] : ['搜尋', '比較', '比較 Beta', '展示'])[i]}
            </summary>
            <div>
              {standardCases
                .filter((c) => c.code.startsWith(prefix))
                .map((c) => (
                  <a key={c.code} aria-current={c === direct ? 'page' : undefined} href={base + '/' + c.id}>
                    {title(c)}
                  </a>
                ))}
            </div>
          </details>
        ))}
      </nav>
      <div className="bp-tools">
        {!direct && (
          <select
            aria-label="版面"
            value={layout}
            onChange={(e) => {
              setLayout(e.target.value)
              setCodes(layouts[e.target.value])
              setFailure(undefined)
              setPicked(undefined)
            }}
          >
            {Object.keys(layouts).map((k, i) => (
              <option key={k} value={k}>
                {english ? k : ['搜尋 5 張', '搜尋 10 張', '比較 6 張', '比較 8 張', '比較 10 張', 'Beta 自訂'][i]}
              </option>
            ))}
          </select>
        )}
        <div className="bp-switch">
          {(['svg', 'canvas'] as const).map((r) => (
            <button key={r} aria-pressed={renderer === r} onClick={() => setRenderer(r)}>
              {r === 'svg' ? 'SVG' : 'Canvas'}
            </button>
          ))}
        </div>
        <select
          aria-label="資料情境"
          value={scenario}
          onChange={(e) => {
            setPicked(undefined)
            setScenario(e.target.value as Scenario)
          }}
        >
          {scenarios.map(([key, zh, en]) => (
            <option key={key} value={key}>
              {t(zh, en)}
            </option>
          ))}
        </select>
        {direct && ['S04', 'S08', 'C09'].includes(direct.code) && (
          <BubbleScale value={sizeScaleType} change={setScale} english={english} />
        )}
        {direct?.code === 'S04' && (
          <select
            aria-label="關聯百分比"
            value={String(showRelationPercent)}
            onChange={(e) => setShowRelationPercent(e.target.value === 'true')}
          >
            <option value="true">{t('綜合圖顯示關聯百分比', 'Show orbit percentages')}</option>
            <option value="false">{t('綜合圖隱藏關聯百分比', 'Hide orbit percentages')}</option>
          </select>
        )}
        {direct && (direct.type === 'ComparisonPlot' || direct.type === 'RankPanelPlot') && (
          <select
            aria-label="滑入粗細"
            value={barHoverScale}
            onChange={(e) => setBarHoverScale(Number(e.target.value))}
          >
            <option value={1}>{t('滑入維持粗細', 'Keep bar width')}</option>
            <option value={1.4}>{t('滑入加粗 40%', 'Thicken by 40%')}</option>
          </select>
        )}
        {direct ? (
          <label>
            <input type="checkbox" checked={reference} onChange={(e) => setReference(e.target.checked)} />
            {t('原版對照', 'Reference')}
          </label>
        ) : (
          <>
            <select
              aria-label="模擬失敗"
              value={failure ?? ''}
              onChange={(e) => setFailure((e.target.value as CardCode) || undefined)}
            >
              <option value="">{t('模擬單卡失敗', 'Simulate failure')}</option>
              {codes.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <button disabled={!codes.length} onClick={() => save(grid.current!, 'choose-' + layout)}>
              {t('整組下載 PNG', 'Download all')}
            </button>
          </>
        )}
      </div>
      {layout === 'beta' && !direct && (
        <div className="bp-settings">
          {standardCases
            .filter((c) => c.code.startsWith('B') || (c.code.startsWith('C') && c.code > 'C02'))
            .map((c) => (
              <label key={c.code}>
                <input
                  type="checkbox"
                  checked={codes.includes(c.code)}
                  onChange={() =>
                    setCodes((old) => (old.includes(c.code) ? old.filter((k) => k !== c.code) : [...old, c.code]))
                  }
                />
                {title(c)}
              </label>
            ))}
        </div>
      )}
      {downloadError && <div role="alert">{downloadError}</div>}
      <div className="bp-event" aria-live="polite">
        {picked
          ? [picked.part, picked.topic, picked.name, picked.item, picked.date, picked.emotion, picked.value]
              .filter((x) => x !== undefined)
              .join(' · ')
          : t('點選圖形查看明細事件', 'Select a mark for details')}
      </div>
      {picked && (
        <details className="bp-spec">
          <summary>{t('明細參數', 'Event payload')}</summary>
          <pre>{JSON.stringify(picked, null, 2)}</pre>
        </details>
      )}
      <div ref={grid} className={'bp-grid ' + (direct ? 'bp-single' : '')}>
        {!codes.length && <div className="bp-status">{t('請選擇圖表', 'Select a chart')}</div>}
        {codes.map((code, i) => {
          const sample = findCase(code)
          const entry = samples.find((c) => c.code === code)!
          const color = accents[code] ?? chooseCardColors[code]
          return (
            <article
              key={direct && code.startsWith('B') ? 'beta' : code}
              data-card={code}
              className={'bp-original-card ' + (narrow.includes(code) ? 'bp-half' : '')}
              style={{ '--bp-accent': color } as CSSProperties}
            >
              <div className="bp-card-head">
                <span className="bp-symbol">
                  <CardIcon code={code} />
                </span>
                <strong>{title(entry)}</strong>
                {inHeader && <MetricSelect value={headerMetric} change={setHeaderMetric} english={english} />}
                {!direct && (
                  <>
                    <input
                      aria-label={code + ' 重點色'}
                      type="color"
                      value={color}
                      onChange={(e) => setAccents({ ...accents, [code]: e.target.value })}
                    />
                    <button aria-label={code + ' 上移'} disabled={!i} onClick={() => move(i, i - 1)}>
                      ↑
                    </button>
                    <button
                      aria-label={code + ' 下移'}
                      disabled={i === codes.length - 1}
                      onClick={() => move(i, i + 1)}
                    >
                      ↓
                    </button>
                  </>
                )}
                <button
                  aria-label={code + ' 下載 PNG'}
                  onClick={(e) => save(e.currentTarget.closest('article')!, code)}
                >
                  <CardIcon code="download" />
                </button>
              </div>
              {failure === code ? (
                <div className="bp-status" role="alert">
                  {t('此圖載入失敗', 'Chart unavailable')}{' '}
                  <button onClick={() => setFailure(undefined)}>{t('重試', 'Retry')}</button>
                </div>
              ) : sample ? (
                <StandardPanel
                  sample={sample}
                  renderer={renderer}
                  scenario={scenario}
                  select={setPicked}
                  english={english}
                  single={!!direct}
                  barHoverScale={barHoverScale}
                  sizeScaleType={sizeScaleType}
                  showRelationPercent={showRelationPercent}
                  headerMetric={inHeader ? headerMetric : undefined}
                  switchBeta={(code) => {
                    setCodes([code])
                    setPicked(undefined)
                  }}
                />
              ) : (
                <EarlyPanel code={code} renderer={renderer} scenario={scenario} select={setPicked} />
              )}
            </article>
          )
        })}
      </div>
      {direct && ['C09', 'C10'].includes(direct.code) && scenario === 'legacy' && (
        <p>{t('目前使用原版的 0.3% 等小數樣本。', 'Using the original fractional percentages.')}</p>
      )}
      {direct && reference && (
        <figure>
          <figcaption>{t('蛛思原版 · 合成資料', 'Original · synthetic data')}</figcaption>
          <img alt={title(direct)} src={references[direct.code].src} />
        </figure>
      )}
    </section>
  )
}
