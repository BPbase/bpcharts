/**
 * 首頁三張核心表：以「國內旅遊」一週查詢為情境的仿真資料。
 * 名稱與數值均為虛構，依蛛思查詢結果的形狀與比例設計，不含作者、文章、帳號或真實統計。
 *
 * - D1 熱詞（keywords）：主題下的一個熱詞。
 * - D2 每日聲量（volume）：主題 × 日期 × 頻道的明細。
 * - D3 共現（links）：同一主題下兩個熱詞同時出現的則數，source、target 為 D1 的熱詞名稱。
 *
 * 三張表的 count 都是則數。主題層級的總量由 D2 以 Encoding 加總，不另建主題表。
 */
import { choosePalettes } from '@bpcharts/theme-choose'

export type Row = Record<string, string | number>
export type TableKey = 'keywords' | 'volume' | 'links'
export type Tables = Record<TableKey, Row[]>
export const tableKeys: TableKey[] = ['keywords', 'volume', 'links']

const zh = {
  topics: ['旅遊', '美食', '露營'],
  // 依一週聲量由高到低排列。core 加總後不依 value.sort 排序，頻道排名沿用資料順序。
  channels: ['社群', '新聞', '論壇', '部落格'],
  words: [
    [['花蓮', 'location'], ['溫泉', 'keyword'], ['自由行', 'keyword'], ['台東', 'location'], ['住宿', 'keyword'], ['步道', 'keyword'], ['晴旅旅行社', 'brand'], ['交通', 'keyword'], ['健行協會', 'group'], ['宜蘭', 'location']],
    [['夜市', 'keyword'], ['台南', 'location'], ['牛肉麵', 'keyword'], ['甜點', 'keyword'], ['小吃', 'keyword'], ['拾光咖啡', 'brand'], ['早午餐', 'keyword'], ['台中', 'location'], ['美食社團', 'group'], ['拉麵', 'keyword']],
    [['露營車', 'keyword'], ['苗栗', 'location'], ['帳篷', 'keyword'], ['南投', 'location'], ['星空', 'keyword'], ['營火', 'keyword'], ['山野裝備', 'brand'], ['野餐', 'keyword'], ['露營同好會', 'group'], ['新竹', 'location']],
  ],
}
const dates = Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 7 + i)).toISOString().slice(0, 10))
// 各主題每個熱詞的總則數，以及正面、負面占比，依熱詞順序遞減。
const scale = [1, 0.72, 0.55]
const positiveShare = [0.52, 0.61, 0.58]
const negativeShare = [0.16, 0.12, 0.1]
// 共現：[熱詞 A, 熱詞 B, 占較小一方則數的比例]。每對一列，不分方向。
const pairs = [
  [0, 1, 0.62], [0, 2, 0.48], [0, 3, 0.36], [0, 4, 0.41], [0, 5, 0.3], [1, 3, 0.44], [1, 4, 0.55], [1, 9, 0.38],
  [2, 4, 0.47], [2, 7, 0.52], [3, 5, 0.33], [4, 6, 0.29], [5, 8, 0.46], [6, 7, 0.27], [8, 9, 0.24],
] as const

function split(count: number, topic: number, salt: number) {
  const wobble = ((salt * 7) % 5) / 100
  const positive = Math.round(count * (positiveShare[topic] - wobble))
  const negative = Math.round(count * (negativeShare[topic] + wobble / 2))
  return { positive, neutral: count - positive - negative, negative }
}

/** 產生三張表。欄位鍵固定為英文，表頭另行翻譯。 */
export function homeTables(): Tables {
  const names = zh
  const keywords = zh.words.flatMap((list, t) =>
    list.map(([word, type], i) => {
      const count = Math.round((420 - i * 34 - ((i * i) % 7) * 3) * scale[t])
      return {
        id: 'w' + t + '-' + i,
        topic: names.topics[t],
        name: word,
        type,
        count,
        ...split(count, t, i),
        growth: Number((1 + ((i * 37 + t * 11) % 26) / 10).toFixed(1)),
      }
    })
  )
  const volume = names.topics.flatMap((topic, t) =>
    dates.flatMap((date, d) =>
      names.channels.map((channel, c) => {
        // 週末社群與部落格較多，新聞較平均。
        const weekend = d >= 5 ? (c === 0 || c === 3 ? 1.45 : 0.9) : 1
        const count = Math.round([168, 96, 54, 38][c] * scale[t] * weekend * (1 + ((d * 3 + c) % 5) / 12))
        return { id: 'v' + t + '-' + d + '-' + c, topic, date, channel, count, ...split(count, t, d + c) }
      })
    )
  )
  const links = names.topics.flatMap((topic, t) =>
    pairs.map(([a, b, rate], k) => {
      const smaller = keywords[t * 10 + b].count as number
      return {
        id: 'l' + t + '-' + k,
        topic,
        source: keywords[t * 10 + a].name,
        target: keywords[t * 10 + b].name,
        count: Math.round(smaller * rate),
      }
    })
  )
  return { keywords, volume, links }
}

