'use client'
import { useState, useRef, useEffect, type ComponentProps } from 'react'
import { choosePalettes as p } from '@bpcharts/theme-choose'
import { legendLayout, windowBounds, type PickData, type ChooseLegendPluginParams } from '@bpcharts/plugin-choose'
import type { Scale } from './Gallery'
import { Surface, LegendRow } from './Dashboard'
import { hasBubbleScale, applicationData, channels, feeling, useCases, type UseCode, type State } from './uses'

export type Display = {
  state: State
  sizeScaleType: Scale
  renderer: 'svg' | 'canvas'
  send: (event: string, data: unknown) => void
}
const emptyLegend: ChooseLegendPluginParams = {
  title: '',
  variant: 'trend',
  items: [],
  hidden: [],
  grouped: false
}
type Props = ComponentProps<typeof Surface>
export function Plot({
  code,
  type,
  data,
  params,
  encoding,
  height,
  view,
  range,
  legend,
  select
}: {
  code: UseCode
  /** 未指定時沿用該應用範例的 Encoding；指定其他圖型時不沿用。 */
  encoding?: object
  type?: Props['sample']['type']
  data: Props['data']
  params?: object
  height: number
  view: Display
  range?: Props['range']
  legend?: Props['legend']
  select?: Props['select']
}) {
  const item = useCases.find((c) => c.code === code)!
  return (
    <Surface
      sample={{ type: type ?? item.type, code, encoding: encoding ?? (type ? undefined : item.encoding) }}
      data={data}
      height={height}
      params={{
        ...(type ? {} : item.params),
        ...params,
        ...(hasBubbleScale(code) ? { sizeScaleType: view.sizeScaleType } : {}),
        graphicRenderer: view.renderer
      }}
      range={range ?? { dates: [], values: [], start: 0, end: -1, bottom: 0 }}
      legend={legend ?? emptyLegend}
      select={select ?? ((d) => view.send('select', d))}
    />
  )
}
function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(800)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(1, entry.contentRect.width)))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return { ref, width }
}
const roleNames = { people: '人物', brand: '企業品牌', group: '組織團體', location: '地點', keyword: '關鍵字' }
const toggle = (list: string[], key: string) =>
  list.includes(key) ? list.filter((k) => k !== key) : [...list, key]
