/** 色票和陣列需要深層凍結，面板編輯時另建副本。 */
type Frozen<T> = { readonly [K in keyof T]: Frozen<T[K]> }
export function freeze<const T extends object>(value: T): Frozen<T> {
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object' && !Object.isFrozen(child)) freeze(child)
  }
  return Object.freeze(value) as Frozen<T>
}

function emotion(neutral: string, positive: string, negative: string) {
  return { neutral, positive, negative }
}

const keyword = {
  people: '#EFC57F', location: '#608D8C', group: '#5A5A5A', brand: '#DE6868', keyword: '#587791',
}
const { people: gold, keyword: blue, brand: red } = keyword
const green = '#7EAA81'
const teal = '#71BFBD'
const cyan = '#5496B1'
const channel = '#81A7A6'
const ring = emotion('#A0A0A0', gold, blue)
const topics = [red, blue, channel, gold, '#AAD0AC', '#9CCAC9', cyan, '#F1A086', '#8CDA92', '#AD85B2'] as const

/** 依原始主題序號取色。不可用目前畫面排序重建序號。 */
export const choosePalettes = freeze({
  topics,
  keyword,
  // 列表有行內色時用 keyword，這組只用於原始 CSS 備援。
  keywordList: { ...keyword, location: channel },
  keywordEmotion: {
    people: emotion('#F9E9D0', gold, '#BFA271'),
    location: emotion('#D1DEDE', channel, '#608D8C'),
    group: emotion('#BEBEBE', '#5A5A5A', '#828282'),
    brand: emotion('#F2C7C7', red, '#7B5959'),
    keyword: emotion('#C0D8E2', cyan, '#53666E'),
  },
  topicEmotion: [
    emotion('#F2C7C7', red, '#7D5959'),
    emotion('#C2CDD6', blue, '#545D65'),
    emotion('#D1DEDE', channel, '#606C6C'),
    emotion('#F9E9D0', gold, '#827560'),
    emotion('#E0EDE0', '#AAD0AC', '#6D786D'),
    emotion('#DAEBEB', '#9CCAC9', '#697676'),
    emotion('#C0D8E2', cyan, '#53676F'),
    emotion('#F9DCD2', '#F1A086', '#826A62'),
    emotion('#D5F1D7', '#8CD992', '#647B66'),
    emotion('#E0D2E2', '#AC85B2', '#6D626F'),
  ],
  badge: { fill: blue, text: '#FFFFFF', count: blue, opacity: [1, 0.8, 0.7, 0.6, 0.5] },
  influence: { all: '#364959', background: ['#FFF8EE', '#FFF0E8'], grid: '#DDDDDD', tick: '#AAAAAA', guide: '#EEEEEE', key: '#858585', divider: '#CECECE' },
  ring,
  ringSurface: { track: '#F0F0F0', center: '#FFFFFF' },
  wordRank: { positive: gold, positiveAccent: '#D8AB5F', negative: blue, negativeAccent: cyan, text: '#828282', background: 'rgba(216,216,216,0.05)' },
  opinion: [blue, teal],
  trend: { all: green, positive: gold, neutral: '#828282', negative: blue },
  axis: { text: '#606060', grid: '#E1E1E1', background: '#FAFAFA', marker: red, sliderTrack: '#F1F1F1', slider: blue },
  area: { opacity: 0.5, stops: [{ offset: 0, opacity: 1 }, { offset: 1, opacity: 0 }] },
  channelTrend: [teal, blue],
  channelShare: [red, '#B94141', channel, '#608D8C', '#AAD0AC', cyan, '#AAD0AC', blue, '#FFCA72', '#D8AB5F'],
  author: { news: '#71A075', social: teal },
  authorEmotion: { ...ring, neutral: '#D8D8D8' },
  reply: { ...ring, negative: '#496379' },
  usage: { progress: '#2FC8AC', track: '#E5E9F2' },
  dateRank: ['#E15454', '#9CCAC9', '#8CD992', gold, blue, cyan, '#AC85B2', '#AAD0AC', '#7EA981', '#F2A289'],
  beta: { all: '#709EE2', positive: '#F09B3F', neutral: '#DDDDDD', negative: '#999999' },
  betaLegend: [...topics.slice(0, 8), '#8CD992', '#AC85B2'],
  reactions: { like: red, wow: '#B94141', ha: channel, love: '#AAD0AC', cry: cyan, angry: '#FFCA72', fallback: '#D8AB5F' },
  fanpage: emotion('#FFCA72', '#ABD0AD', '#DE6867'),
  star: '#F5A623',
  glow: { red: '#EC6262', blue: cyan, green: '#8EBFBE' },
  ui: {
    body: '#37424B', label: '#5A5A5A', muted: '#828282', subtle: '#9B9B9B', background: '#FFFFFF',
    stripe: '#F9F9F9', panel: '#F1F1F1', border: '#BEBEBE', toggle: '#7F7F7F', negativeFallback: '#606B6B',
    network: '#323232', trendText: '#949494', table: '#F7F7F7', divider: '#E4E4E4', centerText: '#4A4A4A',
    frame: ['#F2F2F2', '#DEDEDE', '#EFF0F4', '#F8F8F8'],
  },
  widget: { header: '#5C7D99', divider: '#C7C7C7', text: '#7B7B7B', tooltip: '#333333', menu: '#F2F2F2', checkbox: '#C8CCD4' },
})

/** 原圖卡標題重點色，未使用卡片的內嵌圖沒有此設定。 */
export const chooseCardColors = freeze({
  S01: blue, S02: blue, S03: cyan, S04: cyan, S05: gold, S06: green, S07: green, S08: channel, S09: channel, S10: green,
  C01: blue, C02: gold, C03: gold, C04: green, C05: green, C06: channel, C07: gold, C08: gold, C09: cyan, C10: cyan,
  B01: blue, B02: gold, B03: gold, D01: blue, D02: channel, H01: cyan,
})