/** 三種情緒的欄位；編輯任一欄時，count 改為三者之和。 */
export const emotionFields = ['positive', 'neutral', 'negative'] as const

/** 表頭欄位順序；id 不顯示。 */
export const tableColumns: Record<TableKey, string[]> = {
  keywords: ['topic', 'name', 'type', 'count', 'positive', 'neutral', 'negative', 'growth'],
  volume: ['topic', 'date', 'channel', 'count', 'positive', 'neutral', 'negative'],
  links: ['topic', 'source', 'target', 'count'],
}

const emotionNames = ['總聲量', '正面', '中立', '負面'] as const

/** 情緒以 value.fold 讀取。名稱對應 Plugin 的 emotionNames。 */
function emotionFold(total = true) {
  const [all, positive, neutral, negative] = emotionNames
  return [
    ...(total ? [{ from: 'count', name: all }] : []),
    { from: 'positive', name: positive },
    { from: 'neutral', name: neutral },
    { from: 'negative', name: negative },
  ]
}
function emotionParams() {
  const [all, positive, neutral, negative] = emotionNames
  return { emotionNames: { all, positive, neutral, negative } }
}

export type HomeSection = 'keywords' | 'volume' | 'links'
export type HomeView = {
  key: string
  /** 對照表中的圖表代號 */
  code: string
  plugin: 'RankBubblePlot' | 'ComparisonPlot' | 'RankPanelPlot' | 'ProgressPlot' | 'TrendPlot' | 'DotMatrixPlot' | 'SharePlot' | 'RadialRelationPlot'
  /** 讀取的資料表，依序合併 */
  tables: TableKey[]
  /** 資料表預設顯示的頁籤 */
  primary: TableKey
  /** 圖表高度（px），依蛛思卡片的內容量設定 */
  height: number
  encoding: Record<string, unknown>
  params: Record<string, unknown>
  /** 滑入時在資料表標出的欄位 */
  fields: string[]
}

const byTopic = { dataset: { from: 'topic' } }

