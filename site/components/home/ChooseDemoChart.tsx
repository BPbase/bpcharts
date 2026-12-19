'use client'

import { useEffect, useMemo, useRef } from 'react'
import { OrbCharts } from '@orbcharts/core'
import { choose } from '@bpcharts/theme-choose'
import {
  ChooseTooltip,
  ComparisonPlot,
  DotMatrixPlot,
  ProgressPlot,
  RadialRelationPlot,
  RankBubblePlot,
  RankPanelPlot,
  SharePlot,
  TrendPlot,
} from '@bpcharts/plugin-choose'
import type { HomeView } from '@/lib/home-demo-data'
import { useHomeData } from './HomeData'

const plugins = { ComparisonPlot, DotMatrixPlot, ProgressPlot, RadialRelationPlot, RankBubblePlot, RankPanelPlot, SharePlot, TrendPlot }

/**
 * 首頁展示圖表：同一份核心表，換 Plugin 與 Encoding 就是另一張圖。
 * 切換圖表時重建實例；編輯資料表時以 setData() 更新。
 * 以 next/dynamic（ssr: false）載入，僅在 client 執行。
 */
export default function ChooseDemoChart({ view }: { view: HomeView }) {
  const { tables } = useHomeData()
  const data = useMemo(() => view.tables.flatMap((key) => tables[key]), [tables, view.tables])
  const domRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<OrbCharts | null>(null)
  const dataRef = useRef(data)
  // 先記下最新資料，切換圖表時以此建立。
  useEffect(() => {
    dataRef.current = data
  }, [data])

  useEffect(() => {
    if (!domRef.current) return
    const Plugin = plugins[view.plugin] as new (params: never) => unknown
    const chart = new OrbCharts(domRef.current, {
      data: dataRef.current as never,
      encoding: view.encoding as never,
      theme: choose,
      plugins: [new Plugin({ graphicRenderer: 'svg', ...view.params } as never), new ChooseTooltip()] as never,
    })
    chartRef.current = chart
    return () => {
      chartRef.current = null
      chart.destroy()
    }
  }, [view])

  useEffect(() => {
    chartRef.current?.setData(data as never)
  }, [data])

  // relative：圖表的 SVG 為 position:absolute，容器必須是 positioned ancestor
  return <div ref={domRef} className="relative h-full w-full" />
}
