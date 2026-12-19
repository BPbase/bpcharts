'use client'
import { useState, useRef, useEffect } from 'react'
import { GalleryNav, BubbleScale, type Scale } from './Gallery'
import { StandardPanel } from './Dashboard'
import { standardCases } from './standard'
import { references } from './references'
import { downloadChart } from './export'
import { Bubbles, Service, Replies, DateRanks, type Display } from './ApplicationPlots'
import { WidgetCard, initialOptions, dimensions, readOptions, type Size } from './Widgets'
import { hasBubbleScale, useCases, widgets, demoRoutes, type State, type Widget } from './uses'

type Props = { id: string; base: string; english?: boolean; playground?: string; paletteLink?: boolean }
function Embedded({
  code,
  base,
  view,
  standalone
}: {
  code: Widget
  base: string
  view: Display
  standalone: boolean
}) {
  const [options, set] = useState(initialOptions)
  const [src, setSrc] = useState('')
  const frame = useRef<HTMLIFrameElement>(null)
  const send = view.send
  useEffect(() => {
    set(readOptions(new URLSearchParams(location.search)))
    if (!standalone) setSrc(location.origin + base + '/embed-' + code.toLowerCase())
  }, [base, code, standalone])
  useEffect(() => {
    if (standalone) return
    const receive = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === frame.current?.contentWindow &&
        e.data?.widget === code &&
        typeof e.data.event === 'string'
      )
        send(e.data.event, e.data.payload)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [code, send, standalone])
  const plot = (
    <WidgetCard
      code={code}
      options={options}
      update={(patch) => set((prev) => ({ ...prev, ...patch }))}
      view={view}
    />
  )
  if (standalone) return plot
  const [width, height] = dimensions[code][options.size]
  const url =
    src + '?' + new URLSearchParams(code === 'W01' ? { ...options, sizeScaleType: view.sizeScaleType } : options)
  return (
    <>
      <form
        className="bp5-tools"
        key={options.keyword}
        onSubmit={(e) => {
          e.preventDefault()
          const keyword = String(new FormData(e.currentTarget).get('keyword')).trim()
          if (keyword) {
            set({ ...options, keyword })
            send('search', keyword)
          }
        }}
      >
        <input
          aria-label="關鍵字"
          name="keyword"
          key={options.keyword}
          defaultValue={options.keyword}
          maxLength={40}
          required
        />
        <button>搜尋</button>
        <select
          aria-label="尺寸"
          value={options.size}
          onChange={(e) => set({ ...options, size: e.target.value as Size })}
        >
          <option value="s">小</option>
          <option value="m">中</option>
          <option value="l">大</option>
        </select>
        {code === 'W01' && (
          <button type="button" onClick={() => send('feedback', { keyword: options.keyword })}>
            回饋（測試）
          </button>
        )}
      </form>
      {plot}
      {src && (
        <details className="bp5-frame">
          <summary>
            iframe ・ {width} × {height}
          </summary>
          <a href={url} target="_blank" rel="noreferrer">
            開啟獨立視窗
          </a>
          <textarea
            readOnly
            aria-label="嵌入碼"
            value={
              '<iframe style="border:0" title="' +
              code +
              '" width="' +
              width +
              '" height="' +
              height +
              '" src="' +
              url.replaceAll('&', '&amp;') +
              '"></iframe>'
            }
          />
          <iframe ref={frame} title={code} width={width} height={height} loading="lazy" src={url} />
        </details>
      )}
    </>
  )
}
export function Applications({ id, base, english = false, playground, paletteLink }: Props) {
  const direct = useCases.find((c) => c.id === id)
  const embed = id.startsWith('embed-')
  const [renderer, render] = useState<Display['renderer']>('svg')
  const [sizeScaleType, setScale] = useState<Scale>('area')
  const [state, setState] = useState<State>('normal')
  useEffect(() => {
    if (embed) setScale(new URLSearchParams(location.search).get('sizeScaleType') === 'radius' ? 'radius' : 'area')
  }, [embed])
  const [origin, source] = useState('news')
  const [reply, hasReply] = useState(true)
  const [emotion, hasEmotion] = useState(true)
  // article.reply.emotion.total is a classification, independent of the three counts.
  const [summary, setSummary] = useState('neutral')
  const [production, prod] = useState(false)
  const [event, report] = useState('')
  const [show, compare] = useState(false)
  const articles = useRef<HTMLDivElement>(null)
  const view: Display = {
    state,
    sizeScaleType,
    renderer,
    send: (event, payload) => {
      if (embed && window.parent !== window)
        window.parent.postMessage({ widget: id.slice(6).toUpperCase(), event, payload }, location.origin)
      report(event + ' ' + JSON.stringify(payload))
    }
  }
  if (embed)
    return (
      <section className="bp5-embed" data-bp-embed>
        <Embedded standalone code={id.slice(6).toUpperCase() as Widget} base={base} view={view} />
      </section>
    )
  const isArticle = id === 'article' || id === 'a01' || id === 'a02'
  const codes = direct
    ? [direct.code]
    : id === 'article'
      ? ['A01', 'A02']
      : id === 'lab'
        ? Object.keys(widgets).filter((k) => !production || !['W02', 'W04'].includes(k))
        : demoRoutes[id as keyof typeof demoRoutes]
  const visible = codes.filter((code) => {
    if (code === 'A01') return origin === 'news'
    if (code === 'A02') return reply && state !== 'empty' && emotion && !!summary
    return true
  })
  const t = (zh: string, en: string) => (english ? en : zh)
  const links = {
    article: t('文章詳情', 'Article'),
    lab: 'Lab',
    ...Object.fromEntries(Object.keys(demoRoutes).map((k) => [k, 'Demo / ' + k]))
  }
  return (
    <section className="bp-gallery bp-dashboard bp5">
      <GalleryNav base={base} english={english} paletteLink={paletteLink} />
      <nav className="bp-examples">
        {useCases.map((c) => (
          <a key={c.id} href={base + '/' + c.id} aria-current={id === c.id ? 'page' : undefined}>
            {c.code} {t(c.zh, c.en)}
          </a>
        ))}
      </nav>
      <nav className="bp-examples">
        {Object.entries(links).map(([k, name]) => (
          <a key={k} href={base + '/' + k} aria-current={id === k ? 'page' : undefined}>
            {name}
          </a>
        ))}
      </nav>
      <header className="bp-gallery-heading">
        <h1>{direct ? t(direct.zh, direct.en) : Object.entries(links).find(([k]) => k === id)?.[1]}</h1>
        {direct && playground && (
          <a href={playground + '/' + id + '?theme=choose'}>{t('編輯主圖', 'Edit main plot')}</a>
        )}
      </header>
      <div className="bp5-tools">
        <select aria-label="繪製" value={renderer} onChange={(e) => render(e.target.value as Display['renderer'])}>
          <option value="svg">SVG</option>
          <option value="canvas">Canvas</option>
        </select>
        {direct && hasBubbleScale(direct.code) && (
          <BubbleScale value={sizeScaleType} change={setScale} english={english} />
        )}
        <select aria-label="情境" value={state} onChange={(e) => setState(e.target.value as State)}>
          {['normal', 'update', 'single', 'empty', 'zero'].map((key, i) => (
            <option key={key} value={key}>
              {english ? key : ['範例資料', '更新資料', '單筆', '無資料', '全零'][i]}
            </option>
          ))}
        </select>
        {direct && (
          <>
            <label>
              <input type="checkbox" checked={show} onChange={(e) => compare(e.target.checked)} />{' '}
              {t('對照原版', 'Compare original')}
            </label>
            {visible.length > 0 && (
              <button onClick={() => downloadChart(articles.current!, id).catch(() => report('無法匯出'))}>
                {t('下載圖層', 'Download layers')}
              </button>
            )}
          </>
        )}
        {isArticle && (
          <>
            <select aria-label="文章來源" value={origin} onChange={(e) => source(e.target.value)}>
              {['news', 'facebook', 'instagram', 'forum', 'blog', 'youtube'].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
            {id !== 'a01' && (
              <>
                <label>
                  <input type="checkbox" checked={reply} onChange={(e) => hasReply(e.target.checked)} /> 有留言
                </label>
                <label>
                  <input type="checkbox" checked={emotion} onChange={(e) => hasEmotion(e.target.checked)} />{' '}
                  有情緒統計
                </label>
                <select
                  aria-label="整體情緒"
                  value={summary}
                  disabled={!emotion}
                  onChange={(e) => setSummary(e.target.value)}
                >
                  <option value="">無整體情緒</option>
                  <option value="neutral">整體中立</option>
                  <option value="positive">整體正面</option>
                  <option value="negative">整體負面</option>
                </select>
              </>
            )}
          </>
        )}
        {id === 'lab' && (
          <label>
            <input type="checkbox" checked={production} onChange={(e) => prod(e.target.checked)} /> 模擬正式環境
          </label>
        )}
      </div>
      <div className="bp-event" aria-live="polite">
        {event ||
          t(
            '使用本機範例資料。點選圖形或切換來源可查看事件。',
            'Local sample data. Select a mark or change source to inspect events.'
          )}
      </div>
      <div ref={articles} className="bp5-stack">
        {!visible.length && <p>{t('目前條件不顯示此圖表', 'Hidden for this selection')}</p>}
        {visible.map((code) => {
          const standard = standardCases.find((c) => c.code === code)
          const item = useCases.find((c) => c.code === code)
          return (
            <article className="bp5-card" key={code} data-use={code}>
              {!code.startsWith('W') && (
                <h2>
                  {code}　{item ? t(item.zh, item.en) : standard && t(standard.zh, standard.en)}
                </h2>
              )}
              {code === 'A01' || code === 'D01' ? (
                <Bubbles code={code} view={view} />
              ) : code === 'A02' ? (
                <Replies origin={origin} view={view} />
              ) : code === 'M01' ? (
                <Service view={view} />
              ) : code === 'D02' ? (
                <DateRanks view={view} />
              ) : standard ? (
                <StandardPanel
                  sample={standard}
                  renderer={renderer}
                  scenario={state === 'single' ? 'normal' : state}
                  select={(value) => view.send('select', value)}
                  english={english}
                  single
                  showRelationPercent
                  barHoverScale={1}
                  switchBeta={() => {}}
                />
              ) : (
                <Embedded standalone={false} code={code as Widget} base={base} view={view} />
              )}
            </article>
          )
        })}
      </div>
      {direct && show && (
        <figure>
          <figcaption>{t('蛛思原版截圖', 'Original reference')}</figcaption>
          <img alt={direct.zh} src={references[direct.code].src} />
        </figure>
      )}
    </section>
  )
}
