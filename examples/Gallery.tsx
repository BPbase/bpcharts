'use client'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { OrbCharts, type RawDataColumn } from '@orbcharts/core'
import { choose, choosePalettes as palette, type Emotion } from '@bpcharts/theme-choose'
import {
  RankBubblePlot,
  RankBadgePlot,
  ProgressPlot,
  RankPanelPlot,
  evaluationRecipe,
  badgeLayout,
  keywordClassic,
  keywordBubble,
  topicClassic,
  topicWeighted,
  badgeDefaults,
  type PickData
} from '@bpcharts/plugin-choose'
import { charts, keywords, topics, type Pattern, type ExampleId } from './rankings'
import { CardIcon, KeywordFilters } from './CardControls'
import { downloadChart } from './export'
import originalWords from './reference/S01.png'
import originalTopics from './reference/S02.png'
import originalEvaluation from './reference/S05.png'

type Options = { base: string; english?: boolean; playground?: string; paletteLink?: boolean }
type SeriesPlot =
  | RankBubblePlotInstance
  | InstanceType<typeof RankBadgePlot>
  | InstanceType<typeof ProgressPlot>
  | InstanceType<typeof RankPanelPlot>
type RankBubblePlotInstance = InstanceType<typeof RankBubblePlot>
type Part = {
  id: string
  type: string
  data: RawDataColumn[]
  /** 範例資料的 Encoding，例如情緒的 value.fold 或成長倍數的 value.from。更新時以深層合併套用。 */
  encoding?: object
  params: object
  create: () => SeriesPlot
  width?: number
  height: number
}
type Selection = PickData & { part: string }

export function Chart({ spec, select }: { spec: Part; select: (event: Selection) => void }) {
  const node = useRef<HTMLDivElement>(null)
  const handler = useRef({ select, part: spec.id })
  handler.current = { select, part: spec.id }
  const current = useRef<{
    chart: OrbCharts
    plugin: SeriesPlot
    data: string
    params: string
    encoding: string
  } | null>(null)
  useEffect(() => {
    const plugin = spec.create()
    const chart = new OrbCharts(node.current!, {
      data: spec.data,
      encoding: spec.encoding ?? {},
      theme: choose,
      plugins: [plugin]
    })
    const sub = chart.context.event$.subscribe((e) => {
      if (e.eventName === 'click' && e.data) handler.current.select({ ...e.data, part: handler.current.part })
    })
    current.current = {
      chart,
      plugin,
      data: JSON.stringify(spec.data),
      params: JSON.stringify(spec.params),
      encoding: JSON.stringify(spec.encoding ?? {})
    }
    return () => {
      sub.unsubscribe()
      chart.destroy()
      current.current = null
    }
  }, [spec.type])
  useEffect(() => {
    const active = current.current
    if (!active) return
    const data = JSON.stringify(spec.data),
      params = JSON.stringify(spec.params),
      encoding = JSON.stringify(spec.encoding ?? {})
    if (encoding !== active.encoding) {
      active.chart.updateEncoding(spec.encoding ?? {})
      active.encoding = encoding
    }
    if (data !== active.data) {
      active.chart.setData(spec.data)
      active.data = data
    }
    if (params !== active.params) {
      active.plugin.updateParams(spec.params)
      active.params = params
    }
  }, [spec])
  return (
    <div
      ref={node}
      data-part={spec.id}
      className="bp-part"
      style={{ width: spec.width || '100%', height: spec.height }}
    />
  )
}

