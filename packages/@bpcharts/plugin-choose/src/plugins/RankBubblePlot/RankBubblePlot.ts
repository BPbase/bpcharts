import { choosePalettes as colors, keywordRole } from '@bpcharts/theme-choose'
import { defineChoosePlot, empty } from '../../shared/contextObservables.js'
import {
  label,
  measureText,
  positive,
  target,
  unit,
  type Frame,
  type Input,
  type Scene
} from '../../shared/types.js'
import type { RankBubblePlotPluginParams as Params, RankBubblePlotAllLayerParams as Layers } from './types.js'
import { defaults } from './defaults.js'
import { easeCubic } from 'd3'
import { fixedLayout, forceLayout, runForce, type ForceNode } from './layout.js'

export function validateBubble(p: Params) {
  return (
    ['fixed', 'force'].includes(p.layout) &&
    ['classic', 'halo'].includes(p.highlight) &&
    ['auto', 'desktop', 'mobile'].includes(p.device) &&
    ['area', 'radius'].includes(p.sizeScaleType) &&
    ['count', 'growth', 'frequency'].includes(p.metric) &&
    typeof p.unit === 'string' &&
    ['none', 'series'].includes(p.groupBy) &&
    positive(p.forceStrength) &&
    unit(p.velocityDecay) &&
    Number.isFinite(p.collisionSpacing) &&
    p.collisionSpacing >= 0 &&
    positive(p.radiusScale) &&
    positive(p.minFontSize) &&
    positive(p.bubbleFontAdjustRate) &&
    positive(p.haloScale) &&
    p.haloScale >= 1 &&
    p.haloDuration >= 0 &&
    Number.isFinite(p.haloDuration) &&
    Number.isFinite(p.startDeg) &&
    Number.isFinite(p.space) &&
    p.space >= 0 &&
    Array.isArray(p.haloStops) &&
    p.haloStops.length >= 2 &&
    p.haloStops.every(unit) &&
    Array.isArray(p.slots) &&
    p.slots.every((s) => positive(s.radius) && Number.isFinite(s.x) && Number.isFinite(s.y)) &&
    [p.radiusBands, p.mobileRadiusBands].every(
      (bands) =>
        Array.isArray(bands) &&
        bands.length > 0 &&
        bands.every(
          (b) => positive(b.radius) && Number.isInteger(b.count) && b.count > 0 && typeof b.showLabel === 'boolean'
        )
    )
  )
}

export function bubbleDisplayValue(amount: number, { metric, unit }: Pick<Params, 'metric' | 'unit'>) {
  const suffix = unit || (metric === 'growth' ? ' 倍' : metric === 'frequency' ? ' 次' : ' 則')
  return amount.toLocaleString('zh-TW') + suffix
}

type BubbleScene = Scene & { nodes?: ForceNode[] }

function prepare(input: Input<Params>, previous: BubbleScene): Scene {
  const { width, height, rows, params: p, assigned } = input
  const mobile = p.device === 'auto' ? input.mobile : p.device === 'mobile'
  const measure = measureText()
  const words = rows
    .map((d) => {
      const name = d.name || d.category
      const role = keywordRole(d.category)
      const amount = p.metric === 'growth' ? Math.round(d.value) : d.value
      return { id: d.id, series: d.series, d, role, name, amount, fill: assigned(d, colors.keyword[role]) }
    })
    .filter((w) => Number.isFinite(w.amount) && (p.layout === 'fixed' || w.amount > 0))
  if (!words.length) return empty(input, 'Word')
  const nodes = p.layout === 'force' ? forceLayout(words, p, width, height, previous.nodes) : undefined
  const points =
    nodes ??
    fixedLayout(
      words.map((w) => w.role),
      p,
      mobile
    )
  const halo = p.highlight === 'halo'
  const scale = nodes
    ? 1
    : Math.min(
        1,
        ...points.flatMap((c) => [width / 2 / (Math.abs(c.x) + c.radius), height / 2 / (Math.abs(c.y) + c.radius)])
      )
  const bubbles = points.map((c, i) => {
    const { d, name, amount, fill } = words[i]
    const displayValue = bubbleDisplayValue(amount, p)
    const r = c.radius * scale
    const size = Math.max(12, ((c.radius * 2) / Math.max(1, name.length)) * p.bubbleFontAdjustRate) * scale
    const font = Math.min(size, (r * 1.65 * size) / Math.max(measure(name, size), 1))
    const hit = target(d, name + ' ' + displayValue, { rank: i + 1, displayValue })
    return { point: c, r, font, name, fill, displayValue, hit, show: c.showLabel && font >= p.minFontSize }
  })
  const force =
    nodes && runForce(nodes, input, !input.reduced && p.styles.transitionDuration > 0, !!previous.nodes, p)
  const draw: BubbleScene = ({ active, hover, enter, pulse, reduced }) => {
    const frame: Frame = { Bubble: [], Word: [], Count: [], Ripple: [] }
    const focus = bubbles.find((c) => c.hit.datum.id === active)
    const dr = !halo && focus ? (Math.min(80 * scale, Math.max(50 * scale, focus.r * 1.2)) - focus.r) * hover : 0
    let changed = false
    bubbles.forEach((c, i) => {
      const selected = focus === c
      const dx = focus ? c.point.x - focus.point.x : 0
      const dy = focus ? c.point.y - focus.point.y : 0
      const push = dr / (Math.hypot(dx, dy) || 1)
      const x = width / 2 + c.point.x * scale + dx * push
      const y = height / 2 + c.point.y * scale + dy * push
      const node = nodes?.[i]
      let r: number
      if (node) {
        r = enter === 1 ? c.r : node.fromRadius + (c.r - node.fromRadius) * easeCubic(enter)
        changed ||= node.displayedRadius !== r
        node.displayedRadius = r
      } else {
        const entry = 1 - (1 - Math.max(0, Math.min(1, enter * 1.5 - (0.5 * i) / bubbles.length))) ** 3
        r = c.r * entry
      }
      if (selected) r += dr
      frame.Bubble.push({ x, y, radius: r, fill: c.fill, target: c.hit })
      // WASA btnRipple expands and fades once. Its 99% keyframe is already transparent.
      if (selected && !reduced && pulse < 0.99) {
        const t = pulse / 0.99
        frame.Ripple.push({
          x,
          y,
          radius: r * (1 + (p.haloScale - 1) * t),
          fill: c.fill,
          stops: p.haloStops,
          opacity: 1 - t
        })
      }
      if (c.show || selected) {
        const size = selected
          ? Math.min(r * 0.8, (r * 2 * p.bubbleFontAdjustRate) / Math.max(1, c.name.length))
          : (c.font * r) / c.r
        frame.Word.push(
          label(x, y - (selected ? Math.min(10, r * 0.22) * hover : 0), c.name, size, colors.ui.background)
        )
      }
      if (selected && hover >= 0.5) {
        const countSize = Math.min(20, r * 0.33, (1.6 * r) / c.displayValue.length)
        frame.Count.push(
          label(
            x,
            y + Math.min(0.52 * r, c.font * 0.6 + countSize * 0.45),
            c.displayValue,
            countSize,
            colors.ui.background
          )
        )
      }
    })
    if (changed) force?.resize()
    return frame
  }
  draw.nodes = nodes
  draw.mouseDown = force?.mouseDown
  draw.destroy = force?.destroy
  return draw
}
export const RankBubblePlot = defineChoosePlot<Params, Layers>(
  'RankBubblePlot',
  defaults,
  ['Bubble'],
  ['Ripple', 'Word', 'Count'],
  validateBubble,
  prepare
)
