import type {StandardId} from '@bpcharts/examples/standard'
import type { ThemePreset } from '@orbcharts/core'

/**
 * 範例設定檔型別 — 展示頁與遊樂場共用的單一事實來源。
 * 設計原則見 docs-ai/demo-playground-plan.md。
 */

/** 所有可用的 Plugin 名稱（與 @bpcharts/plugin-choose exports 一致） */
export type PluginKey =
  | 'RankBubblePlot'
  | 'RankBadgePlot'
  | 'ProgressPlot'
  | 'RankPanelPlot'
  | 'ComparisonPlot'
  | 'DotMatrixPlot'
  | 'RadialRelationPlot'
  | 'SharePlot'
  | 'TrendPlot'
  | 'StackedLegend' | 'ChooseTooltip'

/** 圖表類 Plugin（範例分組用，不含工具類） */
export type ChartPluginKey = Exclude<PluginKey, 'StackedLegend' | 'ChooseTooltip'>

/** core 的五種資料模型 */
export type DataFormat = 'series' | 'grid' | 'multivariate' | 'graph' | 'tree'
/** 標籤的顯示順序 */
export const dataFormatOrder: DataFormat[] = ['series', 'grid', 'multivariate', 'graph', 'tree']

/** 範例資料的單筆物件（RawDataColumn 的子集） */
export type ExampleDatum = Record<string, string | number | null | Record<string, unknown>>

/** 一維（單 dataset）或二維（多 dataset）資料 */
export type ExampleData = ExampleDatum[] | ExampleDatum[][]

/** Plugin 宣告：params 的 key 同時決定初始顯示的 Layer（OrbCharts 規則） */
export interface PluginSpec {
  type: PluginKey
  params?: Record<string, unknown>
}

/** 單一範例的完整定義 */
export interface ExampleSpec {
  /** URL 參數識別字（kebab-case），如 'grid-plot-bar' */
  id: string
  /** 所屬圖表 Plugin（展示頁分組） */
  plugin: ChartPluginKey
  /** i18n key（Demo.Examples 命名空間） */
  titleKey: string
  /** 指向 data/ 下的共用資料 */
  dataKey: ExampleDataKey
  /** 此範例使用的模型，預設沿用 Plugin 的主要資料格式。 */
  dataFormat?: DataFormat
  chart: {
    plugins: PluginSpec[]
    encoding?: Record<string, unknown>
    theme?: ThemePreset
  }
}

/** 共用資料的 key（與 data/index.ts 的 exampleDataMap 對應） */
export type ExampleDataKey =
  | StandardId
  | import('@bpcharts/examples/uses').UseId
  | 'chooseKeywords' | 'chooseTopics' | 'chooseProgress' | 'chooseWords'

/** 各圖表 Plugin 的中繼資料（說明 tab 與展示頁 tag 用，文件連結由此推導） */
export const pluginMeta: Record<ChartPluginKey, { dataFormat: DataFormat; docsSlug: string }> = {
  RankBubblePlot: { dataFormat: 'series', docsSlug: 'choose' },
  RankBadgePlot: { dataFormat: 'series', docsSlug: 'choose' },
  ProgressPlot: { dataFormat: 'series', docsSlug: 'choose' },
  ComparisonPlot: { dataFormat: 'series', docsSlug: 'standard' },
  DotMatrixPlot: { dataFormat: 'series', docsSlug: 'standard' },
  RadialRelationPlot: { dataFormat: 'graph', docsSlug: 'standard' },
  SharePlot: { dataFormat: 'series', docsSlug: 'standard' },
  TrendPlot: { dataFormat: 'series', docsSlug: 'standard' },
  RankPanelPlot: { dataFormat: 'series', docsSlug: 'choose' },
}

export function getExampleDataFormat(spec: ExampleSpec): DataFormat {
  if (spec.dataFormat) return spec.dataFormat
  // RadialRelationPlot 依 mode 選模型：radar 讀 series，其餘（預設 orbit）讀 graph。
  if (spec.plugin === 'RadialRelationPlot') {
    const mode = spec.chart.plugins.find((p) => p.type === spec.plugin)?.params?.mode
    return mode === 'radar' ? 'series' : 'graph'
  }
  return pluginMeta[spec.plugin].dataFormat
}
