import { measureText, type Measure } from '../../shared/types.js'

type Variant = 'views' | 'channels'

// 依可用寬度折行，主題間保留舊版的間距。文字測量不在動畫幀內執行。
export function linesFor(title: string, available: number, measure: Measure, fontSize = 14, spacing = 1.6) {
  const lines: string[] = []
  let line = ''
  let width = 0
  for (const char of title) {
    const size = measure(char, fontSize) + spacing
    if (line && width + size > available) {
      lines.push(line)
      line = ''
      width = 0
    }
    line += char
    width += size
  }
  lines.push(line)
  return lines
}

export function mobileLayout(variant: Variant, width: number, titles: readonly (readonly string[])[]) {
  const views = variant === 'views'
  const measure = measureText()
  let offset = 0
  const groups = titles.map((list) => {
    const header = offset
    offset += views ? 72 : 56
    const rows = list.map((title) => {
      const lines = views ? linesFor(title, width - 52, measure) : [title]
      const top = offset
      // 觀點文字第一行 36px，數字 44px，長條含上下留白 47px。
      const height = views ? 127 + (lines.length - 1) * 16 : 40
      offset += height
      return { top, height, lines }
    })
    // 末列長條的下方空間與下一組標題的上方空間重疊。
    if (views) offset -= 29
    return { header, rows }
  })
  return { groups, measure, height: offset + 30 }
}

/** 以每組完整列名計算手機版高度。寬度、展開狀態或筆數上限改變時重新計算。 */
export function mobilePanelHeight(
  variant: Variant,
  width: number,
  titles: readonly (readonly string[])[],
  limit = 5,
  expanded = false
) {
  const shown = titles.map((items) => (expanded ? items : items.slice(0, limit)))
  return mobileLayout(variant, width, shown).height + (titles.some((items) => items.length > limit) ? 44 : 0)
}

export function opinionLayout(width: number, titles: readonly (readonly string[])[]) {
  const compact = width < 500
  const x = compact ? 4 : 10
  const left = Math.min(compact ? 95 : 155, width * 0.36)
  const tail = Math.min(compact ? 78 : 110, width * 0.31)
  const measure = measureText()
  let height = 0
  const groups = titles.map((list) =>
    list.map((title, index) => {
      const size = compact ? 12 : index ? 14 : 18
      const lineHeight = size + 2
      const lines = linesFor(title, left - x - (compact ? 5 : 15), measure, size, 0.3)
      const top = height
      const rowHeight = Math.max(84, lines.length * lineHeight + 24)
      height += rowHeight
      return { top, height: rowHeight, lines, lineHeight, size }
    })
  )
  return { x, left, tail, groups, height, compact }
}

/** 觀點聚類選用換行時，依繪圖區實際寬度與各系列標題計算含刻度與展開按鈕的高度。 */
export function opinionPanelHeight(
  width: number,
  titles: readonly (readonly string[])[],
  limit = 5,
  expanded = false
) {
  const shown = titles.map((items) => (expanded ? items : items.slice(0, limit)))
  return opinionLayout(width, shown).height + 26 + (titles.some((items) => items.length > limit) ? 44 : 0)
}
