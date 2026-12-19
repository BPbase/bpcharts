import { choosePalettes as p } from '@bpcharts/theme-choose'
import { dot } from '../../shared/transition.js'
import type { Datum, Input } from '../../shared/types.js'
type Relation = Input<unknown>['relation']

export const roles = ['people', 'location', 'group', 'brand', 'keyword'] as const
export const roleNames = ['人物', '地點', '組織團體', '企業品牌', '關鍵字']
// 自身連線為共現矩陣的對角線次數，可與節點聲量不同；沒有時用節點聲量。
const denominator = (relation: Relation, d: Datum) => relation(d, d) ?? d.value

export function directional(relation: Relation, a: Datum, b: Datum) {
  const count = relation(a, b) ?? 0
  const value = count > 0 ? count : 0
  const from = denominator(relation, a),
    to = denominator(relation, b)
  return { value, ratio: from ? value / from : 0, reverseRatio: to ? value / to : 0 }
}

// Original hoverShadow dilates #5A5A5A by 8px and 5px at different opacities.
export function glow(x: number, y: number, size: number, hover: number) {
  return [
    { ...dot(x, y, size + 8, p.ui.label), opacity: 0.05 * hover },
    { ...dot(x, y, size + 5, p.ui.label), opacity: 0.13 * hover }
  ]
}