export function Bubbles({ code, view }: { code: 'D01' | 'A01'; view: Display }) {
  const { ref, width } = useWidth()
  const [group, setGroup] = useState(false)
  const [hidden, hide] = useState<string[]>([])
  const keys =
    code === 'D01'
      ? (['keyword', 'people', 'location', 'group', 'brand'] as const)
      : (['people', 'brand', 'group', 'keyword', 'location'] as const)
  const items = keys.map((key) => ({ key, label: roleNames[key], color: p.keyword[key] }))
  return (
    <div ref={ref}>
      <div className="bp5-tools">
        <button onClick={() => setGroup(false)} aria-pressed={!group}>
          集合
        </button>
        <button onClick={() => setGroup(true)} aria-pressed={group}>
          分類
        </button>
      </div>
      <Plot
        code={code}
        view={view}
        height={code === 'D01' ? Math.min(720, Math.max(340, (width * 720) / 1024)) : 350}
        params={{ groupBy: group ? 'series' : 'none' }}
        data={applicationData(code, view.state).filter((d) => !hidden.includes(d.series!))}
      />
      <LegendRow
        settings={{ ...emptyLegend, items, hidden }}
        width={width}
        toggleKeys={(list) => hide(list.reduce(toggle, hidden))}
      />
    </div>
  )
}
export function DateRanks({ view }: { view: Display }) {
  const { ref, width } = useWidth()
  const [hidden, hide] = useState<string[]>([])
  const [window, setWindow] = useState([0, -1])
  const rows = applicationData('D02', view.state)
  const dates = [...new Set(rows.map((d) => d.category ?? ''))].sort()
  const [start, end] = windowBounds(dates.length, window[0], window[1])
  const items = channels.map((key, i) => ({ key, label: key, color: p.dateRank[i] }))
  const bottom = legendLayout(width, items.length, false).height
  const range = { dates, start, end, bottom, values: [] }
  function select(hit: PickData) {
    if (hit.action === 'toggle' && hit.series) hide(toggle(hidden, hit.series))
    else if (hit.action === 'pan' && hit.range) {
      const [a, b] = hit.range
      const offset = Math.max(
        -a,
        Math.min(dates.length - 1 - b, Math.round((hit.ratio ?? 0) * (dates.length - 1)))
      )
      setWindow([a + offset, b + offset])
    } else if (hit.ratio != null) {
      const i = Math.round(hit.ratio * (dates.length - 1))
      if (hit.action === 'start') setWindow([Math.min(i, end), end])
      if (hit.action === 'end') setWindow([start, Math.max(i, start)])
    } else view.send('select', hit)
  }
  return (
    <div ref={ref}>
      <div className="bp5-tools">
        {['起日', '迄日'].map((label, i) => (
          <label key={label}>
            {label}{' '}
            <input
              aria-label={label}
              type="date"
              disabled={!dates.length}
              min={dates[i ? start : 0]}
              max={dates[i ? dates.length - 1 : end]}
              value={dates[i ? end : start] ?? ''}
              onChange={(e) => {
                const x = dates.indexOf(e.target.value)
                if (x >= 0) setWindow(i ? [start, Math.max(x, start)] : [Math.min(x, end), end])
              }}
            />
          </label>
        ))}
        <button onClick={() => setWindow([0, -1])}>完整區間</button>
      </div>
      <Plot
        view={view}
        code="D02"
        height={610 + bottom}
        range={range}
        legend={{ ...emptyLegend, items, hidden }}
        data={rows}
        select={select}
        params={{ start: dates[start] ?? '', end: dates[end] ?? '', hidden, footer: bottom + 72 }}
      />
    </div>
  )
}
export function Replies({ view, origin }: { view: Display; origin: string }) {
  const rows = applicationData('A02', view.state)
  const { ref, width } = useWidth()
  const [hidden, setHidden] = useState<string[]>([])
  const items = (['neutral', 'positive', 'negative'] as const).map((key) => ({
    key,
    label: feeling[key] + ' ' + (rows[0]?.[key] ?? 0) + ' 則',
    color: p.reply[key]
  }))
  return (
    <div className="bp5-reply">
      <div style={{ width: 80 }}>
        <Plot
          code="A02"
          height={80}
          view={view}
          data={rows.map((r) => ({ ...r, ...Object.fromEntries(hidden.map((key) => [key, 0])) }))}
          params={{ origin }}
        />
      </div>
      <div ref={ref}>
        <LegendRow
          width={width}
          settings={{ ...emptyLegend, items, hidden }}
          toggleKeys={(keys) => setHidden(keys.reduce(toggle, hidden))}
        />
      </div>
    </div>
  )
}
export function Service({ view }: { view: Display }) {
  const [manager, set] = useState(true)
  const [limit, setLimit] = useState(100)
  const usage = applicationData('M01', view.state === 'single' ? 'normal' : view.state)
  const available = manager ? usage.slice(0, 3) : usage.slice(3)
  const rows = view.state === 'single' ? available.slice(0, 1) : available
  return (
    <>
      <div className="bp5-tools">
        <select
          aria-label="身分"
          value={manager ? 'companyManager' : 'personal'}
          onChange={(e) => set(e.target.value === 'companyManager')}
        >
          <option value="companyManager">管理者</option>
          <option value="personal">個人</option>
        </select>
        <label>
          上限{' '}
          <input
            type="number"
            min={0}
            value={limit}
            onChange={(e) => setLimit(Math.max(0, Number(e.target.value)))}
          />
        </label>
      </div>
      <div className="bp5-row">
        {rows.map((row) => (
          <div key={row.id}>
            <Plot code="M01" height={90} view={view} data={[row]} params={{ total: limit }} />
            {row.name}
          </div>
        ))}
        {!rows.length && '尚無資料'}
      </div>
    </>
  )
}