/** paletteLink 為 false 時不顯示「色票」連結（官網沒有色票頁） */
export function GalleryNav({ base, english, active, paletteLink = true }: { base: string; english?: boolean; active?: ExampleId; paletteLink?: boolean }) {
  return (
    <nav className="bp-examples" aria-label={english ? 'Choose examples' : '蛛思範例'}>
      {paletteLink && (
        <a href={base} aria-current={!active ? 'page' : undefined}>
          {english ? 'Palette' : '色票'}
        </a>
      )}
      <a href={base + '/dashboard'}>{english ? 'Standard charts · Dashboard' : '標準圖表・組合測試'}</a>
      <a href={base + '/article'}>{english ? 'Articles, service and demos' : '文章・服務・展示'}</a>
      <a href={base + '/lab'}>{english ? 'Lab and widgets' : 'Lab・嵌入版'}</a>
      {charts.map((item) => (
        <a key={item.id} href={base + '/' + item.id} aria-current={item.id === active ? 'page' : undefined}>
          {english ? item.en : item.zh}
        </a>
      ))}
    </nav>
  )
}

const emotionalLabels = { positive: '正面', neutral: '中立', negative: '負面' }
const positiveOrNegative = ['positive', 'negative'] as const
const initialCounts = { positive: 420, neutral: 350, negative: 230 }
const emotionKeys = Object.keys(initialCounts) as Emotion[]

