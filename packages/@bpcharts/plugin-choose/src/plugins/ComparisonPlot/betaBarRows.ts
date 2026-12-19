import { ticks } from 'd3'
import { measureText } from '../../shared/types.js'
import { format } from '../../shared/transition.js'
import { titleLines } from './topicBarRows.js'

/** 比較 Beta 的座標軸至少高 300px。短名稱均分空間，長名稱及分組長條可推高圖表。 */
export function betaBarRows(width: number, titles: readonly string[], grouped = false) {
  const measure = measureText()
  const left = Math.min(180, Math.round(width * 0.43))
  const right = Math.min(120, Math.round(width * 0.16))
  const x = left - 26
  const lines = titles.map(title => titleLines(title, 14, x - 24, measure))
  const sizes = lines.map(parts => Math.max(grouped ? 38 : 28, parts.length * 20 + 4))
  const total = sizes.reduce((n, v) => n + v, 0)
  const remaining = Math.max(0, 300 - total) / Math.max(1, titles.length)
  let axisHeight = 0
  const rows = lines.map((parts, i) => {
    const size = sizes[i] + remaining
    const top = axisHeight
    axisHeight += size
    return { parts, size, top }
  })
  return { left, right, x, rows, axisHeight, height: Math.max(500, Math.ceil(axisHeight) + 200) }
}

// 沿用原圖的 95% 最大長度與約四段整數刻度。窄卡逐步減少刻度，單位必要時另排一行。
export function betaAxis(width: number, left: number, right: number, max: number) {
  const measure = measureText()
  const span = Math.max(1, width - left - right)
  const end = max ? max / 0.95 : 1
  const font = width < 440 ? 12 : 14
  const unitX = Math.min(width - 4, left + span + 48)
  for (let count = Math.max(1, Math.min(4, Math.ceil(max))); count >= 0; count--) {
    const values = count ? ticks(0, end, count).filter(Number.isInteger) : [0, max || 1]
    if (values.length < 2) continue
    let edge = 0
    let fits = true
    const marks = values.map(value => {
      const x = left + value / end * span
      const size = measure(format(value), font) * 1.07
      const labelX = Math.min(x, width - size / 2 - 4)
      if (labelX - size / 2 < edge + 5) fits = false
      edge = labelX + size / 2
      return { x, labelX, value }
    })
    if (fits || count === 0)
      return { marks, font, unitX, unitY: edge + 35 > unitX ? 47 : 27, span: span * 0.95 }
  }
  throw new Error('無法計算 Beta 刻度')
}
