import { choosePalettes as colors } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { label, measureText, target, truncate, type Datum, type Frame, type Input, type Scene } from '../../shared/types.js'
import { defaults } from './defaults.js'
import { badgeLayout, validateBadge } from './layout.js'
import { badgePath } from './shape.js'
import type { RankBadgePlotPluginParams as Params, RankBadgePlotAllLayerParams as Layers } from './types.js'

// CSS ease (0.25, 0.1, 0.25, 1) applies separately to each WASA keyframe interval.
function cssEase(time: number) {
  if (time <= 0 || time >= 1) return time
  let low = 0,
    high = 1
  for (let i = 0; i < 20; ++i) {
    const t = (low + high) / 2
    const x = t * (0.75 * (1 - t) + t * t)
    if (x < time) low = t
    else high = t
  }
  const t = (low + high) / 2
  return t * (0.3 + t * (2.4 - 1.7 * t))
}

export function badgeHoverScale(t: number) {
  return t <= 0.8 ? 1 + 0.13 * cssEase(t / 0.8) : 1.13 - 0.03 * cssEase((t - 0.8) / 0.2)
}

/**
 * 同一 series 的多列合併為一個徽章：每列 name 為一個熱詞，依列序排列，數值取最大者。
 * 沒有 series 的列各自成為徽章，name 依空白拆成熱詞。
 */
export function badgeGroups(rows: Datum[]) {
  const groups = new Map<string, { d: Datum; words: string[] }>()
  for (const d of rows) {
    const word = d.name || d.category
    if (!d.series) {
      groups.set('row\u0000' + d.id, { d, words: word.split(/\s+/).filter(Boolean) })
      continue
    }
    const group = groups.get('series\u0000' + d.series)
    if (group) {
      group.words.push(word)
      group.d.value = Math.max(group.d.value, d.value)
    } else groups.set('series\u0000' + d.series, { d: { ...d, id: d.series, name: d.series }, words: [word] })
  }
  return [...groups.values()]
}

function prepare(input: Input<Params>): Scene {
  const { width, height, params: p, assigned } = input
  const groups = badgeGroups(input.rows)
  const rows = groups.map((g) => g.d)
  if (!rows.length) return empty(input, 'WordStack')
  const mobile = p.device === 'auto' ? input.mobile : p.device === 'mobile'
  const layout = badgeLayout(
    rows.map((r) => r.value),
    p,
    width,
    mobile
  )
  const zoom = Math.min(1, height / Math.max(1, layout.height - 40))
  const measure = measureText()
  const items = layout.items.map((item) => {
    const { d, words } = groups[item.index]
    const count = d.value.toLocaleString('zh-TW') + ' ' + p.unit
    const hit = target(d, words.join('、') + ' ' + count, {
      hotwords: words,
      rank: item.index + 1,
      displayValue: count
    })
    const lines = words.slice(0, 5).map((w) => truncate(w, item.size - 2 * item.inset, item.font, measure))
    return { ...item, lines, count, hit, fill: assigned(d, item.fill) }
  })
  const draw: Scene = ({ active, hover }) => {
    const frame: Frame = { Badge: [], WordStack: [], Count: [] }
    for (const b of items) {
      const h = active === b.hit.datum.id ? hover : 0
      const k = b.scale * zoom
      const scale = k * badgeHoverScale(h)
      const x = width / 2 + (b.x - width / 2) * zoom
      const y =
        (height - layout.height * zoom) / 2 +
        b.y * zoom +
        Math.min(25 * zoom, (height - (layout.height - 40) * zoom) / 2)
      const side = b.size * scale
      frame.Badge.push({
        x: x - (side * 189) / 380,
        y: y - side / 2,
        scale: side / 190,
        path: badgePath,
        fill: b.fill,
        gradient: b.gradient,
        opacity: active === b.hit.datum.id ? 1 : b.opacity,
        target: b.hit
      })
      b.lines.forEach((word, i) =>
        frame.WordStack.push(
          label(x, y + (i - (b.lines.length - 1) / 2) * b.line * scale, word, b.font * scale, colors.badge.text)
        )
      )
      frame.Count.push(label(x, y + (b.size * k) / 2 + 26 * k, b.count, 15 * k, colors.badge.count, 400))
    }
    return frame
  }
  draw.immediateLeave = true
  return draw
}
export const RankBadgePlot = defineChoosePlot<Params, Layers>(
  'RankBadgePlot',
  defaults,
  ['Badge'],
  ['WordStack', 'Count'],
  validateBadge,
  prepare
)
