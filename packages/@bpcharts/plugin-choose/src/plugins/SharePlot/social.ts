import { hierarchy, treemap } from 'd3'
import { choosePalettes as p } from '@bpcharts/theme-choose'
import { type Datum, type Frame, type Scene, type Input } from '../../shared/types.js'
import { amount, mark, rect, format, text, transition, names, feelings } from '../../shared/transition.js'
import { empty } from '../../shared/contextObservables.js'
import { reaction, shareHit, icon } from '../../shared/social.js'
import type { SharePlotPluginParams as Params } from './types.js'

type Sector = (radius: number, thickness: number, start: number, end: number) => string
const isFeeling = (key: string): key is (typeof feelings)[number] => (feelings as readonly string[]).includes(key)

export function prepareSocial(input: Input<Params>, prev: Scene, sector: Sector) {
  const { params: o, width: w, height: h, rows } = input
  const reply = o.mode === 'reply'
  if (!rows.length) return empty(input, 'CenterText')
  const total = rows.reduce((n, d) => n + d.value, 0)
  const cx = w / 2,
    cy = h / 2
  if (reply) {
    // 留言情緒讀第一筆 fold 合併的三種情緒，依 fold 項目的順序排列。
    const row = rows[0]
    const parts = Object.keys(row.measures ?? {}).filter(isFeeling).map((emotion) => ({
      emotion,
      d: { ...row, id: row.id + '-' + emotion, value: amount(row, emotion) }
    }))
    const sum = parts.reduce((n, { d }) => n + d.value, 0)
    const r = Math.min(40, cx, cy)
    return transition(prev, (t, { active }) => {
      const f: Frame = {
        Slice: [{ x: cx, y: cy, path: sector(r, r * 0.2, 0, 1), fill: p.ringSurface.track }],
        CenterIcon: [icon(o.origin, cx, cy, r * 0.85)]
      }
      let pos = 0
      parts.forEach(({ d, emotion }) => {
        const value = sum ? d.value / sum : 0
        const end = pos + t('reply:' + d.id, value)
        if (end > pos)
          f.Slice.push({
            x: cx,
            y: cy,
            path: sector(r, r * 0.2, pos, end),
            fill: p.reply[emotion],
            opacity: active && active !== d.id ? 0.7 : 1,
            target: mark(
              { ...d, name: names[emotion] },
              { emotion, percent: value * 100, displayValue: format(d.value) + ' 則' }
            )
          })
        pos = end
      })
      return f
    })
  }
  const rose = o.mode === 'rose'
  const tree = o.mode === 'treemap'
  const radius = Math.min(w / 2, h / (rose ? 2.2 : 2.08))
  const max = Math.max(1, ...rows.map((d) => d.value))
  // Reactions keep a fixed angular order even when counts swap ranks.
  const sorted = tree ? rows.slice().sort((a, b) => b.value - a.value) : rows
  const largest = rows.reduce((best, d) => (d.value > best.value ? d : best))
  const cells = tree && total ? reactionCells(sorted, w, h) : []
  return transition(prev, (t, { active }) => {
    const f: Frame = { Slice: [], Rose: [], Treemap: [], ReactionIcon: [], CenterText: [], SliceLabel: [] }
    const values = new Map(sorted.map((d) => [d.id, t('count:' + d.id, d.value)]))
    const displayedTotal = Array.from(values.values()).reduce((sum, v) => sum + v, 0)
    const focus = sorted.find((d) => d.id === active) ?? largest
    if (!displayedTotal && !tree)
      f.Slice.push({ x: cx, y: cy, path: sector(radius, radius * 0.31, 0, 1), fill: p.ringSurface.track })
    if (tree && !displayedTotal) f.CenterText.push(text(cx, cy, '0 次', 16))
    let pos = 0
    sorted.forEach((d, i) => {
      const { key, fill } = reaction(d)
      const percent = total ? d.value / total : 0
      const chosen = active === d.id
      const target = shareHit(d, total)
      if (tree) {
        const cell = cells[i]
        const x = t('x:' + d.id, cell?.x0 ?? cx, cell?.x0 ?? cx),
          y = t('y:' + d.id, cell?.y0 ?? cy, cell?.y0 ?? cy)
        const width = t('w:' + d.id, cell ? cell.x1 - cell.x0 : 0),
          height = t('h:' + d.id, cell ? cell.y1 - cell.y0 : 0)
        if (width <= 0 || height <= 0) return
        f.Treemap.push({ ...rect(x, y, width, height, fill), target, opacity: active && !chosen ? 0.8 : 1 })
        if (key && Math.min(width, height) > 18)
          f.ReactionIcon.push(
            icon(
              key,
              x + width / 2,
              y + height / 2 - (height > 62 ? 12 : 0),
              Math.min(width * 0.6, height * 0.5, 40)
            )
          )
        if (width > 58 && height > 62)
          f.SliceLabel.push(
            text(
              x + width / 2,
              y + height / 2 + 18,
              format(values.get(d.id)!) + '次',
              14,
              '#FFFFFF',
              'middle',
              700
            )
          )
        return
      }
      const extent = t('extent:' + d.id, rose ? 1 / sorted.length : percent)
      const inner = radius * (rose ? 1 / 3 : 0.69)
      const outer =
        (rose ? inner + (radius - inner) * t('radius:' + d.id, d.value / max) : radius) +
        (chosen && d.value > 0 ? 3 : 0)
      const angle = (pos + extent / 2) * Math.PI * 2
      const offset = (inner + outer) / 2
      if (extent > 0 && outer > inner) {
        f[rose ? 'Rose' : 'Slice'].push({
          x: cx,
          y: cy,
          path: sector(outer, outer - inner, pos, pos + extent),
          fill,
          target,
          opacity: active && !chosen ? 0.78 : 1
        })
        const side = Math.min(rose ? 24 : 18, offset * extent * 5, outer - inner + 1)
        if (key && side > 5)
          f.ReactionIcon.push(icon(key, cx + Math.sin(angle) * offset, cy - Math.cos(angle) * offset, side))
      }
      pos += extent
    })
    if (!tree) {
      const key = reaction(focus).key
      const s = radius * (rose ? 0.29 : 0.48)
      if (key) f.CenterIcon = [icon(key, cx, cy - s * 0.36, s)]
      const current = values.get(focus.id)!
      const fraction = displayedTotal ? current / displayedTotal : 0
      f.CenterText.push(
        text(cx, cy + s * 0.49, format(current) + '次', s * 0.39, '#489AC0'),
        text(cx, cy + s * 0.91, format(fraction * 100) + '%', s * 0.22, p.ui.body)
      )
    }
    return f
  })
}

interface TreeNode {
  value: number
  children?: TreeNode[]
}
export function reactionCells(rows: Datum[], width: number, height: number) {
  const root = hierarchy<TreeNode>({ value: 0, children: rows.map((d) => ({ value: d.value })) }).sum(
    (d) => d.value
  )
  return treemap<TreeNode>().size([width, height]).paddingInner(2)(root).leaves()
}