export function Gallery({ id, base, english, playground, paletteLink }: Options & { id: ExampleId }) {
  const t = (zh: string, en: string) => (english ? en : zh)
  const item = charts.find((c) => c.id === id)!
  const bubble = id.startsWith('keyword')
  const badge = id.startsWith('topic')
  const analysis = !bubble && !badge
  const [renderer, setRenderer] = useState<'svg' | 'canvas'>('svg')
  const [amount, setAmount] = useState(bubble ? 10 : 5)
  const [pattern, setPattern] = useState<Pattern>('sample')
  const [metric, setMetric] = useState<'growth' | 'count'>('count')
  const [category, setCategory] = useState('all')
  const [list, setList] = useState(false)
  const [weighted, setWeighted] = useState(id === 'keyword-bubble' || id === 'topic-weighted')
  const [sizeScaleType, setScale] = useState<'radius' | 'area'>('area')
  const [compare, setCompare] = useState(false)
  const [reference, setReference] = useState(false)
  const [emotion, setEmotion] = useState<Emotion>('positive')
  const [counts, setCounts] = useState(initialCounts)
  const [expanded, setExpanded] = useState({ positive: false, negative: false })
  const [extraction, setExtraction] = useState('評價用詞')
  const [emptyList, setEmptyList] = useState(false)
  const [minSize, setMin] = useState(95),
    [maxSize, setMax] = useState(190)
  const [minColor, setMinColor] = useState<string>(palette.badge.fill),
    [maxColor, setMaxColor] = useState<string>(palette.badge.fill)
  const [event, setEvent] = useState<Selection>()
  const [error, setError] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1000)
  const [mobile, setMobile] = useState(false)
  useEffect(() => {
    const media = window.matchMedia('(max-width:767px)')
    const check = () => setMobile(media.matches)
    check()
    media.addEventListener('change', check)
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(root.current!)
    return () => {
      media.removeEventListener('change', check)
      observer.disconnect()
    }
  }, [])
  const original = bubble ? originalWords : badge ? originalTopics : originalEvaluation
  const select = (hit: Selection) => {
    setEvent(hit)
    if (hit.action && hit.emotion) setExpanded((old) => ({ ...old, [hit.emotion!]: hit.action === 'expand' }))
  }
  const data = keywords(amount)
    .filter((d) => category === 'all' || category === d.category)
    .map((d, i) => ({ ...d, score: (amount - i) * 1.37 }))
  // 成長倍數改讀 score 欄位。updateEncoding 會深層合併，兩種狀態都明寫 value.from。
  const keywordEncoding = { value: { from: metric === 'growth' ? 'score' : 'value' } }
  const articleData = (role: Emotion) => ({
    count: counts[role],
    words: (role === 'positive' && emptyList
      ? []
      : keywords(extraction === '評價用詞' ? 10 : role === 'positive' ? 8 : 6)
    ).map((row, i) => ({ ...row, name: extraction === '評價用詞' ? row.name : keywords(20)[i + 9].name }))
  })
  const recipe = evaluationRecipe(
    { positive: articleData('positive'), neutral: articleData('neutral'), negative: articleData('negative') },
    { expanded, extraction, graphicRenderer: renderer }
  )
  const parts: Part[] = recipe.filter(
    (part) => id === 'evaluation' || part.id === emotion + (id === 'progress' ? 'Share' : 'Words')
  )
  function ranking(byValue: boolean, scale: 'area' | 'radius', available: number): Part {
    if (bubble && list) {
      const params = { graphicRenderer: renderer, variant: 'keyword' as const, metric }
      const columns = Math.max(1, Math.min(Math.ceil(data.length / 20), Math.floor(available / 240)))
      const rows = columns === 1 ? data.length : Math.max(20, data.length - 20 * (columns - 1))
      return {
        id: 'keyword-list',
        type: 'RankPanelPlot',
        data,
        encoding: keywordEncoding,
        params,
        create: () => new RankPanelPlot(params),
        height: Math.max(100, rows * 35)
      }
    }
    if (bubble) {
      const params = {
        ...(byValue ? keywordBubble : keywordClassic),
        sizeScaleType: scale,
        graphicRenderer: renderer,
        metric
      }
      return {
        id: byValue ? 'keyword-bubble' : 'keyword-classic',
        type: 'RankBubblePlot',
        data,
        encoding: keywordEncoding,
        params,
        create: () => new RankBubblePlot(params),
        height: mobile ? 350 : compare ? 480 : 650
      }
    }
    const rows = topics(amount, pattern)
    const params = {
      ...badgeDefaults,
      ...(byValue ? topicWeighted : topicClassic),
      graphicRenderer: renderer,
      sizeScaleType: scale,
      minSize,
      maxSize,
      minFill: { ...badgeDefaults.minFill, color: minColor },
      maxFill: { ...badgeDefaults.maxFill, color: maxColor }
    }
    // 同一議題的熱詞列合併為一個徽章，版面依議題數計算。
    const badges = rows.filter((r, i) => rows.findIndex((o) => o.series === r.series) === i)
    const layout = badgeLayout(
      badges.map((r) => r.value),
      params,
      Math.floor(available),
      mobile
    )
    return {
      id: byValue ? 'topic-' + scale : 'topic-classic',
      type: 'RankBadgePlot',
      data: rows,
      params,
      create: () => new RankBadgePlot(params),
      height: Math.max(180, layout.height + (mobile || compare ? 60 : 250))
    }
  }
  const columns = compare && !list && !analysis && width >= 760 ? (bubble ? 2 : 3) : 1
  const plotWidth = columns === 1 ? width : (width - 16 * (columns - 1)) / columns
  const variants = analysis
    ? []
    : !compare || list
      ? [ranking(weighted, sizeScaleType, width)]
      : [
          ranking(false, sizeScaleType, plotWidth),
          ranking(true, bubble ? sizeScaleType : 'radius', plotWidth),
          ...(!bubble ? [ranking(true, 'area', plotWidth)] : [])
        ]
  const current = analysis
    ? id
    : bubble
      ? weighted
        ? 'keyword-bubble'
        : 'keyword-classic'
      : weighted
        ? 'topic-weighted'
        : 'topic-classic'
  const activeCase = charts.find((c) => c.id === current)!
  const accent = bubble || badge ? palette.keyword.keyword : palette.ring.positive
  const title = bubble ? '熱詞排行榜' : badge ? '議題排行榜' : item.zh
  const shown = analysis ? parts : variants
  const pick = (key: Emotion, value: number) =>
    setCounts((old) => ({ ...old, [key]: Math.max(0, Math.min(9999999, value)) }))
  return (
    <section className="bp-gallery">
      <GalleryNav base={base} active={current} english={english} paletteLink={paletteLink} />
      <header className="bp-gallery-heading">
        <div>
          <div className="bp-kicker">BPCharts　/　{item.type}</div>
          <h1>{compare ? t(title + '・版本比較', 'Compare layouts') : english ? activeCase.en : activeCase.zh}</h1>
        </div>
        {playground && id !== 'evaluation' && (
          <a href={playground + '/' + current + '?theme=choose'}>{t('在遊樂場編輯', 'Edit in playground')} ↗</a>
        )}
      </header>
      <div className="bp-tools">
        {!analysis && (
          <>
            <div className="bp-switch">
              {[false, true].map((v) => (
                <button
                  key={String(v)}
                  aria-pressed={weighted === v && !compare}
                  onClick={() => {
                    setWeighted(v)
                    setCompare(false)
                    setList(false)
                  }}
                >
                  {v ? t('資料版', 'Weighted') : bubble ? t('固定版', 'Classic') : t('名次版', 'Rank')}
                </button>
              ))}
              <button
                aria-pressed={compare}
                onClick={() => {
                  setCompare(!compare)
                  setList(false)
                }}
              >
                {t('並排比較', 'Compare')}
              </button>
            </div>
            <label>
              {t('筆數', 'Items')}
              <select value={amount} onChange={(e) => setAmount(+e.target.value)}>
                {(bubble ? [0, 1, 2, 5, 10, 20, 21, 30, 60, 75] : [0, 1, 2, 3, 5, 7, 10]).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            {badge && (
              <select
                aria-label="資料情境"
                value={pattern}
                onChange={(e) => setPattern(e.target.value as Pattern)}
              >
                {['sample', 'equal', 'zero', 'skew', 'long'].map((k, i) => (
                  <option key={k} value={k}>
                    {english ? k : ['一般資料', '等值', '全零', '極端偏斜', '長詞'][i]}
                  </option>
                ))}
              </select>
            )}
            {((weighted && !compare) || (compare && bubble)) && (
              <BubbleScale value={sizeScaleType} change={setScale} english={english} />
            )}
          </>
        )}
        {analysis && id !== 'evaluation' && (
          <select aria-label="情緒" value={emotion} onChange={(e) => setEmotion(e.target.value as Emotion)}>
            {(id === 'progress' ? emotionKeys : positiveOrNegative).map((key) => (
              <option key={key} value={key}>
                {english ? key : emotionalLabels[key]}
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
        <label>
          <input type="checkbox" checked={reference} onChange={(e) => setReference(e.target.checked)} />
          {t('原版對照', 'Reference')}
        </label>
      </div>
      {badge && (
        <div className="bp-settings">
          {(['max', 'min'] as const).map((key) => {
            const big = key === 'max'
            return (
              <label key={key}>
                {big ? t('最大', 'Max') : t('最小', 'Min')}
                <input
                  type="range"
                  min={big ? minSize : 48}
                  max={big ? 260 : maxSize}
                  value={big ? maxSize : minSize}
                  onChange={(e) => (big ? setMax : setMin)(+e.target.value)}
                />
                {big ? maxSize : minSize}px
                <input
                  aria-label={big ? '最大底色' : '最小底色'}
                  type="color"
                  value={big ? maxColor : minColor}
                  onChange={(e) => (big ? setMaxColor : setMinColor)(e.target.value)}
                />
              </label>
            )
          })}
        </div>
      )}
      {analysis && (
        <div className="bp-settings">
          {emotionKeys.map((key) => (
            <label key={key}>
              {english ? key : emotionalLabels[key]}
              <input
                type="number"
                min={0}
                max={9999999}
                value={counts[key]}
                onChange={(e) => pick(key, +e.target.value)}
              />
            </label>
          ))}
          {id !== 'progress' && (
            <label>
              <input type="checkbox" checked={emptyList} onChange={(e) => setEmptyList(e.target.checked)} />
              {t('清空正面榜', 'Empty positive list')}
            </label>
          )}
        </div>
      )}
      <div className="bp-original-card" style={{ '--bp-accent': accent } as CSSProperties}>
        <div className="bp-card-head">
          <span className="bp-symbol">
            <CardIcon code={analysis ? 'S05' : 'S01'} />
          </span>
          <strong>{title}</strong>
          {bubble && (
            <select
              aria-label="熱詞排序"
              value={metric}
              onChange={(e) => setMetric(e.target.value as 'count' | 'growth')}
            >
              <option value="count">熱門</option>
              <option value="growth">竄升</option>
            </select>
          )}
          {analysis && id !== 'progress' && (
            <select aria-label="抽取類型" value={extraction} onChange={(e) => setExtraction(e.target.value)}>
              <option>評價用詞</option>
              <option>熱詞</option>
            </select>
          )}
          <button
            aria-label="下載 PNG"
            title="PNG"
            onClick={async () => {
              try {
                setError('')
                await downloadChart(root.current!, current)
              } catch {
                setError(t('匯出失敗', 'Export failed'))
              }
            }}
          >
            <CardIcon code="download" />
          </button>
        </div>
        {bubble && (
          <button
            className="bp-list-toggle"
            onClick={() => {
              setCompare(false)
              setList(!list)
            }}
          >
            {list ? '◉　切換泡泡圖' : '☷　查看前 ' + amount + ' 名'}
          </button>
        )}
        <div
          ref={root}
          className={'bp-plot-body ' + (analysis ? 'bp-analysis' : badge ? 'bp-topics' : 'bp-keywords')}
        >
          {analysis ? (
            <>
              <div className="bp-ring-row">
                {parts
                  .filter((s) => s.type === 'ProgressPlot')
                  .map((s) => (
                    <Chart spec={s} key={id === 'progress' ? 'progress' : s.id} select={select} />
                  ))}
              </div>
              <div className="bp-panel-row">
                {parts
                  .filter((s) => s.type === 'RankPanelPlot')
                  .map((s) => (
                    <Chart spec={s} key={s.id} select={select} />
                  ))}
              </div>
            </>
          ) : (
            <div className="bp-variants" style={{ gridTemplateColumns: 'repeat(' + columns + ',minmax(0,1fr))' }}>
              {variants.map((s, i) => (
                <div key={s.id}>
                  {compare && (
                    <h3>
                      {i === 0
                        ? t('原版', 'Classic')
                        : bubble
                          ? t('資料版', 'Weighted')
                          : i === 1
                            ? t('半徑', 'Radius')
                            : t('面積', 'Area')}
                    </h3>
                  )}
                  <Chart spec={s} select={select} />
                </div>
              ))}
            </div>
          )}
        </div>
        {bubble && <KeywordFilters category={category} change={setCategory} english={english} />}
      </div>
      <div className="bp-event" aria-live="polite">
        {error ||
          (event
            ? event.part + '　/　' + (event.action || event.name) + '　' + (event.displayValue ?? event.value)
            : t('點選圖形查看事件資料', 'Select a mark to inspect its event'))}
      </div>
      {reference && (
        <figure className="bp-original">
          <figcaption>{t('蛛思原版・合成資料基準', 'Choose · Original synthetic reference')}</figcaption>
          <img src={original.src} width={original.width} height={original.height} alt="Choose reference" />
        </figure>
      )}
      <details className="bp-spec">
        <summary>{t('參數、原始資料與最近事件', 'Parameters, data and last event')}</summary>
        <pre>{JSON.stringify({ event, charts: shown }, null, 2)}</pre>
      </details>
    </section>
  )
}

export type Scale = 'area' | 'radius'
export function BubbleScale({
  value,
  change,
  english
}: {
  value: Scale
  change: (scale: Scale) => void
  english?: boolean
}) {
  return (
    <select aria-label="比例" value={value} onChange={(e) => change(e.target.value as Scale)}>
      <option value="area">{english ? 'Area' : '面積比例'}</option>
      <option value="radius">{english ? 'Radius' : '半徑比例'}</option>
    </select>
  )
}
