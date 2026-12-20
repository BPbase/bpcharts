import {useCases} from '@bpcharts/examples/uses'
import {standardCases} from '@bpcharts/examples/standard'
import { cases } from '@bpcharts/examples/rankings'
import { dataFormatOrder, getExampleDataFormat, type ChartPluginKey, type ExampleSpec } from './types'


/**
 * 範例總表 — 展示頁卡片與遊樂場的單一事實來源。
 * 規則提醒：Plugin 建構子參數的 key 同時決定初始顯示的 Layer
 * （傳 { Bar: {} } 只顯示 Bar；傳空物件則顯示系統預設層）。
 */
/**
 * 圖型相同的範例只留一個（官網展示用）：TrendPlot 留 S07，RankBubblePlot 留固定版與資料版，
 * ProgressPlot 留文章占比環，RadialRelationPlot 的熱詞影響力診斷留 S04。
 * 移除的案例仍保留在 examples 套件，供 /choose 比對頁使用。
 */
const omitted = new Set(['c04', 'a01', 'd01', 'm01', 'w03', 'w01'])

export const exampleRegistry: ExampleSpec[] = [
  ...[...cases,...[...standardCases,...useCases].map(c=>({...c,key:c.id}))].map(item => ({
    id:item.id, plugin:item.type, titleKey:item.id, dataKey:item.key,
    chart: { ...('encoding' in item && item.encoding ? { encoding: item.encoding } : {}), plugins: [
      { type: item.type, params: { ...item.params } },
      ...(item.id==='s10' ? [{type:'StackedLegend' as const}] : []),
      ...(['w02','d02'].includes(item.id)||['TrendPlot','ComparisonPlot','RadialRelationPlot'].includes(item.type) || (item.type==='RankPanelPlot' && item.id!=='rank-panel')
        ? [{type:'ChooseTooltip' as const}] : []),
    ] }
  })).filter(spec => !omitted.has(spec.id)),
]

/** 以 id 取得範例（找不到回傳 undefined） */
export function getExampleById(id: string): ExampleSpec | undefined {
  return exampleRegistry.find((spec) => spec.id === id)
}

/** 預設範例（遊樂場無 URL 參數時使用） */
export const defaultExample = exampleRegistry[0]

/** 依 Plugin 分組（展示頁 section 與切換選單用），保持 registry 順序 */
export function groupExamplesByPlugin() {
  const groups: { plugin: ChartPluginKey; examples: ExampleSpec[] }[] = []
  for (const spec of exampleRegistry) {
    const group = groups.find((g) => g.plugin === spec.plugin)
    if (group) group.examples.push(spec)
    else groups.push({ plugin: spec.plugin, examples: [spec] })
  }
  return groups.map(group => ({ ...group, dataFormats: [...new Set(group.examples.map(getExampleDataFormat))] }))
}

/** 展示頁依套件分組。目前只收錄 @bpcharts/plugin-choose。dataFormats 為套件內範例用到的所有資料模型。 */
export function groupExamplesByModule() {
  const groups = groupExamplesByPlugin()
  const used = new Set(groups.flatMap((g) => g.dataFormats))
  return [{ name: 'plugin-choose', groups, dataFormats: dataFormatOrder.filter((f) => used.has(f)) }]
}
