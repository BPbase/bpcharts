import { measureText, type Measure } from '../../shared/types.js'

// 只在排版時拆行。保留名稱和數值原文給事件，不讓動畫過程中的數字改變列高。
export function titleLines(title: string, size: number, width: number, measure: Measure) {
  const lines = ['']
  for (const word of title.split(/([a-zA-Z0-9]+)/)) {
    const units = measure(word, size) <= width ? [word] : Array.from(word)
    for (const unit of units) {
      if (lines.at(-1) && measure(lines.at(-1) + unit, size) > width) lines.push('')
      lines[lines.length - 1] += unit
    }
  }
  return lines
}

/** 主題單條或堆疊所需的高度。values 只放當前顯示的各段數值。 */
export function topicBarRows(
  width: number,
  layout: 'desktop' | 'mobile',
  stack: boolean,
  input: readonly { title: string; values: readonly number[] }[]
) {
  const measure = measureText()
  const mobile = layout === 'mobile' || width < 560
  const wide = !mobile && width >= 900
  const inset = mobile ? 10 : stack ? 60 : wide ? 78 : 30
  const x = inset + (stack ? 32 : 30)
  const left = mobile ? (stack ? 140 : 120) : stack ? 292 : wide ? 310 : 261
  const font = mobile && !stack ? 12 : 14
  const leading = font + 2
  // 桌機的名稱保留舊版 55px 右內距。手機堆疊以長條起點限制名稱寬度。
  const titleWidth = mobile ? (stack ? left - x - 6 : 65) : stack ? 145 : 147
  const max = input.reduce((m, r) => Math.max(m, r.values.reduce((s, v) => s + v, 0)), 0)
  const last = Math.round(max) + '則'
  const tickWidth = measure(last, 12) * 1.1
  const valueWidth = Math.max(60, Math.ceil(measure(last, 14) * 1.08) + 6)
  // 長條和刻度共用左右界。八位數無法同列時將中間刻度往下移一行。
  const right = stack
    ? Math.max(mobile ? 20 : wide ? 90 : 60, Math.ceil(tickWidth / 2) + 4)
    : Math.max(mobile ? 80 : wide ? 108 : 97, valueWidth + 6)
  const span = Math.max(1, width - left - right)
  const middle = Math.round(max / 2) + (stack ? '則' : '')
  const tickOffset = measure(middle, 12) * 1.1 + tickWidth + 8 > span ? 19 : 0
  const top = stack ? 28 : 0
  let bottom = top
  const rows = input.map(({ title, values }) => {
    const parts = titleLines(title, font, titleWidth, measure)
    const numbers = values.map(v => String(Math.round(v)))
    const separate = stack && numbers.length > 1 && measure(numbers.join('  /  '), 12) * 1.1 > span - 8
    const size = stack
      ? Math.max(parts.length * leading + 6, 35 + (separate ? (numbers.length - 1) * 16 : 0))
      : 16 + parts.length * leading
    const row = { top: bottom, parts, size, separate }
    bottom += size
    return row
  })
  const height = bottom + (stack ? 50 : 28) + tickOffset
  return { rows, mobile, inset, x, left, right, top, bottom, height, tickOffset, font, leading, valueWidth }
}
