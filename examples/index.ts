import { choose, chooseEncoding, choosePresets, topicColors } from '@bpcharts/theme-choose'
import type { DeepPartial, Encoding, RawData, ThemePreset, EventData } from '@orbcharts/core'

export type Renderer = 'svg' | 'canvas'
export type ParamHint = { description: string } & (
  | { type: 'enum'; values: readonly string[] }
  | { type: 'boolean' | 'color' | 'string' }
  | { type: 'number'; min?: number; max?: number }
)

interface Manifest {
  name: string
  package: string
  docsHref?: string
  hints: Record<string, ParamHint>
}

export const themeManifest = {
  name: 'choose',
  package: '@bpcharts/theme-choose',
  docsHref: '/choose',
  hints: {
    renderer: { type: 'enum', values: ['svg', 'canvas'], description: '繪製方式' },
    reverse: { type: 'boolean', description: '反轉系列順序，保留系列色' },
    override: { type: 'color', description: '第一個系列的圖層覆寫色' },
  },
} as const satisfies Manifest

export interface ChartSpec {
  data: RawData
  theme: ThemePreset
  themeName?: string
  encoding?: DeepPartial<Encoding>
  plugins: { type: string; params?: Record<string, unknown> }[]
  locale?: string
}

export interface PluginManifest<Params extends object, Instance> extends Manifest {
  ctor: new (params?: Params) => Instance
  defaults: Readonly<Params>
  validate: (input: unknown) => input is Params
}

export type ChartEvent =
  | { type: 'select'; chartId: string; datumId: string; value: number | null; displayValue?: string; raw: EventData }
  | { type: 'visibility'; chartId: string; series: string; visible: boolean }
  | { type: 'range'; chartId: string; start: number; end: number }

const topicNames = ['旅行', '美食', '音樂', '運動', '閱讀']
export const scenarios = {
  trend: { zh: '聲量趨勢', en: 'Volume', colors: {
    總聲量: choosePresets.trend.all, 正面: choosePresets.trend.positive,
    中立: choosePresets.trend.neutral, 負面: choosePresets.trend.negative,
  } },
  keyword: { zh: '熱詞類別', en: 'Keywords', colors: {
    人物: choosePresets.keyword.people, 地點: choosePresets.keyword.location, 組織團體: choosePresets.keyword.group,
    企業品牌: choosePresets.keyword.brand, 關鍵字: choosePresets.keyword.keyword,
  } },
  topics: { zh: '主題比較', en: 'Topics', colors: topicColors(topicNames) },
}
export type Scenario = keyof typeof scenarios

const counts = [
  [126, 162, 135, 188, 155, 202, 178],
  [56, 82, 52, 99, 76, 107, 95],
  [45, 48, 56, 52, 43, 57, 46],
  [25, 32, 27, 37, 36, 38, 37],
  [83, 54, 98, 64, 93, 70, 82],
]
export function makeExample(key: Scenario = 'trend', renderer: Renderer = 'svg', reverse = false, override?: string) {
  if (!Object.hasOwn(scenarios, key) || !themeManifest.hints.renderer.values.includes(renderer) ||
      typeof reverse !== 'boolean') throw new RangeError('Invalid theme example parameters')
  const assign = scenarios[key].colors
  const names = Object.keys(assign)
  const encoding = chooseEncoding(assign, 'series', {}, override === undefined ? {} : { [names[0]]: override })
  const series = names.map((name, i) => counts[i].map((value, j) => ({
    id: key + '-' + i + '-' + j, category: '2026-12-' + (10 + j), series: name, value,
  })))
  // 色票預覽用 TrendPlot 的主題模式：每個系列一條線，顏色取 encoding.color.assign。
  const params = { graphicRenderer: renderer, styles: { transitionDuration: 0 }, mode: 'topic' as const, unit: 'day' as const }
  return {
    data: (reverse ? series.reverse() : series).flat(), theme: choose, themeName: themeManifest.name,
    encoding, plugins: [{ type: 'TrendPlot', params }, { type: 'ChooseTooltip' }],
  } satisfies ChartSpec
}

export const chooseExample = makeExample()
