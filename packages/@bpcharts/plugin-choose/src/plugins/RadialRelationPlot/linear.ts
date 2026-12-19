import { choosePalettes as p, keywordRole } from '@bpcharts/theme-choose'
import { bubbleFactor } from '../../shared/bubble.js'
import { dot, mark, text, transition } from '../../shared/transition.js'
import { measureText, truncate, type Datum, type Frame, type Input, type Scene } from '../../shared/types.js'
import { directional, glow, roleNames, roles } from './influence.js'
import type { Resolved } from './RadialRelationPlot.js'

/** Single-category influence. Query share and directional co-occurrence have different denominators. */
export function prepareLinear({ width: w, height: h, params: o, relation }: Input<Resolved>, rows: Datum[], previous: Scene) {
  const sorted = rows.sort((a, b) => b.value - a.value).slice(0, 10)
  const max = sorted[0].value
  const measure = measureText()
  const x = w / 2
  const font = Math.min(16, w / 19, h / 20)
  const axis = font * 2.1
  const step = Math.min(53, (h - font * 1.45) / (sorted.length + 0.5))
  const top = font * 1.4
  const bottom = h - font * 0.5
  const rowFont = Math.min(font, step * 0.85)
  const limit = Math.min(25, (step * 25) / 53, w / 13)
  const gap = limit + 5
  const ink = p.influence.all
  const category = keywordRole(sorted[0].category)
  const title = roleNames[roles.indexOf(category)]
  const margin = Math.min(20, w * 0.04)
  const titleWidth = Math.max(0, w - 2 * (margin + measure(title, font) + font))
  const guide = (cx: number, y: number) => ({
    x: cx,
    y: top,
    path: 'M0 0V' + Math.max(0, y - top),
    fill: 'none',
    stroke: p.influence.guide,
    line: 1
  })
  const nodes = sorted.map((d, i) => {
    const ratio = o.total ? d.value / o.total : undefined
    const displayValue = ratio === undefined ? '—' : (ratio * 100).toFixed(1) + '%'
    const name = truncate(d.name, x - gap - axis - font / 2, rowFont, measure)
    const links = sorted.flatMap((to, j) => {
      if (d === to) return []
      const { ratio } = directional(relation, d, to)
      if (ratio < 0.25) return []
      return [{ j, width: ratio < 0.5 ? 1 : ratio < 0.75 ? 5 : 10, key: JSON.stringify([d.id, to.id]) }]
    })
    return {
      d,
      name,
      links,
      displayValue,
      ratio,
      fill: p.keyword[keywordRole(d.category)],
      y: top + step * (i + 1),
      r: limit * bubbleFactor(d.value, max, o.sizeScaleType)
    }
  })
  return transition(previous, (t, { active, hover }) => {
    const f: Frame = {
      Spoke: [guide(axis, bottom - font), guide(x, bottom)],
      RelationLabel: [
        text(axis, font, '高', font, ink, 'middle', 400),
        text(axis, bottom - font / 2, '低', font, ink, 'middle', 400),
        ...Array.from('相關度', (c, i) =>
          text(axis - 1.25 * font, h / 2 + (i - 1) * font, c, font, ink, 'middle', 400)
        ),
        text(x, font, truncate(o.center, titleWidth, font, measure), font, '#000', 'middle', 700),
        text(w - margin, font, title, font, p.keyword[category], 'end', 700)
      ],
      ArcLink: [],
      Glow: [],
      LinearNode: [],
      Index: []
    }
    const points = nodes.map((n) => ({
      ...n,
      y: t('linearY:' + n.d.id, n.y, n.y),
      r: t('r:' + n.d.id, n.r)
    }))
    const selected = points.find((n) => n.d.id === active)
    points.forEach((n, i) => {
      const { d, r, y, fill, ratio, displayValue } = n
      const focused = selected === n
      const opacity = selected && !focused && !selected.links.some(({ j }) => j === i) ? 1 - 0.8 * hover : 1
      for (const { j, width, key } of n.links) {
        const dy = points[j].y - y
        const span = Math.min(Math.max(0, w - 2 * margin), (Math.abs(dy) * 50) / 53)
        // Reveal the quadratic curve from the source, keeping existing links attached during reordering.
        const u = t('link:' + key, 1)
        f.ArcLink.push({
          x,
          y,
          fill: 'none',
          stroke: points[j].fill,
          line: width,
          path: 'M0 0Q' + [span * u, (dy * u) / 2, 2 * span * u * (1 - u), dy * u].join(' '),
          opacity: focused ? 0.1 + 0.9 * hover : 0.1 * opacity
        })
      }
      if (focused) f.Glow.push(...glow(x, y, r, hover))
      f.LinearNode.push({
        ...dot(x, y, r, fill),
        opacity,
        target: mark(d, {
          rank: i + 1,
          ratio,
          percent: ratio === undefined ? undefined : ratio * 100,
          displayValue
        })
      })
      f.Index.push(
        { ...text(x - gap, y, n.name, rowFont, ink, 'end', 400), opacity },
        { ...text(x + gap, y, displayValue, rowFont, ink, 'start', 400), opacity }
      )
    })
    return f
  })
}
