import { measureText } from '../../shared/types.js'
import { linesFor, mobileLayout } from './mobile.js'

type Variant = 'views' | 'channels'
type Layout = 'compare' | 'compareTablet' | 'compareMobile'
type Item = { name: string; value: number }

export function comparisonLayout(
  variant: Variant,
  width: number,
  layout: Layout,
  shown: readonly (readonly Item[])[]
) {
  // 手機橫向與平板的圖寬會重疊。嵌入窄卡時也要保留數字和長條的空間。
  const mobile = layout === 'compareMobile' || width < 500
  const views = variant === 'views'
  if (views && mobile) {
    const titles = shown.map((list) => list.map((item) => item.name))
    return { ...mobileLayout('views', width, titles), mobile, start: 40, span: width - 80, stacked: true }
  }

  const measure = measureText()
  const stacked = views && width < 960
  const start = views ? Math.max(342, width - 318) : mobile ? 158 : 274
  const span = views
    ? width - start - 38
    : mobile
      ? width - start - 22
      : layout === 'compareTablet'
        ? width - 340
        : Math.min(580, width - start - 22)
  // 第一組標題的上緣比後續組間距少 2 至 3px。
  let offset = views ? -3 : mobile ? 0 : -2
  function channelLines(name: string, value: number) {
    // 逐列為頻道則數留白，其他列的長數字不使短名稱提早折行。
    const column = mobile ? 100 : 140
    const available = start - 12 - (mobile ? 11 : 40) - measure(String(value), 14) * 1.08 - 6
    return linesFor(name, Math.min(column, available), measure, 14, mobile ? 0 : 1)
  }
  const groups = shown.map((list) => {
    const header = offset
    offset += views ? 74 : 56
    const rows = list.map(({ name, value }) => {
      const top = offset
      const lines = views ? linesFor(name, 280, measure) : channelLines(name, value)
      const titleHeight = 36 + (lines.length - 1) * 16
      const height = views
        ? stacked ? titleHeight + 44 : Math.max(44, titleHeight)
        : 40 + (lines.length - 1) * 20
      offset += height
      return { top, height, lines }
    })
    return { header, rows }
  })
  return { groups, measure, mobile, start, span, stacked, height: offset + (views ? 10 : mobile ? 0 : 8) }
}

/** 主題觀點與頻道比較。傳入實際圖寬及各組完整名稱與則數，空頻道主題傳空陣列。 */
export function comparisonPanelHeight(
  variant: Variant,
  width: number,
  layout: Layout,
  items: readonly (readonly Item[])[],
  limit = 5,
  expanded = false
) {
  const shown = items.map((list) => (expanded ? list : list.slice(0, limit)))
  return comparisonLayout(variant, width, layout, shown).height + (items.some((list) => list.length > limit) ? 44 : 0)
}
