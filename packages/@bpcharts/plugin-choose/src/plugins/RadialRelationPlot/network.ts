import { choosePalettes as p } from '@bpcharts/theme-choose'
import type { Datum, Input, Shape } from '../../shared/types.js'

// 先取百分比到小數第二位。不到 1% 時保留精度，其餘依原清單顯示一位小數。
export function networkPercent(value: number) {
  const n = Math.round(value * 100 * 100) / 100
  return (n >= 1 && n !== 100 ? n.toFixed(1) : n) + '%'
}

type Position = { x: number; y: number; d: Datum }
export function networkLinks(rows: Datum[], radius: number, relation: Input<unknown>['relation']) {
  const neighbors = new Map<Datum, Set<Datum>>()
  const links: { i: number; j: number; arc: string }[] = []
  rows.forEach((d, i) => {
    if (d.value <= 0) return
    // 依類別排序後，只從前面的詞連到後面的詞。使用該詞在當前情緒下的聲量。
    for (let j = i + 1; j < rows.length; j++) {
      const other = rows[j]
      if (!((relation(d, other) ?? 0) / d.value > 0.25)) continue
      if (!neighbors.has(d)) neighbors.set(d, new Set())
      if (!neighbors.has(other)) neighbors.set(other, new Set())
      neighbors.get(d)!.add(other)
      neighbors.get(other)!.add(d)
      const forward = j - i <= rows.length / 2
      const gap = forward ? j - i : rows.length - j + i
      // 弧線通過兩點及外推的中點，每跨一格向外增加 5px。用弦長和弓高求圓半徑。
      const half = (gap * Math.PI) / rows.length
      const chord = radius * Math.sin(half)
      const height = radius * (1 - Math.cos(half)) + gap * 5
      const r = (chord * chord + height * height) / (2 * height)
      links.push({ i, j, arc: 'A' + [r, r, 0, Number(height > r), Number(forward)].join(' ') })
    }
  })
  return {
    connected: (a: Datum, b: Datum) => neighbors.get(a)?.has(b) ?? false,
    draw(points: Position[], selected: Datum | undefined, hover: number): Shape[] {
      return links.map(({ i, j, arc }) => {
        const a = points[i], b = points[j]
        return {
          x: 0,
          y: 0,
          path: 'M' + a.x + ' ' + a.y + arc + ' ' + b.x + ' ' + b.y,
          stroke: p.keyword.people,
          line: 1,
          fill: 'none',
          opacity: a.d === selected || b.d === selected ? 0.3 + hover * 0.7 : 0.3
        }
      })
    }
  }
}
