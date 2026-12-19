import { measureText, type Measure } from './types.js'

// 只在排版階段量測。第一行可預留編號，續行從舊版清單的左邊界開始。
function lines(title: string, width: number, measure: Measure, indent = 0, spacing = 0) {
  const result = ['']
  let used = indent
  for (const char of title) {
    const size = measure(char, 14) + spacing
    if (result.at(-1) && used + size > width) {
      result.push('')
      used = 0
    }
    result[result.length - 1] += char
    used += size
  }
  return result
}

/** grouped / rate 的項目列。最小列高取決於原有主題數和補位方式。 */
export function groupedItemRows(width: number, titles: readonly string[], minimum: number) {
  const measure = measureText()
  // 390px 手機的繪圖區寬 330px，舊版名稱欄從第 15px 到 115px，可排六個中文字。
  const left = Math.min(163, Math.max(width * 0.32, Math.min(115, width * 0.4)))
  const x = Math.min(46, width * 0.08, Math.max(15, left - 100))
  let height = 0
  const rows = titles.map((title) => {
    const parts = lines(title, left - x - 6, measure, 0, 1)
    const top = height
    const size = Math.max(minimum, 40 + parts.length * 20)
    height += size
    return { top, size, parts }
  })
  return { rows, height, left, x }
}

// 比較卡使用圖表實寬，窄卡和直排手機維持原有的分行方式。
export function relationColumns(width: number, stacked: boolean, compare: boolean) {
  if (compare && !stacked && width >= 540) {
    // 寬版點列從 384px 開始，寬 440px，右側至少留 16px。
    const wide = width >= 840
    return {
      x: 42, bestX: 137, itemWidth: 85, bestWidth: 172,
      left: wide ? 384 : 329, right: wide ? width - 824 : 38,
      headerExtra: wide ? 0 : 17, wide
    }
  }
  const compact = width < 540
  const inset = Math.min(45, width * 0.18)
  const left = Math.min(width * 0.47, 330)
  const x = stacked ? inset : compact ? 14 : 43
  const bestX = stacked ? inset : compact ? width * 0.48 : Math.min(138, left * 0.41)
  // 直排時沿用桌機 95px 的項目欄（含右距 10px）及 145px 的主題名稱欄。
  const itemWidth = stacked ? Math.min(85, width - 2 * inset) : bestX - x - 4
  const bestWidth = stacked ? Math.min(172, width - 2 * inset) : (compact ? width - 16 : left) - bestX
  return {
    x, bestX, itemWidth, bestWidth,
    left: stacked ? inset : compact ? 12 : left,
    right: stacked ? inset : compact ? 12 : 39,
    headerExtra: 0, wide: false
  }
}

/** relation 的文字欄及額外列高。寬版兩欄取較高者，直排版兩欄分別增高。 */
export function relationItemRows(
  width: number,
  stacked: boolean,
  items: readonly { item: string; best: string; reserve?: number }[],
  layout: 'auto' | 'bands' | 'compare' = 'auto'
) {
  const measure = measureText()
  const { itemWidth, bestWidth, headerExtra } = relationColumns(width, stacked, layout === 'compare')
  let extra = 0
  const rows = items.map(({ item, best, reserve = 0 }) => {
    const name = lines(item, itemWidth, measure)
    const topic = lines(best, bestWidth - 27, measure)
    const a = (name.length - 1) * 22
    const b = (topic.length - 1) * 22
    const offset = extra
    const growth = stacked ? a + b : Math.max(0, Math.max(a, b) - reserve)
    extra += growth
    return { name, topic, offset, growth, itemExtra: a, bestExtra: b }
  })
  return { rows, extra, itemWidth, bestWidth, headerExtra }
}

/** radar 的單欄、雙欄或側邊清單。雙欄同一列共用下一列起點。 */
export function radarItemRows(width: number, stacked: boolean, titles: readonly string[]) {
  const measure = measureText()
  const compact = !stacked && width < 620
  const x = stacked ? Math.min(40, width * 0.15) : Math.min(51, width * 0.06)
  const column = Math.min(150, stacked ? width - x * 2 : compact ? width * 0.46 : width / 2 - x - 162)
  let height = 0
  let top = 0
  const rows = titles.map((title, i) => {
    if (!compact || i % 2 === 0) top = height
    const indent = Math.max(24, measure(String(i + 1), 14) + 14)
    const parts = lines(title, column - 3, measure, indent)
    const extra = (parts.length - 1) * 20
    height = Math.max(height, top + extra + (compact ? 28 : 40))
    const left = compact ? width / 2 - column * (i % 2) : x
    return { left, top, indent, parts, extra }
  })
  return { rows, height, column }
}
