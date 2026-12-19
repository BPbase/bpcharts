'use client'

import { useEffect, useRef, useState } from 'react'
import { OrbCharts } from '@orbcharts/core'
import { ChooseTooltip, TrendPlot } from '@bpcharts/plugin-choose'
import { choosePalettes as p, chooseCardColors, choose } from '@bpcharts/theme-choose'
import { makeExample, scenarios, type Renderer, type Scenario } from './index'

type Group = [string, string, Record<string, string> | readonly string[]]
const groups: Group[] = [
  ['主題序列', 'Topics', p.topics],
  ['熱詞類別', 'Keywords', p.keyword],
  ['文章占比環', 'Sentiment rings', p.ring],
  ['時間聲量', 'Volume', p.trend],
  ['作者情緒', 'Author sentiment', p.authorEmotion],
  ['留言情緒', 'Reply sentiment', p.reply],
  ['頻道比例', 'Channel share', p.channelShare],
  ['頻道趨勢', 'Channel trend', p.channelTrend],
  ['觀點聚類', 'Opinion clusters', p.opinion],
  ['作者類型', 'Authors', p.author],
  ['比較 Beta', 'Beta', p.beta],
  ['社群反應', 'Reactions', p.reactions],
  ['粉絲專頁', 'Fan page', p.fanpage],
  ['服務使用量', 'Usage', p.usage],
  ['日期排名', 'Date rank', p.dateRank],
]
const extra: Group[] = [
  ...Object.entries(p.keywordEmotion).map(([k, v]): Group => ['熱詞 · ' + k, 'Keyword · ' + k, v]),
  ...p.topicEmotion.map((v, i): Group => ['主題 ' + (i + 1), 'Topic ' + (i + 1), v]),
  ['影響力', 'Influence', { ...p.influence, background: p.influence.background[0], inner: p.influence.background[1] }],
  ['卡片標題', 'Card titles', chooseCardColors],
  ['軸與滑桿', 'Axes', p.axis], ['評價排行', 'Word rank', p.wordRank],
  ['切換與文字', 'Interface', { ...p.ui, frame: p.ui.frame[0] }],
  ['卡片外框', 'Frames', p.ui.frame], ['光暈', 'Glow', p.glow], ['環面', 'Ring', p.ringSurface],
  ['列表備援', 'List', p.keywordList], ['Beta 圖例', 'Beta legend', p.betaLegend],
  ['嵌入元件', 'Widgets', { ...p.widget, star: p.star }],
]

export function ThemeLab({ english = false, playground }: { english?: boolean; playground?: string }) {
  const t = (zh: string, en: string) => english ? en : zh
  const [key, setKey] = useState<Scenario>('trend')
  const [renderer, setRenderer] = useState<Renderer>('svg')
  const [reverse, setReverse] = useState(false)
  const [override, setOverride] = useState<string>()
  const container = useRef<HTMLDivElement>(null)
  const spec = makeExample(key, renderer, reverse, override)
  const assignment = spec.encoding.color.assign as Record<string, string>
  const entries = Object.entries(assignment)
  useEffect(() => {
    const options = makeExample(key, renderer, reverse, override)
    const chart = new OrbCharts(container.current!, {
      ...options, plugins: [new TrendPlot(options.plugins[0].params), new ChooseTooltip()],
    })
    return () => chart.destroy()
  }, [key, renderer, reverse, override])

  function paletteRows(rows: Group[]) {
    return rows.map(([zh, en, values]) =>
      <div className="bp-row" key={en}>
        <h3>{t(zh, en)}</h3>
        <div className="bp-swatches">
          {Object.entries(values).map(([label, color]) =>
            <div key={label}>
              <i style={{ background: color }} />
              <span>{Array.isArray(values) ? Number(label) + 1 : label}</span>
              <code>{color}</code>
            </div>)}
        </div>
      </div>)
  }
  return <section className="bp-lab">
    <div className="bp-heading">
      <div>
        <p className="bp-overline">BPCharts　/　Theme</p>
        <h1>{t('蛛思色票', 'Choose palette')}</h1>
      </div>
      {playground && <a href={playground}>{t('在遊樂場編輯', 'Edit in playground')} ↗</a>}
    </div>
    <div className="bp-ribbon">{p.topics.map(color => <i key={color} style={{background: color}} />)}</div>
    <div className="bp-preview">
      <div className="bp-figure">
        <div className="bp-tabs">{(Object.keys(scenarios) as Scenario[]).map(id =>
          <button key={id} aria-pressed={key === id} onClick={() => { setKey(id); setOverride(undefined) }}>
            {t(scenarios[id].zh, scenarios[id].en)}
          </button>)}</div>
        <div ref={container} className="bp-chart" data-renderer={renderer} />
        <div className="bp-legend">{(reverse ? entries.slice().reverse() : entries).map(([label, color]) =>
          <span key={label}><i style={{ background: color }} />{label}</span>)}</div>
      </div>
      <aside>
        <h2>{t('預覽設定', 'Preview settings')}</h2>
        <div className="bp-buttons">{(['svg','canvas'] as const).map(r =>
          <button key={r} aria-pressed={r === renderer} onClick={() => setRenderer(r)}>{r === 'svg' ? 'SVG' : 'Canvas'}</button>)}</div>
        <label><input type="checkbox" checked={reverse} onChange={e => setReverse(e.target.checked)} />{t('反轉系列順序', 'Reverse series')}</label>
        <label><input type="color" value={entries[0][1]} onChange={e => setOverride(e.target.value.toUpperCase())} />
          {entries[0][0]} <code>{entries[0][1]}</code></label>
        <button className="bp-reset" onClick={() => { setOverride(undefined); setRenderer('svg'); setReverse(false) }}>{t('還原設定', 'Reset settings')}</button>
      </aside>
    </div>
    <details><summary>{t('檢視配色程式碼', 'View color configuration')}</summary>
      <pre>{"import { choose } from '@bpcharts/theme-choose'\n\nconst options = { theme: choose, encoding: " + JSON.stringify(spec.encoding, null, 2) + " }"}</pre>
    </details>
    <h2 className="bp-title">{t('資料色票', 'Data colors')}</h2>
    {paletteRows(groups)}
    <div className="bp-row">
      <h3>{t('議題底色', 'Badge opacity')}</h3>
      <div className="bp-swatches">{p.badge.opacity.map(alpha => <div key={alpha}><i style={{ background: p.badge.fill, opacity: alpha }} /><code>{alpha * 100}%</code></div>)}</div>
    </div>
    <div className="bp-row"><h3>{t('面積漸層', 'Area gradient')}</h3>
      <div className="bp-gradients">{Object.entries(p.trend).map(([name, color]) =>
        <div key={name}>{name}<i style={{opacity: p.area.opacity, background: 'linear-gradient(' + p.area.stops.map(stop => color + Math.round(stop.opacity * 255).toString(16).padStart(2, '0') + ' ' + stop.offset * 100 + '%').join(', ') + ')'}} /></div>)}
      </div>
    </div>
    <details><summary>{t('情緒矩陣、卡片與輔助色', 'Sentiment, card and interface colors')}</summary>{paletteRows(extra)}</details>
    <small>@bpcharts/theme-choose　·　{choose.colorScheme}　·　TrendPlot</small>
  </section>
}
