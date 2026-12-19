import { radarItemRows } from '../../shared/itemLabels.js'
import { bubbleFactor } from '../../shared/bubble.js'
import { choosePalettes as p, keywordRole } from '@bpcharts/theme-choose'
import { lineIcon, roleIcons } from '../../shared/icons.js'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import { hex, resolveTotal, validTotal, type Datum, type Frame, type Input, type Scene } from '../../shared/types.js'
import { text, dot, rect, short, topicColor, transition, format, mark } from '../../shared/transition.js'
import type {
  RadialRelationPlotPluginParams as Params,
  RadialRelationPlotAllLayerParams as Layers
} from './types.js'
import { defaults } from './defaults.js'
import { directional, glow, roles, roleNames } from './influence.js'
import { networkLinks, networkPercent } from './network.js'
import { prepareLinear } from './linear.js'
const influenceTicks = [
  ['高', 0.75],
  ['中', 0.375],
  ['低', 0.125],
  ['相關度', -0.2]
] as const
const angle = (i: number, n: number) => ((i + 0.5) * Math.PI * 2) / n - Math.PI / 2
const spokeAngle = (i: number) => angle(i, roles.length) - Math.PI / roles.length
const line = (x: number, y: number, x2: number, y2: number, stroke: string, width = 1) => ({
  x: 0,
  y: 0,
  path: 'M' + x + ' ' + y + 'L' + x2 + ' ' + y2,
  fill: 'none',
  stroke,
  line: width
})
const percent = (v: number) => Number((v * 100).toFixed(1)) + '%'
/** total、center 推導後的參數。 */
export type Resolved = Omit<Params, 'total'> & { total: number }
type Item = { d: Datum; scores: Map<string, number> }
/** radar 每列為「項目 × 主題」：series 為項目，category 為主題，value 為分數。依項目合併。 */
export function radarItems(rows: Datum[]) {
  const items = new Map<string, Item>()
  const topics = new Map<string, number>()
  for (const d of rows) {
    let item = items.get(d.series)
    if (!item) {
      // series 是項目識別碼，name 是顯示名稱，同名項目可用不同 series 區分。
      item = { d: { ...d, id: d.series, name: d.name || d.series, series: '', category: '', value: 0 }, scores: new Map() }
      items.set(d.series, item)
    }
    item.scores.set(d.category, d.value)
    item.d.value = Math.max(item.d.value, d.value)
    if (!topics.has(d.category)) topics.set(d.category, d.categoryIndex)
  }
  const order = [...topics].sort((a, b) => a[1] - b[1]).map(([name]) => name)
  return { items: [...items.values()], topics: order }
}
export function prepareRadialRelation(source: Input<Params>, previous: Scene) {
  const p0 = source.params
  const radar = p0.mode === 'radar',
    network = p0.mode === 'network'
  const radarData = radar ? radarItems(source.rows) : undefined
  // auto 分母為全部節點的聲量合計，分類圖也用同一分母。
  const center =
    p0.center === 'auto' || (network && !p0.center) ? (network ? source.rows[0]?.name ?? '' : '') : p0.center
  const o: Resolved = { ...p0, total: resolveTotal(p0.total, source.rows), center }
  const input: Input<Resolved> = { ...source, params: o }
  const { width: w, height: h, relation } = input
  const scoreOf = new Map(radarData?.items.map((item) => [item.d, item.scores]))
  const rows = radarData
    ? radarData.items.map((item) => item.d)
    : source.rows.filter((d) => o.category === 'all' || o.category === d.category)
  if (!rows.length) return empty(input, 'RelationLabel')
  if (o.mode === 'linear') return prepareLinear(input, rows, previous)
  const linked = network && o.networkLayout === 'linked'
  const orbit = o.mode === 'orbit'
  if (network)
    rows.sort((a, b) => roles.indexOf(keywordRole(a.category)) - roles.indexOf(keywordRole(b.category)))
  const stacked = radar && o.itemLayout === 'stacked'
  const compact = radar && w < 620
  const labels = radar && o.itemLabels === 'wrap' ? radarItemRows(w, stacked, rows.map((d) => d.name)) : undefined
  // 預留單欄清單的空間，窄螢幕仍要容納外圈編號。
  const listStep = Math.min(40, h / (rows.length + 5))
  const listTop = Math.min(360, h - listStep * (rows.length - 0.5))
  const side = radar ? Math.min(170, w * 0.3) : 0
  const roleCounts = new Map<string, number>()
  const cx = w / 2,
    cy = stacked
      ? Math.min(184, listTop / 2 + 4)
      : network
        ? Math.min(165, h * 0.33)
        : radar
          ? Math.min(h * 0.4, compact ? 175 : 170)
          : h / 2
  const radius = stacked
    ? Math.max(0, Math.min(144, w / 2 - 18, listTop - cy - 32))
    : orbit
      ? Math.min(w * 0.396, h * 0.344, 189)
      : network
        ? Math.min(w * 0.3, h * 0.21, 115)
        : Math.min(w * 0.39, h * 0.33, 144)
  const links = linked ? networkLinks(rows, radius, relation) : undefined
  // Original scale maps [-0.4, 1.3] to [half width, 0]. The spokes end at 0.
  const orbitRadius = (v: number) => (radius * (1.3 - v)) / 1.3
  const centerRadius = orbitRadius(1.1)
  // Use the third spoke and the same scale as the two orbit boundaries.
  const tickAngle = spokeAngle(2)
  const tickSize = Math.min(16, Math.max(10, radius / 9))
  const ticks = orbit
    ? influenceTicks.map(([caption, level]) => {
        const distance = orbitRadius(level)
        // Convert the original start-aligned, alphabetic SVG ticks to centered text.
        const x = cx + Math.cos(tickAngle) * distance + (level < 0 ? 0 : tickSize / 2)
        const y = cy + Math.sin(tickAngle) * distance - tickSize * 0.4
        return text(x, y, caption, tickSize, p.influence.tick, 'middle', 400)
      })
    : []
  const max = Math.max(1, ...rows.map((d) => d.value))
  const present = new Set(radarData?.topics)
  // 指定順序時先排已知主題，再保留其餘主題的資料順序。
  const order = radar && o.radarTopicOrder?.length ? o.radarTopicOrder : undefined
  const allTopics = order ? [...new Set([...order.filter((name) => present.has(name)), ...present])] : [...present]
  const topics = allTopics.filter((name) => !o.hidden.includes(name))
  const centers = rows.map((d, i) => {
    const role = keywordRole(d.category)
    const n = roles.indexOf(role)
    const index = (roleCounts.get(role) ?? 0) + 1
    roleCounts.set(role, index)
    const theta = orbit ? angle(n, 5) + (Math.floor(i / 5) % 2 ? 0.26 : -0.26) : angle(i, rows.length)
    const distance = orbit ? radius * (0.4 + 0.46 * (1 - d.value / max)) : radius
    const x = cx + Math.cos(theta) * distance
    const y = cy + Math.sin(theta) * distance
    const r = radar
      ? 14
      : network
        ? 16
        : Math.min(1, radius / 174) * 25 * bubbleFactor(d.value, max, o.sizeScaleType)
    // The largest topic for each item keeps the large dot even when another topic is hidden.
    let winner: string | undefined
    const scores = scoreOf.get(d) ?? new Map<string, number>()
    for (const name of order ? allTopics : scores.keys()) {
      if (!scores.has(name)) continue
      if (winner === undefined || scores.get(name)! > scores.get(winner)!) winner = name
    }
    const fill = radar ? p.ui.muted : p.keyword[role]
    return { d, x, y, r, role, theta, index, winner, fill: linked ? input.assigned(d, fill) : fill }
  })
  // Separate touching orbit labels without changing the value and relation encodings.
  if (o.mode === 'orbit')
    for (let k = 0; k < 28; k++)
      centers.forEach((a, i) => {
        for (const b of centers.slice(i + 1)) {
          const dx = b.x - a.x || 0.01,
            dy = b.y - a.y || 0.01
          const dist = Math.hypot(dx, dy),
            delta = Math.max(0, (a.r + b.r + 12 - dist) / 2)
          a.x -= (dx / dist) * delta
          a.y -= (dy / dist) * delta
          b.x += (dx / dist) * delta
          b.y += (dy / dist) * delta
        }
        // Reserve space for the fixed tick labels, including the node's hover radius.
        for (const tick of ticks) {
          const dx = a.x - tick.x
          const dy = a.y - tick.y
          const distance = Math.hypot(dx, dy)
          const clearance = a.r * 1.25 + tickSize * Math.SQRT1_2 + 3
          if (distance < clearance) {
            const direction = Math.atan2(dy, dx)
            a.x = tick.x + Math.cos(direction) * clearance
            a.y = tick.y + Math.sin(direction) * clearance
          }
        }
        const dist = Math.hypot(a.x - cx, a.y - cy)
        const min = centerRadius + a.r * 1.25 + 9
        if (dist < min) {
          const theta = Math.atan2(a.y - cy, a.x - cx)
          a.x = cx + Math.cos(theta) * min
          a.y = cy + Math.sin(theta) * min
        }
      })
  return transition(previous, (t, { active, hover }) => {
    const f: Frame = {
      Orbit: [],
      Spoke: [],
      Edge: [],
      Center: [],
      Glow: [],
      ArcLink: [],
      Node: [],
      LinearNode: [],
      Index: [],
      RelationLabel: [],
      SideList: []
    }
    const focus = active?.replace(/^side:/, '')
    const points = centers.map((c) => ({
      ...c,
      x: t('x:' + c.d.id, c.x, c.x),
      y: t('y:' + c.d.id, c.y, c.y),
      r: t('r:' + c.d.id, c.r)
    }))
    const selected =
      points.find((c) => c.d.id === focus) ??
      (radar || network ? points.find((c) => focus?.startsWith(c.d.id + ':')) : undefined)
    if (links) f.ArcLink = links.draw(points, selected?.d, hover)
    const connected = (d: (typeof rows)[number]) => selected && links?.connected(selected.d, d)
    const fade = selected && orbit ? 1 - 0.8 * hover : 1
    if (orbit) {
      const levels = [0.25, 0.5]
      levels.forEach((level, i) =>
        f.Orbit.push({ ...dot(cx, cy, orbitRadius(level), p.influence.background[i]), opacity: fade })
      )
      roles.forEach((role, i) => {
        const theta = angle(i, 5)
        const tx = cx + Math.cos(theta) * orbitRadius(-0.25)
        const ty = cy + Math.sin(theta) * orbitRadius(-0.25)
        const lines = i === 3 ? ['企業', '品牌'] : [roleNames[i]]
        lines.forEach((part, j) =>
          f.RelationLabel.push({
            ...text(
              tx,
              ty + (j - (lines.length - 1) / 2) * 18,
              part,
              w < 390 ? 11 : 16,
              p.keyword[role],
              'middle',
              700
            ),
            opacity: fade
          })
        )
        f.Spoke.push({
          ...line(
            cx,
            cy,
            cx + Math.cos(spokeAngle(i)) * radius,
            cy + Math.sin(spokeAngle(i)) * radius,
            p.influence.grid
          ),
          opacity: fade
        })
      })
      for (const tick of ticks) f.RelationLabel.push({ ...tick, opacity: fade })
      f.Center.push({ ...dot(cx, cy, centerRadius, p.ui.background), shadow: true, opacity: fade })
      const caption = short(o.center, 6)
      f.Index.push({
        ...text(
          cx,
          cy,
          caption,
          Math.min(16, (centerRadius * 1.8) / Math.max(1, caption.length)),
          p.influence.all,
          'middle',
          700
        ),
        opacity: fade
      })
    }
    if (radar || network) {
      for (let i = 5; i > 0; i--)
        f.Orbit.push({
          ...dot(cx, cy, (radius * i) / 5, i === 5 ? p.ui.stripe : 'none'),
          stroke: p.influence.grid,
          dash: i === 5 ? undefined : [3, 3],
          line: 0.8
        })
      const hub = network ? rows.find((d) => d.name === o.center) : undefined
      const list = network ? [o.center] : topics
      list.forEach((name, j) => {
        const topicIndex = allTopics.indexOf(name)
        const fill = network
          ? p.ui.muted
          : o.radarColors?.[topicIndex] ?? topicColor(topicIndex)
        // WASA uses half the usual circular Bezier tangent length for each radial segment.
        const tangent = (2 / 3) * Math.tan(Math.PI / (2 * points.length))
        const coords = points.map(({ d, x, y, winner, fill: nodeColor }, i) => {
          const raw = network
            ? o.total
              ? d.value / max
              : (hub ? relation(d, hub) ?? 0 : 0) / Math.max(1, d.value)
            : (scoreOf.get(d)?.get(name) ?? 0) / 100
          const targetRate = Number.isFinite(raw) ? Math.max(0, Math.min(1, raw)) : 0
          const rate = t('amount:' + JSON.stringify([d.id, name]), targetRate)
          const a = cx + (x - cx) * rate,
            b = cy + (y - cy) * rate
          const displayed = network && o.total ? t('pct:' + d.id, d.value / o.total) : rate
          const opacity =
            network && selected && selected.d.id !== d.id && !connected(d) ? 1 - 0.7 * hover : 1
          f.Spoke.push({ ...line(a, b, x, y, network ? nodeColor : p.ui.muted, 0.8), opacity })
          // Preserve item-first paint and hit order when tiny percentages overlap at the center.
          f.Node[i * list.length + j] = {
            ...dot(
              a,
              b,
              network ? 2 : t('point:' + JSON.stringify([d.id, name]), name === winner ? 8 : 4),
              network ? nodeColor : fill
            ),
            opacity,
            target: mark(
              { ...d, id: d.id + ':' + name },
              {
                topic: network ? d.name : name,
                item: network ? name : d.name,
                ratio: network && o.total ? d.value / o.total : targetRate,
                percent: (network && o.total ? d.value / o.total : targetRate) * 100
              },
              d.name + ' ' + name + ' ' + percent(displayed)
            )
          }
          if (network) {
            const label = linked
              ? networkPercent(displayed)
              : displayed >= 0.01 && displayed < 1 ? (displayed * 100).toFixed(1) + '%' : percent(displayed)
            f.RelationLabel.push({
              ...text(
                cx + (x - cx) * 1.4,
                cy + (y - cy) * 1.4,
                label,
                linked ? Math.max(8.4, 14 * rate) : Math.max(10, 16 * rate),
                nodeColor,
                'middle',
                700
              ),
              opacity
            })
          } else if (focus === d.id || focus === d.id + ':' + name) {
            const tx = cx + (x - cx) * 1.22
            const ty = cy + (y - cy) * 1.22
            // 文字碰到邊界時移到編號旁，避開圓形點擊區和下方清單。
            let labelX = tx
            let labelY = ty
            if (stacked) {
              labelX = Math.max(24, Math.min(w - 24, tx))
              if (Math.abs(labelX - x) < 36) labelY = y < cy ? y + 23 : y - 23 - (list.length - 1) * 14
              labelY = Math.max(8, Math.min(listTop - 16 - 14 * list.length, labelY))
            }
            f.RelationLabel.push(text(labelX, labelY + 14 * j, percent(rate), 11, fill))
          }
          return { a, b, dx: (cy - b) * tangent, dy: (a - cx) * tangent }
        })
        if (coords.length > 2) {
          let path = 'M' + coords[0].a + ' ' + coords[0].b
          coords.forEach((from, i) => {
            const to = coords[(i + 1) % coords.length]
            path += 'C' + [from.a + from.dx, from.b + from.dy, to.a - to.dx, to.b - to.dy, to.a, to.b].join(' ')
          })
          f.Edge.push({ x: 0, y: 0, path: path + 'Z', fill, opacity: network ? 0.24 : 0.35 })
        }
      })
      if (network) f.RelationLabel.push(text(cx, cy, o.center, 14))
      if (radar)
        for (let i = 1; i < 5; i++)
          f.Index.push(text(cx, cy - (radius * i) / 5, String(i * 20), 10, p.ui.subtle, 'middle', 700))
    }
    if (orbit && selected) {
      // Dense clusters leave little room next to each node. Keep both directional ratios legible.
      const related = points.filter((b) => b !== selected && directional(relation, selected.d, b.d).value > 0)
      const columns = Math.max(1, Math.floor(w / 125))
      const half = Math.ceil(related.length / 2)
      related.forEach((b, i) => {
        const link = directional(relation, selected.d, b.d)
        const edge = line(selected.x, selected.y, b.x, b.y, selected.fill, 1 + Math.min(6, link.ratio * 8))
        f.Edge.push({ ...edge, opacity: 0.8 })
        if (o.showRelationPercent) {
          const top = i < half
          const index = top ? i : i - half
          const cols = Math.min(columns, top ? half : related.length - half)
          const x = (w * ((index % cols) + 0.5)) / cols
          const y = top ? 12 + Math.floor(index / cols) * 28 : h - 26 - Math.floor(index / cols) * 28
          f.RelationLabel.push(
            text(x, y, short(b.d.name, 6) + ' · ' + format(link.value) + ' 則', 11, b.fill, 'middle', 600),
            text(x, y + 13, '→ ' + percent(link.ratio) + '   ← ' + percent(link.reverseRatio), 10, p.ui.body)
          )
        }
      })
    }
    points.forEach(({ d, x, y, r, fill, role, index }, i) => {
      const focused = focus === d.id || ((radar || network) && focus?.startsWith(d.id + ':'))
      const lit =
        focused || connected(d) || (!network && !radar && selected && directional(relation, selected.d, d).value > 0)
      const opacity =
        selected && !lit ? (network ? 1 - 0.7 * hover : radar ? 1 - 0.5 * hover : 1 - 0.8 * hover) : 1
      const size = r * (focused ? (radar || network ? 1 : 1 + 0.25 * hover) : 1)
      if (focused && orbit) f.Glow.push(...glow(x, y, size, hover))
      const itemLabel = radar && o.radarItemLabel === 'rank' ? (i + 1) + ' ' + d.name : undefined
      const hit = mark(
        d,
        {
          rank: i + 1,
          related: selected?.d.name,
          ...(selected && selected.d !== d ? directional(relation, selected.d, d) : {})
        },
        itemLabel
      )
      f.Node.push({ ...dot(x, y, size, fill), opacity, target: hit })
      const caption = network ? String(index) : radar ? String(i + 1) : short(d.name, 5)
      if (network)
        f.Index.push({ x: x - 11, y: y - 6, ...lineIcon(roleIcons[role], p.ui.background, 0.5, 2.4), opacity })
      f.Index.push({
        ...text(
          x + (network ? 6 : 0),
          y,
          caption,
          network ? 14 : Math.min(size * 0.95, (1.65 * size) / Math.max(1, caption.length)),
          p.ui.background,
          'middle',
          600
        ),
        opacity
      })
      const entry = labels?.rows[i]
      if (labels && entry) {
        const { left, top, indent, parts, extra } = entry
        const origin = stacked ? listTop : compact ? cy + radius + 55 : 35
        const sy = t('sideY:' + d.id, origin + top, origin + top)
        const weight = stacked ? 400 : 500
        f.SideList.push(
          {
            ...rect(left, sy - 13, labels.column, 26 + extra, 'transparent'),
            target: mark({ ...d, id: 'side:' + d.id }, { id: d.id, rank: i + 1 }, itemLabel)
          },
          { ...text(left, sy, caption, 14, fill, 'start', weight), opacity },
          ...parts.map((line, j) => ({
            ...text(left + (j ? 0 : indent), sy + j * 20, line, 14, fill, 'start', weight),
            opacity
          }))
        )
      } else if (stacked) {
        const sx = Math.min(40, w * 0.15)
        const sy = listTop + i * listStep
        const width = w - 2 * sx
        const name = short(d.name, Math.max(2, Math.floor((width - 24) / 14)))
        f.SideList.push(
          {
            ...rect(sx, sy - 13, width, 26, 'transparent'),
            target: mark({ ...d, id: 'side:' + d.id }, { id: d.id, rank: i + 1 }, itemLabel)
          },
          { ...text(sx, sy, caption, 14, fill, 'start', 400), opacity },
          { ...text(sx + 24, sy, name, 14, fill, 'start', 400), opacity }
        )
      } else if (radar || network) {
        const below = network || compact
        const colWidth = below ? Math.min(150, w * 0.46) : side
        const half = Math.ceil(points.length / 2)
        const col = linked ? Math.floor(i / half) : i % 2
        const row = linked ? i % half : Math.floor(i / 2)
        const sx = below ? cx - colWidth * col : Math.min(51, w * 0.06)
        const sy = below
          ? cy +
            radius +
            (network ? 96 : 55) +
            row * Math.min(28, (h - cy - radius - 65) / half)
          : 35 + Math.min(40, (h - 80) / points.length) * i
        const tx = network ? sx + colWidth / 2 - 39 : sx
        f.SideList.push({
          ...rect(sx, sy - 13, colWidth, 26, 'transparent'),
          target: mark({ ...d, id: 'side:' + d.id }, { id: d.id, rank: i + 1 }, itemLabel)
        })
        if (network) f.SideList.push({ x: tx, y: sy - 6, ...lineIcon(roleIcons[role], fill, 0.5, 2.4), opacity })
        f.SideList.push({
          ...text(
            tx + (network ? 14 : 0),
            sy,
            caption + '   ' + short(d.name, Math.max(2, Math.floor(colWidth / 14) - 3)),
            14,
            fill,
            'start',
            network ? 700 : 500
          ),
          opacity
        })
      } else {
        const labelY = orbit && y > cy && Math.abs(x - cx) < centerRadius + 22 ? y + size + 9 : y - size - 9
        f.RelationLabel.push({
          ...text(x, labelY, format(d.value) + ' 則', 11, p.ui.muted),
          opacity: selected ? 1 - 0.8 * hover : 1
        })
      }
    })
    return f
  })
}
export const RadialRelationPlot = defineChoosePlot<Params, Layers>(
  'RadialRelationPlot',
  defaults,
  ['Orbit', 'Spoke', 'Center', 'Edge', 'ArcLink', 'Glow', 'Node', 'LinearNode'],
  ['Index', 'RelationLabel', 'SideList'],
  (o) =>
    (o.radarColors === undefined ||
      (Array.isArray(o.radarColors) && o.radarColors.every((c) => typeof c === 'string' && hex(c)))) &&
    (o.radarTopicOrder === undefined ||
      (Array.isArray(o.radarTopicOrder) && o.radarTopicOrder.every((name) => typeof name === 'string'))) &&
    (o.radarItemLabel === undefined || o.radarItemLabel === 'auto' || o.radarItemLabel === 'rank') &&
    (o.networkLayout === undefined || o.networkLayout === 'auto' || o.networkLayout === 'linked') &&
    (o.itemLabels === undefined || o.itemLabels === 'auto' || o.itemLabels === 'wrap') &&
    (o.itemLayout === undefined || o.itemLayout === 'auto' || o.itemLayout === 'stacked') &&
    ['area', 'radius'].includes(o.sizeScaleType) &&
    ['orbit', 'linear', 'radar', 'network'].includes(o.mode) &&
    typeof o.category === 'string' &&
    typeof o.center === 'string' &&
    validTotal(o.total) &&
    typeof o.showRelationPercent === 'boolean' &&
    Array.isArray(o.hidden) &&
    o.hidden.every((s) => typeof s === 'string'),
  prepareRadialRelation,
  undefined,
  (o) => (o.mode === 'radar' ? 'series' : 'graph')
)
