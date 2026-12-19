'use client'

import dynamic from 'next/dynamic'
import { useEffect, useMemo } from 'react'
import { useTranslations } from 'next-intl'
import { homeViews, type HomeSection } from '@/lib/home-demo-data'
import { useDemoCarousel } from './useDemoCarousel'
import { DemoLayout } from './DemoLayout'
import { useHomeData } from './HomeData'

// 圖表僅在 client 渲染，並隨本區塊進入視口才載入
const ChooseDemoChart = dynamic(() => import('./ChooseDemoChart'), {
  ssr: false,
  loading: () => <div aria-hidden="true" className="h-full w-full animate-pulse rounded-lg bg-muted/50" />,
})

/** 首頁的一段展示：同一張核心表，依序切換數張蛛思圖表。 */
export function ChooseDemo({ section }: { section: HomeSection }) {
  const t = useTranslations('Home.' + section)
  const views = useMemo(() => homeViews()[section], [section])
  const { viewIndex, rootRef, select, inView, hasEnteredView, codeOpen, setCodeOpen } = useDemoCarousel(views.length)
  const view = views[viewIndex]
  // 同一段取最高的圖，輪播切換時版面不跳動。
  const height = Math.max(...views.map((v) => v.height))
  const { setFocus } = useHomeData()
  // 畫面中的段落決定資料表的頁籤與標示欄位。
  useEffect(() => {
    if (inView) setFocus({ table: view.primary, tables: view.tables, fields: view.fields })
  }, [inView, view, setFocus])
  const labels = views.map((v) => v.code + ' ' + t('views.' + v.key))
  const data = view.tables.length > 1 ? view.tables.map((key) => 'tables.' + key).join(', ') : 'tables.' + view.tables[0]
  return (
    <DemoLayout
      codeOpen={codeOpen}
      setCodeOpen={setCodeOpen}
      rootRef={rootRef}
      labels={labels}
      groupLabel={t('tablist')}
      viewIndex={viewIndex}
      select={select}
      caption={t('captions.' + view.key)}
      chartHeight={height}
      plotHeight={view.height}
      chart={hasEnteredView ? <ChooseDemoChart view={view} /> : null}
    >
      <code>
        {`import { OrbCharts } from '@orbcharts/core'\nimport { choose } from '@bpcharts/theme-choose'\nimport { ${view.plugin}, ChooseTooltip } from '@bpcharts/plugin-choose'\n\n`}
        {`const data = ${view.tables.length > 1 ? '[...' + data.split(', ').join(', ...') + ']' : data}\n\n`}
        {'const encoding = '}
        <span className="rounded bg-brand/10 px-1 py-0.5 font-semibold text-brand">{JSON.stringify(view.encoding, null, 2)}</span>
        {'\n\nnew OrbCharts(el, {\n  data,\n  encoding,\n  theme: choose,\n  plugins: [\n    '}
        <span className="rounded bg-brand/10 px-1 py-0.5 font-semibold text-brand">
          {`new ${view.plugin}(${JSON.stringify(view.params)})`}
        </span>
        {',\n    new ChooseTooltip(),\n  ],\n})'}
      </code>
    </DemoLayout>
  )
}