/** 各段的圖表。單一主題的圖以 dataset 依主題拆分，datasetIndex 預設看第一個主題。 */
export function homeViews(): Record<HomeSection, HomeView[]> {
  const [all, positive, neutral, negative] = emotionNames
  const emotions = emotionParams()
  const topics = zh.topics
  const sum = { aggregate: 'sum' }
  return {
    keywords: [
      { key: 'ranking', code: 'S01', plugin: 'RankBubblePlot', tables: ['keywords'], primary: 'keywords', height: 420,
        encoding: { ...byTopic, category: { from: 'type' }, value: { from: 'count' } },
        params: { layout: 'force', highlight: 'halo' }, fields: ['topic', 'name', 'type', 'count'] },
      { key: 'growth', code: 'S01', plugin: 'RankBubblePlot', tables: ['keywords'], primary: 'keywords', height: 420,
        encoding: { ...byTopic, category: { from: 'type' }, value: { from: 'growth' } },
        params: { layout: 'force', highlight: 'halo', metric: 'growth' }, fields: ['topic', 'name', 'type', 'growth'] },
      { key: 'stacked', code: 'S03', plugin: 'ComparisonPlot', tables: ['keywords'], primary: 'keywords', height: 460,
        encoding: { ...byTopic, category: { from: 'type' }, value: { fold: emotionFold() } },
        params: { mode: 'stacked', palette: 'keyword', ...emotions }, fields: ['topic', 'name', 'type', 'count', ...emotionFields] },
      { key: 'positiveWords', code: 'S05', plugin: 'RankPanelPlot', tables: ['keywords'], primary: 'keywords', height: 420,
        encoding: { ...byTopic, value: { from: 'positive' } },
        params: { variant: 'words', ...emotions }, fields: ['topic', 'name', 'positive'] },
      { key: 'ring', code: 'S05', plugin: 'ProgressPlot', tables: ['keywords'], primary: 'keywords', height: 340,
        encoding: { ...byTopic, value: { ...sum, fold: emotionFold(false) } },
        params: { emotion: 'positive', ...emotions }, fields: ['topic', ...emotionFields] },
    ],
    volume: [
      { key: 'trend', code: 'S07', plugin: 'TrendPlot', tables: ['volume'], primary: 'volume', height: 460,
        encoding: {
          ...byTopic, category: { from: 'date' }, value: { ...sum, fold: emotionFold() },
          color: { by: 'series', assign: { [all]: choosePalettes.trend.all, [positive]: choosePalettes.trend.positive, [neutral]: choosePalettes.trend.neutral, [negative]: choosePalettes.trend.negative } },
        },
        params: { mode: 'emotion', unit: 'day' }, fields: ['topic', 'date', 'count', ...emotionFields] },
      { key: 'topicTrend', code: 'C04', plugin: 'TrendPlot', tables: ['volume'], primary: 'volume', height: 460,
        encoding: { series: { from: 'topic' }, category: { from: 'date' }, value: { from: 'count', ...sum } },
        params: { mode: 'topic', unit: 'day' }, fields: ['topic', 'date', 'count'] },
      { key: 'calendar', code: 'S08', plugin: 'DotMatrixPlot', tables: ['volume'], primary: 'volume', height: 520,
        encoding: { ...byTopic, series: { from: 'channel' }, category: { from: 'date' }, value: { from: 'count' } },
        params: { mode: 'calendar', period: dates[0].slice(0, 7) }, fields: ['topic', 'date', 'channel', 'count'] },
      { key: 'channelShare', code: 'S09', plugin: 'SharePlot', tables: ['volume'], primary: 'volume', height: 520,
        encoding: { ...byTopic, category: { from: 'channel' }, value: { from: 'count', ...sum } },
        params: { mode: 'channel', ...emotions }, fields: ['topic', 'channel', 'count'] },
      { key: 'total', code: 'C01', plugin: 'ComparisonPlot', tables: ['volume'], primary: 'volume', height: 340,
        encoding: { category: { from: 'topic' }, value: { ...sum, fold: emotionFold() } },
        params: { mode: 'bar', ...emotions }, fields: ['topic', 'count'] },
      { key: 'emotion', code: 'C02', plugin: 'ComparisonPlot', tables: ['volume'], primary: 'volume', height: 340,
        encoding: { category: { from: 'topic' }, value: { ...sum, fold: emotionFold() } },
        params: { mode: 'stacked', ...emotions }, fields: ['topic', 'count', ...emotionFields] },
      { key: 'emotionShare', code: 'C03', plugin: 'SharePlot', tables: ['volume'], primary: 'volume', height: 520,
        encoding: { category: { from: 'topic' }, value: { ...sum, fold: emotionFold() } },
        params: { mode: 'emotion', ...emotions }, fields: ['topic', ...emotionFields] },
      { key: 'channels', code: 'C06', plugin: 'RankPanelPlot', tables: ['volume'], primary: 'volume', height: 560,
        encoding: { series: { from: 'topic' }, category: { from: 'channel' }, value: { from: 'count', ...sum } },
        params: { variant: 'channels', limit: 4, ...emotions }, fields: ['topic', 'channel', 'count'] },
    ],
    links: [
      { key: 'influence', code: 'S04', plugin: 'RadialRelationPlot', tables: ['keywords', 'links'], primary: 'links', height: 560,
        encoding: { ...byTopic, category: { from: 'type' }, value: { from: 'count' } },
        params: { mode: 'orbit', center: topics[0] }, fields: ['topic', 'name', 'type', 'count', 'source', 'target'] },
      { key: 'network', code: 'H01', plugin: 'RadialRelationPlot', tables: ['keywords', 'links'], primary: 'links', height: 620,
        encoding: { ...byTopic, category: { from: 'type' }, value: { from: 'count' } },
        params: { mode: 'network', networkLayout: 'linked' }, fields: ['topic', 'name', 'type', 'count', 'source', 'target'] },
    ],
  }
}
