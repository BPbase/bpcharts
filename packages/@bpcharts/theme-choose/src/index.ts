import type { EncodingColor, ThemePreset } from '@orbcharts/core'
import { choosePalettes as p, freeze } from './palettes.js'

export { chooseCardColors, choosePalettes } from './palettes.js'

const colors = {
  data: p.topics,
  primary: p.ui.body,
  secondary: p.authorEmotion.neutral,
  dataContrast: [p.ui.background, p.ui.body],
  background: p.ui.background,
  sequential: [p.ui.background, p.keyword.keyword],
  diverging: [p.ring.negative, p.ui.background, p.ring.positive],
  trendColors: { red: p.keyword.brand, green: p.trend.all },
}

/** 蛛思原版只設計了淺色。dark 保留相同色值以相容 ThemePreset。 */
export const choose: ThemePreset = freeze({
  colorScheme: 'light', fontSize: '0.875rem', trendColor: 'auto',
  colors: { light: colors, dark: colors },
})

const aliases = { area: 'location', organization: 'group', other: 'keyword' } as const
export type KeywordRole = keyof typeof p.keyword
export type Emotion = keyof typeof p.ring
export function keywordRole(name: string): KeywordRole {
  if (Object.hasOwn(aliases, name)) return aliases[name as keyof typeof aliases]
  return Object.hasOwn(p.keyword, name) ? name as KeywordRole : 'keyword'
}

/** 供 encoding.color.assign 使用的固定語意集合。 */
export const choosePresets = freeze({
  keyword: { ...p.keyword, area: p.keyword.location, organization: p.keyword.group, other: p.keyword.keyword },
  ring: p.ring, trend: p.trend, author: p.authorEmotion, reply: p.reply, beta: p.beta,
  reactions: p.reactions, fanpage: p.fanpage, usage: p.usage,
})
export type ChoosePreset = keyof typeof choosePresets
export type ColorBy = Extract<EncodingColor['by'], 'series' | 'category' | 'dataset'>
export type Overrides = Readonly<Record<string, string | number>>

function checkColor(value: string | number) {
  if (typeof value === 'number' ? !Number.isSafeInteger(value) || value < 0 || value >= p.topics.length
    : typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
    throw new RangeError('Choose color must be #RRGGBB or an index from 0 to 9')
  }
}

/** 傳入原始主題順序一次，後續排序和過濾可重用此對照。 */
export function topicColors(names: readonly string[], emotion?: Emotion): Record<string, string> {
  if (names.length > p.topics.length || new Set(names).size !== names.length || names.some(name => !name.trim())) {
    throw new RangeError('Expected up to ten distinct, non-empty topic names')
  }
  if (emotion !== undefined && !Object.hasOwn(p.ring, emotion)) throw new RangeError('Invalid emotion')
  return Object.fromEntries(names.map((name, i) => [name, emotion ? p.topicEmotion[i][emotion] : p.topics[i]]))
}

/** 每次回傳獨立設定。個別圖層優先於系列覆寫，未指派名稱交給 core。 */
export function chooseEncoding(
  preset: ChoosePreset | Overrides,
  by: ColorBy = 'series',
  series: Overrides = {},
  layer: Overrides = {},
): { color: { by: ColorBy; assign: Record<string, string | number> } } {
  if (!['series', 'category', 'dataset'].includes(by)) throw new RangeError('Unsupported color dimension')
  if (typeof preset === 'string' && !Object.hasOwn(choosePresets, preset)) throw new RangeError('Unknown Choose preset')
  const assign = { ...(typeof preset === 'string' ? choosePresets[preset] : preset), ...series, ...layer }
  Object.values(assign).forEach(checkColor)
  return { color: { by, assign } satisfies EncodingColor }
}
