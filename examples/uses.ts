import { dataFor, graphEncoding, influenceDefaults, type StandardRow, type Scenario } from './standard'

/** 留言情緒與評價監測以 `value.fold` 讀取同一列的三種情緒。 */
export const feelingFold = {
  value: {
    fold: [
      { from: 'positive', name: '正面' },
      { from: 'neutral', name: '中立' },
      { from: 'negative', name: '負面' }
    ]
  }
}

const applications = [
  [
    'A01',
    '新聞內文熱詞',
    'Article keywords',
    'RankBubblePlot',
    {
      layout: 'force',
      highlight: 'halo',
      forceStrength: 0.03,
      velocityDecay: 0.2,
      collisionSpacing: 2,
      radiusScale: 1.24,
      metric: 'frequency'
    }
  ],
  ['A02', '留言情緒', 'Reply sentiment', 'SharePlot', { mode: 'reply', origin: 'news' }],
  ['M01', '服務使用量', 'Service usage', 'ProgressPlot', { variant: 'usage', total: 100 }],
  [
    'D01',
    '展示版熱詞',
    'Demo keywords',
    'RankBubblePlot',
    { layout: 'force', highlight: 'halo', radiusScale: 0.92 }
  ],
  ['D02', '頻道日期排名', 'Channel date ranking', 'DotMatrixPlot', { mode: 'rank', limit: 10 }],
  ['W01', '熱詞影響力診斷', 'Keyword influence widget', 'RadialRelationPlot', influenceDefaults],
  ['W02', '24小時即時社群情緒指數', 'Social reactions', 'SharePlot', { mode: 'donut' }],
  ['W03', '24小時即時評價監測', 'Sentiment monitor', 'ProgressPlot', { emotion: 'positive' }],
  ['W04', '粉絲專頁即時社群情緒指數', 'Fan page reactions', 'ComparisonPlot', { mode: 'reaction' }]
] as const
export type UseCode = (typeof applications)[number][0]
export const hasBubbleScale = (code: UseCode) => ['A01', 'D01', 'D02', 'W01'].includes(code)
export type UseId = Lowercase<UseCode>
export const useCases = applications.map(([code, zh, en, type, params]) => ({
  code,
  id: code.toLowerCase() as UseId,
  zh,
  en,
  type,
  params,
  encoding: code === 'A02' || code === 'W03' ? feelingFold : code === 'W01' ? graphEncoding : undefined
}))
export const demoRoutes = {
  'quick-search': ['D01', 'S07', 'D02'],
  topics: ['D01', 'S07', 'D02'],
  'amnet-brand': ['S07', 'D02'],
  'npm-campaign': ['S07', 'S09']
} as const
export const widgets = {
  W01: 'keyword-influence',
  W02: 'fb-social-reaction',
  W03: 'media-emotion',
  W04: 'fanpage-social-reaction'
}
export type Widget = keyof typeof widgets
export const usePages = [
  ...useCases.map((c) => c.id),
  'article',
  'lab',
  ...Object.keys(demoRoutes),
  ...Object.keys(widgets).map((key) => 'embed-' + key.toLowerCase())
]
export const channels = ['news', 'ptt', 'youtube', 'dcard', 'facebook', 'pixnet', 'mobile01']
export const emotions = ['positive', 'neutral', 'negative'] as const
export const reactions = ['like', 'wow', 'ha', 'love', 'cry', 'angry'] as const
export const feeling = { positive: '正面', neutral: '中立', negative: '負面' }
export type State = Extract<Scenario, 'normal' | 'update' | 'empty' | 'zero'> | 'single'
export function sampleRow(id: string, name: string, value: number): StandardRow {
  return { id, category: id, name, value }
}
export function applicationData(
  code: UseCode,
  state: State = 'normal',
  source = 0,
  category = 'all'
): StandardRow[] {
  if (state === 'empty') return []
  const scenario = state === 'single' ? 'normal' : state
  const change = (v: number, i: number) =>
    state === 'zero'
      ? 0
      : Math.round((v * (state === 'update' ? (i % 2 ? 1.3 : 0.65) : 1)) / (1 + source * (0.5 + i * 0.15)))
  function rows(): StandardRow[] {
    if (code === 'W01') return dataFor('S04', scenario, category)
    if (code === 'A01' || code === 'D01')
      return dataFor('S03', scenario).map((d) => ({ ...d, series: String(d.type) }))
    if (code === 'D02')
      return channels.slice(0, 4).flatMap((series, index) =>
        Array.from({ length: 7 }, (_, j) => {
          const date = '2026-12-' + (10 + j)
          return {
            ...sampleRow(series + date, date, change(60 - index * 10 + ((j * (index + 2)) % 15), index)),
            series,
            category: date
          }
        })
      )
    if (code === 'M01')
      return ['帳號', '共用主題', '共用比較主題', '個人主題', '個人比較主題'].map((label, i) =>
        sampleRow('usage-' + i, label, change([62, 28, 85, 37, 50][i], i))
      )
    if (code === 'A02' || code === 'W03') {
      const counts = emotions.map((_, i) => change((code === 'W03' ? [420, 350, 230] : [42, 35, 23])[i], i))
      const [positive, neutral, negative] = counts
      return [{ ...sampleRow('sentiment', '評價', positive + neutral + negative), positive, neutral, negative }]
    }
    return reactions.map((e, i) => sampleRow(e, ['讚', '哇', '哈', '愛心', '嗚', '怒'][i], change(60 - i * 9, i)))
  }
  const list = rows()
  return state === 'single' ? list.slice(0, 1) : list
}
