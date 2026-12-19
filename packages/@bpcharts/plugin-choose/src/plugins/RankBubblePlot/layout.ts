import { bubbleFactor } from '../../shared/bubble.js'
import { forceSimulation, forceX, forceY, forceCollide, forceManyBody, randomLcg } from 'd3'
import type { RankBubblePlotPluginParams as Options, Slot } from './types.js'

const sin = (a: number) => (a % 180 === 0 ? 0 : Math.sin((a * Math.PI) / 180))
const cos = (a: number) => (a % 180 === 90 ? 0 : Math.cos((a * Math.PI) / 180))
const distance = (a: Slot, b = { x: 0, y: 0 }) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
type Circle = Slot & { role: string; showLabel: boolean }

/** WASA compatibility. Its two tangent candidates share one record when both fit,
 * so the second (left) candidate wins. Keep its 5px collision tolerance and tie order. */
function place(placed: Circle[], radius: number, role: string, gap: number): Slot {
  const nearest: { point: Slot; matches: number; sum: number }[] = []
  for (let i = 0; i < placed.length; i++) {
    const a = placed[i]
    for (let j = i + 1; j < placed.length; j++) {
      const b = placed[j]
      const ab = a.radius + b.radius + gap
      const ac = a.radius + radius + gap
      const bc = b.radius + radius + gap
      const angle = (Math.acos(-(bc ** 2 - ab ** 2 - ac ** 2) / (2 * ab * ac)) * 180) / Math.PI
      const bearing = (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI
      const available = [bearing + angle, bearing - angle]
        .map((t) => ({
          x: a.x + sin(t) * ac,
          y: a.y + cos(t) * ac,
          radius
        }))
        .filter((p) => !placed.some((c) => distance(p, c) + 5 < radius + c.radius + gap))
      const point = available[available.length - 1]
      if (!point) continue
      for (let n = 0; n < available.length; n++) {
        const candidate = {
          point,
          matches: Number(a.role === role) + Number(b.role === role),
          sum: a.radius + b.radius
        }
        if (!nearest.length || distance(point) < distance(nearest[0].point)) nearest[0] = candidate
        else if (distance(point) === distance(nearest[0].point)) nearest.push(candidate)
      }
    }
  }
  // A manually supplied slot can leave no tangent site.
  if (!nearest.length) return { x: Math.max(...placed.map((c) => c.x + c.radius)) + radius + gap, y: 0, radius }
  const matches = Math.max(...nearest.map((n) => n.matches))
  const same = nearest.filter((n) => n.matches === matches)
  return (same.filter((n) => n.sum > same[0].sum).pop() ?? same[0]).point
}

export function fixedLayout(roles: string[], p: Options, mobile = false) {
  const circles: Circle[] = []
  const bands = mobile ? p.mobileRadiusBands : p.radiusBands
  for (const band of bands) {
    for (let n = 0; n < band.count && circles.length < roles.length; n++) {
      const i = circles.length
      const role = roles[i]
      const radius = band.radius
      const offset = radius + (circles[0]?.radius || 0) + p.space
      const point =
        p.slots[i] ??
        (i === 0
          ? { x: 0, y: 0, radius }
          : i === 1
            ? { x: circles[0].x + sin(p.startDeg) * offset, y: circles[0].y + cos(p.startDeg) * offset, radius }
            : place(circles, radius, role, p.space))
      circles.push({ ...point, role, showLabel: band.showLabel })
    }
  }
  return circles
}

export interface ForceNode extends Slot {
  id: string
  tx: number
  ty: number
  vx: number
  vy: number
  fx?: number | null
  fy?: number | null
  fromRadius: number
  displayedRadius: number
  showLabel: boolean
}

/** PartitionPlot.Bubble normalizes by the sum of squared weights. Keep live positions by id. */
export function forceLayout(
  data: { id: string; series: string; amount: number }[],
  p: Options,
  width: number,
  height: number,
  previous: ForceNode[] = []
): ForceNode[] {
  const old = new Map(previous.map((d) => [d.id, d]))
  const max = Math.max(...data.map((d) => d.amount))
  const weights = data.map((d) => bubbleFactor(d.amount, max, p.sizeScaleType))
  // PartitionPlot reserves 20px of padding per side. Keep small thumbnails usable.
  const size = Math.min(width, height)
  const scale = ((size - Math.min(40, size * 0.15)) * 0.45) / (Math.hypot(...weights) || 1)
  const series = [...new Set(data.map((d) => d.series))]
  const random = randomLcg(0.42)
  return data.map((d, i) => {
    const grouped = p.groupBy === 'series' && series.length > 1
    const theta = (series.indexOf(d.series) * Math.PI * 2) / series.length
    const prev = old.get(d.id)
    return {
      id: d.id,
      x: prev?.x ?? (random() - 0.5) * width,
      y: prev?.y ?? (random() - 0.5) * height,
      tx: grouped ? Math.cos(theta) * width * 0.28 : 0,
      ty: grouped ? Math.sin(theta) * height * 0.28 : 0,
      vx: prev?.vx ?? 0,
      vy: prev?.vy ?? 0,
      radius: Math.min(size / 2, weights[i] * scale * p.radiusScale),
      fromRadius: prev?.displayedRadius ?? 0,
      displayedRadius: prev?.displayedRadius ?? 0,
      showLabel: true
    }
  })
}

/** Match PartitionPlot.Bubble's force order, initial cooling and drag reheating. */
export function runForce(
  nodes: ForceNode[],
  { width, height, redraw }: { width: number; height: number; redraw: () => void },
  animate: boolean,
  updating: boolean,
  {
    forceStrength: strength,
    velocityDecay,
    collisionSpacing
  }: Pick<Options, 'forceStrength' | 'velocityDecay' | 'collisionSpacing'> = {
    forceStrength: 0.08,
    velocityDecay: 0.3,
    collisionSpacing: 2
  }
) {
  const radius = (node: ForceNode) => (updating && node.fromRadius ? node.displayedRadius : node.radius)
  const spacing = (node: ForceNode) => radius(node) + collisionSpacing
  const repulsion = (node: ForceNode) => -(radius(node) ** 2) * strength
  const collision = forceCollide<ForceNode>(spacing)
  const charge = forceManyBody<ForceNode>().strength(repulsion)
  // Keep free nodes on the visible canvas. Fixed drag positions still follow the pointer.
  function keepInside() {
    for (const node of nodes) {
      if (node.fx != null) continue
      const x = width / 2 - node.radius
      const y = height / 2 - node.radius
      node.x = Math.max(-x, Math.min(x, node.x))
      node.y = Math.max(-y, Math.min(y, node.y))
    }
  }
  const simulation = forceSimulation(nodes)
    .velocityDecay(velocityDecay)
    .force('collision', collision)
    .force('charge', charge)
    .force('x', forceX<ForceNode>((d) => d.tx).strength(strength))
    .force('y', forceY<ForceNode>((d) => d.ty).strength(strength))
    .alpha(updating ? 0.75 : 1)
    .on('tick', () => {
      keepInside()
      redraw()
    })
  function settle() {
    simulation.stop()
    while (simulation.alpha() >= simulation.alphaMin()) {
      simulation.tick()
      keepInside()
    }
  }
  if (!animate) {
    nodes.forEach((d) => {
      d.displayedRadius = d.radius
    })
    collision.radius(spacing)
    charge.strength(repulsion)
    settle()
  }

  let cleanup: (() => void) | undefined
  function mouseDown(id: string, event: MouseEvent) {
    if (event.button !== 0 || event.ctrlKey) return
    const node = nodes.find((d) => d.id === id)
    if (!node) return
    cleanup?.()
    const { x, y } = node
    let dragging = false
    const move = (e: MouseEvent) => {
      const dx = e.clientX - event.clientX,
        dy = e.clientY - event.clientY
      if (!dragging) {
        if (Math.hypot(dx, dy) < 3) return
        dragging = true
        simulation.alpha(1).restart()
      }
      node.fx = x + dx
      node.fy = y + dy
    }
    function end(e: Event) {
      cleanup?.()
      if (!dragging) return
      simulation.alpha(1)
      if (animate) simulation.restart()
      else {
        settle()
        redraw()
      }
      if (e.type === 'mouseup') {
        // Suppress the synthetic click immediately following a drag, as d3.drag does.
        const stopClick = (click: Event) => {
          click.preventDefault()
          click.stopImmediatePropagation()
        }
        window.addEventListener('click', stopClick, true)
        setTimeout(() => window.removeEventListener('click', stopClick, true), 0)
      }
    }
    cleanup = () => {
      node.fx = node.fy = null
      window.removeEventListener('mousemove', move, true)
      window.removeEventListener('mouseup', end, true)
      window.removeEventListener('blur', end)
      cleanup = undefined
    }
    window.addEventListener('mousemove', move, true)
    window.addEventListener('mouseup', end, true)
    window.addEventListener('blur', end)
    event.preventDefault()
  }
  return {
    mouseDown,
    resize() {
      if (updating) {
        collision.radius(spacing)
        charge.strength(repulsion)
      }
    },
    destroy() {
      cleanup?.()
      simulation.on('tick', null).stop()
    }
  }
}
