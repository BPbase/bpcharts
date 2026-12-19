import { keywords } from './rankings'
/**
 * 範例資料列，全為平面欄位。熱詞列以 type 記錄類別；
 * 共現關係另以 source、target 的連線列表示（core 的 graph 模型）。
 */
export type StandardRow = {
  id: string
  name?: string
  category?: string
  series?: string
  value: number
  type?: string
  positive?: number
  neutral?: number
  negative?: number
  percent?: number
  source?: string
  target?: string
  /** 宿主自用的附加資訊，Plugin 不讀取，原樣帶入點擊事件。 */
  data?: Record<string, unknown>
}

/** 情緒以 `value.fold` 展開：總聲量來自 value，三種情緒來自同名欄位。 */
export const emotionFold = {
  value: {
    fold: [
      { from: 'value', name: '總聲量' },
      { from: 'positive', name: '正面' },
      { from: 'neutral', name: '中立' },
      { from: 'negative', name: '負面' }
    ]
  }
}
const emotionCodes = ['S03', 'S10', 'C01', 'C02', 'C03', 'C07', 'C08', 'B01', 'B02', 'B03']
/** 熱詞節點的類別取自 type 欄；連線列由 source、target 辨識。 */
export const graphEncoding = { category: { from: 'type' } }
/** 觀點聚類的則數與後端算好的占比，以 fold 一起讀取。 */
export const percentFold = {
  value: {
    fold: [
      { from: 'value', name: '總聲量' },
      { from: 'percent', name: '占比' }
    ]
  }
}
const encodings: Partial<Record<string, Record<string, unknown>>> = {
  S04: graphEncoding,
  H01: graphEncoding,
  C05: percentFold,
  ...Object.fromEntries(emotionCodes.map((code) => [code, emotionFold]))
}

export const influenceDefaults = { mode: 'orbit', center: '旅行', total: 1000 } as const
export const standard = [
  ['S03', 'TOP10 熱詞分析', 'Top 10 keywords', 'ComparisonPlot', { mode: 'stacked', palette: 'keyword' }, 453],
  ['S04', '熱詞影響力診斷', 'Keyword influence', 'RadialRelationPlot', influenceDefaults, 550],
  ['S06', '觀點聚類分析', 'Opinion clusters', 'RankPanelPlot', { variant: 'opinion', total: 1000 }, 480],
  ['S07', '時間聲量趨勢', 'Mention trend', 'TrendPlot', { mode: 'emotion' }, 560],
  ['S08', '頻道聲量趨勢', 'Channel volume by date', 'DotMatrixPlot', { mode: 'calendar' }, 610],
  ['S09', '頻道聲量比例', 'Channel share', 'SharePlot', { mode: 'channel' }, 620],
  ['S10', '作者分析', 'Authors', 'RankPanelPlot', { variant: 'author' }, 702],
  ['C01', '總聲量比較', 'Compare mentions', 'ComparisonPlot', { mode: 'bar' }, 351],
  ['C02', '評價則數比較', 'Compare sentiment', 'ComparisonPlot', { mode: 'stacked' }, 351],
  ['C03', '評價比例比較', 'Sentiment share', 'SharePlot', { mode: 'emotion' }, 600],
  ['C04', '聲量趨勢比較', 'Compare trends', 'TrendPlot', { mode: 'topic' }, 560],
  ['C05', '觀點聚類比較', 'Compare clusters', 'RankPanelPlot', { variant: 'views', limit: 6 }, 1333],
  ['C06', '頻道來源比較', 'Compare channels', 'RankPanelPlot', { variant: 'channels', limit: 10 }, 1805],
  ['C07', '項目總聲量比較', 'Item mentions', 'ComparisonPlot', { mode: 'grouped' }, 373],
  ['C08', '項目聲量比例比較', 'Item percentages', 'ComparisonPlot', { mode: 'rate' }, 373],
  ['C09', '項目相關性比較', 'Item relevance', 'DotMatrixPlot', { mode: 'relation', bestScope: 'all' }, 399],
  ['C10', '項目連結度比較', 'Item connections', 'RadialRelationPlot', { mode: 'radar' }, 441],
  [
    'B01',
    '總聲量比較 Beta',
    'Volume · Beta',
    'ComparisonPlot',
    { mode: 'bar', palette: 'beta', order: 'asc' },
    413
  ],
  [
    'B02',
    '評價則數堆疊 Beta',
    'Stacked sentiment · Beta',
    'ComparisonPlot',
    { mode: 'stacked', palette: 'beta', order: 'asc' },
    413
  ],
  [
    'B03',
    '評價則數分組 Beta',
    'Grouped sentiment · Beta',
    'ComparisonPlot',
    { mode: 'grouped', palette: 'beta', order: 'asc' },
    413
  ],
  [
    'H01',
    '熱詞網絡',
    'Keyword network',
    'RadialRelationPlot',
    { mode: 'network', center: '旅行', total: 1000 },
    502
  ]
] as const
export type Code = (typeof standard)[number][0]
export type StandardId = Lowercase<Code>
export const standardCases = standard.map(([code, zh, en, type, params, height]) => ({
  id: code.toLowerCase() as StandardId,
  code,
  encoding: encodings[code],
  zh,
  en,
  type,
  params,
  height
}))
export type StandardCase = (typeof standardCases)[number]
export const standardPages = [...standardCases.map((c) => c.id), 'dashboard'] as const
export const topics = keywords(4).map((d) => d.name)
export const comparisonTopics = ['旅行', '美食']
export const keys = ['all', 'positive', 'neutral', 'negative'] as const
export const feelingTitles = ['總聲量', '正面', '中立', '負面']
export const types = ['people', 'location', 'group', 'brand', 'keyword']
export const typeNames = ['人物', '地點', '組織團體', '企業品牌', '關鍵字']

