'use client'
import { useState } from 'react'
import { chooseIcons } from '@bpcharts/plugin-choose'
import { choosePalettes as colors } from '@bpcharts/theme-choose'
import { KeywordFilters } from './CardControls'
import { Plot, type Display } from './ApplicationPlots'
import { dataFor } from './standard'
import { applicationData, emotions, feeling, feelingFold, sampleRow, useCases, type Widget } from './uses'

const emotionCounts = (row?: { positive?: number; neutral?: number; negative?: number }) =>
  Object.fromEntries(emotions.map((key) => [key, row?.[key] ?? 0]))
import chooseLogo from './choose_logo.svg'
import bpLogo from './blueplanet_logo.svg'

const formats = { donut: '甜甜圈圖', rose: '玫瑰圖', treemap: '矩形式樹狀圖' }
const sources = { all: '總覽', news: '新聞', ptt: 'PTT', facebook: 'FB', blog: '部落格' }
export type Size = 's' | 'm' | 'l'
export const dimensions = {
  W01: { s: [440, 700], m: [560, 800], l: [720, 900] },
  W02: { s: [560, 420], m: [650, 480], l: [800, 590] },
  W03: { s: [560, 670], m: [650, 700], l: [800, 800] },
  W04: { s: [560, 480], m: [650, 480], l: [800, 590] }
}
export const initialOptions = { size: 'm' as Size, keyword: '旅行', type: 'donut', origin: 'all' }
export function readOptions(query: URLSearchParams) {
  const size = query.get('size'),
    type = query.get('type') ?? '',
    origin = query.get('origin') ?? ''
  return {
    size: (size === 's' || size === 'l' ? size : 'm') as Size,
    keyword: query.get('keyword')?.trim().slice(0, 40) || '旅行',
    type: Object.hasOwn(formats, type) ? type : 'donut',
    origin: Object.hasOwn(sources, origin) ? origin : 'all'
  }
}
type Props = {
  code: Widget
  view: Display
  options: typeof initialOptions
  update: (patch: Partial<typeof initialOptions>) => void
}
export function WidgetCard({ code, view, options, update }: Props) {
  const { size, type, origin, keyword } = options
  const [category, setCategory] = useState('all')
  const [width, height] = dimensions[code][size]
  const source = code === 'W03' ? Object.keys(sources).indexOf(origin) : 0
  const rows = applicationData(code, view.state, source, category)
  const sum = rows.reduce((v, d) => v + d.value, 0)
  const title = useCases.find((c) => c.code === code)!.zh
  const words = dataFor('S03', view.state === 'single' ? 'normal' : view.state).slice(
    0,
    view.state === 'single' ? 1 : 6
  )
  const rings = size === 'l' ? 200 : 168
  const comments = applicationData('A02', view.state)
  const count = comments.reduce((n, d) => n + d.value, 0)
  const participants = view.state === 'single' ? words.slice(0, 1) : words
  const engagement = { ...sampleRow('replies', '留言數', count), ...emotionCounts(comments[0]) }
  const info = code === 'W04' ? '您所監測的粉絲專頁為' : '您所監測的主題為'
  return (
    <section className="bp5-widget" data-widget={code} data-size={size} style={{ width, minHeight: height }}>
      {code !== 'W01' && (
        <>
          <img alt="" className="bp5-mark" src={chooseLogo.src} />
          {code === 'W04' && (
            <div className="bp5-key">
              {(['negative', 'neutral', 'positive'] as const).map((k) => (
                <span key={k}>
                  <b style={{ color: colors.fanpage[k] }}>● </b>
                  {feeling[k]}
                </span>
              ))}
            </div>
          )}
          <h2>
            {title} <small title="使用本機範例資料">[?]</small>
          </h2>
          {code === 'W02' && (
            <select
              aria-label="圖型"
              value={type}
              onChange={(e) => {
                update({ type: e.target.value })
                view.send('type', e.target.value)
              }}
            >
              {Object.entries(formats).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          )}
          <div className="bp5-desc">
            {info} <em>{keyword}</em>
            {code === 'W02' ? (
              <>
                <br />
                共有 <em>{sum.toLocaleString()}</em> 則FB貼文符合您的搜尋資料，互動次數為{' '}
                <em>{sum.toLocaleString()}</em> 次
              </>
            ) : code === 'W03' ? (
              <>
                ，共為您搜尋出 <em>{sum.toLocaleString()}</em> 筆網路資料，並分析以下結果：
              </>
            ) : (
              <>
                <br />在 <em>2026-12-10 ～ 2026-12-16</em> 這段時間，共 {rows.length ? 1000 : 0}{' '}
                篇資料分析結果如下：
              </>
            )}
          </div>
        </>
      )}
      {code === 'W01' && (
        <>
          <Plot
            code={code}
            view={view}
            data={rows}
            height={height - 148}
            params={{ category, mode: category === 'all' ? 'orbit' : 'linear', center: keyword }}
          />
          <KeywordFilters
            category={category}
            change={(key) => {
              setCategory(key)
              view.send('category', key)
            }}
          />
        </>
      )}
      {code === 'W02' && (
        <>
          <Plot code={code} view={view} data={rows} height={height - 216} params={{ mode: type }} />
          <div className="bp5-reactions">
            {rows.map((d) => (
              <span key={d.id}>
                <img alt={d.name} width={18} height={18} src={chooseIcons[d.id as keyof typeof chooseIcons]} />
                {d.value}次<strong>{sum ? Number(((d.value * 100) / sum).toFixed(1)) : 0}%</strong>
              </span>
            ))}
          </div>
        </>
      )}
      {code === 'W03' && (
        <>
          <div className="bp5-row">
            {emotions.map((emotion) => (
              <Plot
                code={code}
                key={emotion}
                data={rows}
                view={view}
                params={{ emotion, diameter: emotion === 'neutral' ? rings * 0.83 : rings }}
                height={rings}
              />
            ))}
          </div>
          <div className="bp5-row">
            {(['positive', 'negative'] as const).map((emotion, i) => (
              <Plot
                key={emotion}
                type="RankPanelPlot"
                code={code}
                view={view}
                height={height - rings - 238}
                params={{
                  compact: true,
                  emotion,
                  extraction: '頻道排行',
                  title: feeling[emotion] + '頻道排行',
                  total: rows[0]?.[emotion] ?? 0
                }}
                data={words
                  .slice(0, 5)
                  .map((d) => ({ ...d, value: Math.round(d.value / (1 + source * (i + 1) * 0.5)) }))}
              />
            ))}
          </div>
          <div className="bp5-menu">
            {Object.entries(sources).map(([key, label]) => (
              <button
                key={key}
                aria-pressed={origin === key}
                onClick={() => {
                  update({ origin: key })
                  view.send('onBottomMenuSelect', key)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </>
      )}
      {code === 'W04' && (
        <div className="bp5-columns">
          <div>
            <strong>影響力貼文</strong>
            <div className="bp5-stars">
              <Plot
                code={code}
                view={view}
                type="RankPanelPlot"
                params={{ variant: 'score' }}
                data={
                  rows.length ? [sampleRow('score', '評分', sum ? (view.state === 'update' ? 3 : 4.5) : 0)] : []
                }
                height={20}
              />
            </div>
            <p>{rows.length ? '閱讀' : '—'}</p>
            <strong>活躍參與者</strong>
            <Plot
              code={code}
              view={view}
              type="RankPanelPlot"
              params={{ variant: 'participants', limit: 6 }}
              data={participants}
              height={height - 242}
            />
          </div>
          <div>
            <strong>留言數</strong> {count}
            <Plot
              code={code}
              view={view}
              data={comments.length ? [engagement] : []}
              encoding={feelingFold}
              params={{ mode: 'percent' }}
              height={44}
            />
            <strong>互動數</strong> {sum}
            <Plot code={code} view={view} data={rows} height={height - 345} />
            <strong>分享數</strong>
            <div className="bp5-share">
              <em>{sum ? (view.state === 'update' ? 52 : 38) : 0}</em> 次
            </div>
          </div>
        </div>
      )}
      <img className="bp5-logo" alt="藍星球 Blue Planet" src={bpLogo.src} />
    </section>
  )
}
