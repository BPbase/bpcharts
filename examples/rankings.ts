const labels = [
  '旅行',
  '美食',
  '音樂',
  '運動',
  '閱讀',
  '咖啡',
  '電影',
  '露營',
  '展覽',
  '散步',
  '園藝',
  '單車',
  '游泳',
  '早餐',
  '攝影',
  '親子',
  '登山',
  '健身',
  '手作',
  '烘焙'
]
const roles = ['people', 'location', 'group', 'brand', 'keyword']
export function keywords(n = 10) {
  return Array.from({ length: n }, (_, i) => ({
    id: 'word-' + i,
    name: labels[i % 20] + (i < 20 ? '' : String(Math.floor(i / 20) + 1)),
    category: roles[i % 5],
    value: i < 10 ? 100 - i * 8 : Math.max(1, 32 - Math.floor(i / 2))
  }))
}
export type Pattern = 'sample' | 'equal' | 'zero' | 'skew' | 'long'
/** 議題排行：每列為「議題 × 熱詞」，series 為議題，value 為議題聲量。RankBadgePlot 依 series 合併成一個徽章。 */
export function topics(n = 5, pattern: Pattern = 'sample') {
  return Array.from({ length: n }, (_, i) => {
    const value =
      pattern === 'equal'
        ? 50
        : pattern === 'zero'
          ? 0
          : pattern === 'skew'
            ? i === 0
              ? 10000
              : 1
            : Math.max(1, 120 - i * 18)
    return labels.slice(i, i + 5).map((word, j) => ({
      id: 'topic-' + i + '-' + j,
      series: '議題 ' + (i + 1),
      name: pattern === 'long' && j === 0 ? '城市散步與特色美食探索之旅' : word,
      value
    }))
  }).flat()
}

export const cases = [
  {
    id: 'keyword-classic',
    zh: '熱詞排行榜・固定版',
    en: 'Keywords · Classic',
    type: 'RankBubblePlot',
    key: 'chooseKeywords',
    params: { layout: 'fixed', highlight: 'classic' }
  },
  {
    id: 'keyword-bubble',
    zh: '熱詞排行榜・資料版',
    en: 'Keywords · Weighted',
    type: 'RankBubblePlot',
    key: 'chooseKeywords',
    params: { layout: 'force', highlight: 'halo', styles: { transitionDuration: 500 } }
  },
  {
    id: 'topic-classic',
    zh: '議題排行榜・名次版',
    en: 'Topics · Classic',
    type: 'RankBadgePlot',
    key: 'chooseTopics',
    params: { scaleBy: 'rank' }
  },
  {
    id: 'topic-weighted',
    zh: '議題排行榜・資料版',
    en: 'Topics · Weighted',
    type: 'RankBadgePlot',
    key: 'chooseTopics',
    params: { scaleBy: 'value', sizeScaleType: 'area' }
  },
  {
    id: 'progress',
    zh: '文章占比環',
    en: 'Article share',
    type: 'ProgressPlot',
    key: 'chooseProgress',
    params: { emotion: 'positive', total: 1000 },
    encoding: {
      value: {
        fold: [
          { from: 'positive', name: '正面' },
          { from: 'neutral', name: '中立' },
          { from: 'negative', name: '負面' }
        ]
      }
    }
  },
  {
    id: 'rank-panel',
    zh: '詞彙排行面板',
    en: 'Ranked words',
    type: 'RankPanelPlot',
    key: 'chooseWords',
    params: { emotion: 'positive', total: 420 }
  }
] as const
export const charts = [
  ...cases,
  { id: 'evaluation', zh: '評價分析', en: 'Sentiment analysis', type: 'ProgressPlot × 3 + RankPanelPlot × 2' }
] as const
export type ExampleId = (typeof charts)[number]['id']
export const inputs = {
  chooseKeywords: keywords(),
  chooseTopics: topics(),
  chooseProgress: [{ id: 'articles', name: '文章', positive: 420, neutral: 350, negative: 230 }],
  chooseWords: keywords().map(({ id, name, value }) => ({ id, name, value }))
}