export type Scenario = 'normal' | 'update' | 'empty' | 'zero' | 'cross' | 'legacy' | 'uneven' | 'extra' | 'sparse'
// A category change queries a fresh top ten in Choose. Counts may overlap across words.
const influenceNames: Record<string, string[]> = {
  people: ['林映安', '陳思宇', '吳子晴', '李明哲', '黃欣怡', '周品妤', '許文傑', '張雅婷', '王柏翰', '劉家豪'],
  location: ['台北', '台中', '高雄', '花蓮', '台南', '宜蘭', '嘉義', '新竹', '台東', '金門'],
  group: [
    '登山社',
    '攝影社',
    '觀光協會',
    '健行隊',
    '單車社',
    '小旅行社',
    '導覽隊',
    '鳥會',
    '青年旅團',
    '旅遊協會'
  ],
  brand: ['山海', '晴旅', '漫步', '行跡', '飛鳥', '小島日記', '輕行', '遠景', '拾光', '暖風'],
  keyword: ['自由行', '住宿', '交通', '景點', '美食', '行程', '露營', '溫泉', '步道', '海岸']
}
export function dataFor(code: Code, scenario: Scenario = 'normal', category = 'all'): StandardRow[] {
  if (scenario === 'empty') return []
  const zero = scenario === 'zero'
  const alter = (n: number, i: number) =>
    zero ? 0 : scenario === 'update' ? Math.round(n * (i % 2 ? 1.35 : 0.48)) : n
  if (code === 'S04' && category !== 'all') {
    const names = influenceNames[category] ?? []
    const counts = [254, 254, 62, 51, 41, 39, 37, 37, 37, 34].map(alter)
    const links = [
      [0, 1, 0.59],
      [0, 2, 0.72],
      [0, 4, 0.86],
      [0, 6, 0.67],
      [0, 8, 0.56],
      [0, 9, 0.32],
      [1, 2, 0.68],
      [1, 3, 0.5],
      [1, 7, 0.71],
      [1, 9, 0.36],
      [2, 7, 0.4],
      [3, 9, 0.32],
      [4, 8, 0.41],
      [6, 7, 0.33]
    ]
    const nodes: StandardRow[] = names.map((name, i) => ({ id: category + '-' + i, name, type: category, value: counts[i] }))
    // 共現不分方向，每對熱詞一條連線。
    const edges = links
      .filter(([a, b]) => scenario !== 'sparse' || a % 2 === b % 2)
      .map(([a, b, weight]) => ({
        id: category + '-link-' + a + '-' + b,
        source: nodes[a].id,
        target: nodes[b].id,
        value: Math.round(Math.min(counts[a], counts[b]) * weight)
      }))
    return [...nodes, ...edges]
  }
  const words = keywords(code === 'S08' && scenario === 'extra' ? 16 : 10).map(({ id, name, category }, index) => {
    const positive = alter(50 - index * 4, index),
      neutral = alter(30 - index * 3, index),
      negative = alter(20 - index, index)
    return {
      id,
      name,
      category: name,
      value: positive + negative + neutral,
      positive,
      neutral,
      negative,
      type: category,
      data: { clusterId: 'cluster-' + index }
    }
  })
  const compare = words.slice(0, 4)
  // S03 依熱詞類型配色，類型放在 category。
  if (code === 'S03') return words.map((d) => ({ ...d, category: d.type }))
  if (code === 'S06' || code === 'S09') return words
  if (code === 'S04' || code === 'H01') {
    // H01 的共現則數依方向不同，兩個方向各一條連線；relation 先讀 source 到 target 的那條。
    const edges = words.flatMap((d, i) =>
      words
        .filter((r, k) => r.id !== d.id && (scenario !== 'sparse' || code !== 'S04' || k % 2 === i % 2))
        .map((r, j) => ({
          id: d.id + '-link-' + r.id,
          source: d.id,
          target: r.id,
          value: zero ? 0 : code === 'S04' ? 12 : 12 - j
        }))
    )
    return [...words, ...edges]
  }
  if (code === 'S10')
    return ['新聞作者', '社群作者'].flatMap((series, i) =>
      words.slice(0, scenario === 'uneven' && i ? 3 : 5).map((d) => ({ ...d, id: series + d.id, series }))
    )
  if (code === 'C05' || code === 'C06')
    return topics.flatMap((series, i) =>
      words
        .slice(code === 'C05' ? 4 : 0)
        .slice(0, scenario === 'uneven' ? 2 + i : 10)
        .map((d, j) => ({
          id: series + '-' + d.id,
          series,
          category: d.name,
          name: d.name,
          value: code === 'C05' ? alter(100 - i * 8 - 5 * j, i) : d.value,
          ...(code === 'C05' ? { percent: zero ? 0 : 22 - j, data: { clusterId: series + '-' + j } } : {})
        }))
    )
  if (code === 'S07' || code === 'C04' || code === 'S08') {
    const dates = Array.from({ length: scenario === 'cross' ? 12 : 7 }, (_, j) =>
      new Date(Date.UTC(2026, 11, (scenario === 'cross' ? 26 : 10) + j)).toISOString().slice(0, 10)
    )
    const groups = code === 'S07' ? keys : code === 'C04' ? topics : words.map((d) => d.name)
    return groups.flatMap((series, i) =>
      dates.flatMap((date, j) =>
        scenario === 'cross' && j === 4 && i === 1
          ? []
          : [
              {
                id: series + date,
                series,
                category: date,
                name: date,
                value: alter(60 - (i % 4) * 10 + ((j * ((i % 4) + 2)) % 15), j)
              }
            ]
      )
    )
  }
  if (code === 'C07' || code === 'C08')
    return comparisonTopics.flatMap((series, i) =>
      compare.map((row, j) => {
        const rate = code === 'C08'
        return {
          id: series + '-' + row.id,
          category: row.name,
          series,
          name: row.name,
          value: rate ? Math.min(100, alter(55 - 10 * i, j)) : Math.max(0, row.value - i),
          positive: rate ? alter(52 - 4 * i, j) : row.positive,
          negative: rate ? alter(45 + 10 * i, j) : row.negative,
          neutral: rate ? alter(60 - 20 * i, j) : Math.max(0, row.neutral - i)
        }
      })
    )
  const values = (i: number) =>
    comparisonTopics.map(
      (_, j) => Math.min(100, alter(j ? 60 - i * 10 : 30 + i * 10, i)) / (scenario === 'legacy' ? 100 : 1)
    )
  // C09 與 C10 共用同一份「項目 × 主題」資料：series 為項目識別、name 為項目名稱，category 為主題。
  if (code === 'C09' || code === 'C10')
    return topics.flatMap((series, i) =>
      comparisonTopics.map((topic, j) => ({
        id: series + '-' + topic,
        series,
        name: series,
        category: topic,
        value: values(i)[j]
      }))
    )
  return compare
}
