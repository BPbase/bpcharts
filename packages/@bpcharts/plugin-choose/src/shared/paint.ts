import { registerCanvasPointerTarget } from '@orbcharts/core'
import { fontFamily, type Shape, type Target } from './types.js'

export type Interaction = (
  type: 'mousemove' | 'mouseover' | 'mouseout' | 'click' | 'mousedown',
  target: Target,
  event: Event
) => void
const ns = 'http://www.w3.org/2000/svg'
const svg = (name: string) => document.createElementNS(ns, name)
let sequence = 0

function set(node: Element, values: Record<string, string | number | undefined>) {
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined) node.removeAttribute(name)
    else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value))
  }
}

// Keep the same interactive node across animation frames so focus and hover survive.
export function svgPainter(group: SVGGElement, interact: Interaction) {
  const id = 'bp-paint-' + ++sequence
  const defs = svg('defs')
  const clip = svg('clipPath')
  clip.id = id + '-viewport'
  const viewport = svg('rect')
  clip.append(viewport)
  group.replaceChildren(defs)
  const nodes = new Map<string, SVGElement>()
  const targets = new WeakMap<SVGElement, Target>()
  function bind(node: SVGElement) {
    const send = (event: Event, type: Parameters<Interaction>[0]) => {
      const hit = targets.get(node)
      if (hit) interact(type, hit, event)
    }
    node.addEventListener('mousemove', (e) => send(e, 'mousemove'))
    node.addEventListener('mouseenter', (e) => send(e, 'mouseover'))
    node.addEventListener('mouseleave', (e) => send(e, 'mouseout'))
    node.addEventListener('focus', (e) => {
      if (node.matches(':focus-visible')) send(e, 'mouseover')
    })
    node.addEventListener('blur', (e) => send(e, 'mouseout'))
    node.addEventListener('mousedown', (e) => send(e, 'mousedown'))
    node.addEventListener('click', (e) => send(e, 'click'))
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        send(e, 'click')
      }
      if (e.key === 'Escape') send(e, 'mouseout')
    })
  }
  return {
    draw(items: Shape[], opacity: number) {
      const unused = new Set(nodes.keys())
      // Keep clip paths mounted while the data transform animates.
      const bounds = items.find((item) => item.clip)?.clip
      if (bounds) {
        set(viewport, bounds)
        if (!clip.parentNode) defs.append(clip)
      } else clip.remove()
      const unusedGradients = new Set(defs.querySelectorAll('linearGradient,radialGradient'))
      let previous = defs
      items.forEach((s, i) => {
        const tag = s.image
          ? 'image'
          : s.text !== undefined
            ? 'text'
            : s.path !== undefined
              ? 'path'
              : s.radius !== undefined
                ? 'circle'
                : 'rect'
        const key = tag + ':' + (s.target ? 'hit:' + s.target.datum.id : (s.key ?? i))
        let el = nodes.get(key)
        if (!el) {
          el = svg(tag)
          nodes.set(key, el)
          if (s.target) bind(el)
        }
        // Entering shapes can precede reused labels. Match the frame's paint order without
        // replacing the live targets or moving elements already in the right position.
        if (previous.nextSibling !== el) {
          if (el.parentNode === group && 'moveBefore' in group && typeof group.moveBefore === 'function')
            group.moveBefore(el, previous.nextSibling)
          else group.insertBefore(el, previous.nextSibling)
        }
        previous = el
        unused.delete(key)
        let fill = s.fill
        const stops = s.stops || s.gradient
        if (stops) {
          const tag = s.stops ? 'radialGradient' : 'linearGradient'
          const grad = defs.querySelector(tag + '#' + id + '-' + i) ?? svg(tag)
          grad.id = id + '-' + i
          unusedGradients.delete(grad)
          if (s.gradient) set(grad, { x2: '0%', y2: '100%' })
          stops.forEach((_, index) => {
            const stop = grad.children[index] ?? svg('stop')
            set(stop, {
              offset: index / (stops.length - 1),
              'stop-color': s.gradient?.[index] || s.fill,
              'stop-opacity': s.stops?.[index]
            })
            if (!stop.parentNode) grad.append(stop)
          })
          while (grad.children.length > stops.length) grad.lastElementChild?.remove()
          if (!grad.parentNode) defs.append(grad)
          fill = 'url(#' + grad.id + ')'
        }
        set(el, {
          transform: 'translate(' + s.x + ' ' + s.y + ') scale(' + (s.scale ?? 1) + ')',
          fill,
          opacity: (s.opacity ?? 1) * opacity,
          stroke: s.stroke,
          'stroke-width': s.line,
          'stroke-linecap': s.dash ? 'butt' : 'round',
          'stroke-linejoin': s.join,
          'stroke-dasharray': s.dash?.join(' '),
          'clip-path': s.clip ? 'url(#' + id + '-viewport)' : undefined,
          'pointer-events': s.target ? 'all' : 'none'
        })
        if (tag === 'image') set(el, { href: s.image, width: s.width, height: s.height })
        if (tag === 'circle') set(el, { r: s.radius })
        if (tag === 'rect') set(el, { width: s.width, height: s.height, rx: s.corner })
        if (tag === 'path') set(el, { d: s.path })
        if (tag === 'text') {
          set(el, {
            'text-anchor': s.anchor,
            'dominant-baseline': 'central',
            'font-family': fontFamily,
            'font-size': s.font,
            'font-weight': s.weight
          })
          if (el.textContent !== s.text) el.textContent = s.text!
        }
        // Keep vertical pointer tracking independent of horizontal date snapping.
        el.style.transition = s.slideX !== undefined ? 'translate 50ms ease-in-out' : ''
        el.style.translate = s.slideX !== undefined ? s.slideX + 'px 0' : ''
        el.style.backdropFilter = s.shadow === 'tooltip' ? 'blur(4px)' : ''
        el.style.filter =
          s.shadow === 'tooltip'
            ? 'drop-shadow(0px 0px 8px rgba(152,152,152,.35))'
            : s.shadow === 'channel'
              ? 'drop-shadow(0px 2px 2px rgba(0,0,0,.5))'
              : s.shadow
                ? 'drop-shadow(1px 2px 2px #0003)'
                : ''
        if (s.target) {
          targets.set(el, s.target)
          set(el, {
            'data-hit': s.target.datum.id,
            tabindex: 0,
            role: 'button',
            'aria-label': s.target.label,
            'aria-pressed': s.target.pressed === undefined ? undefined : String(s.target.pressed),
            cursor: 'pointer'
          })
        }
      })
      unusedGradients.forEach((g) => g.remove())
      for (const key of unused) {
        nodes.get(key)?.remove()
        nodes.delete(key)
      }
    },
    destroy: () => {
      nodes.clear()
      group.replaceChildren()
    }
  }
}

export function canvasPainter(canvas: HTMLCanvasElement, interact: Interaction) {
  const ctx = canvas.getContext('2d')!
  const paths = new Map<string, Path2D>()
  let hits: { path: Path2D; shape: Shape; target: Target }[] = []
  let last: Target | undefined
  const unregister = registerCanvasPointerTarget<Target>(canvas, {
    hitTest(x, y) {
      for (let i = hits.length - 1; i >= 0; i--) {
        const { path, shape: s, target } = hits[i]
        const k = s.scale ?? 1
        if (k && ctx.isPointInPath(path, (x - s.x) / k, (y - s.y) / k)) return target
      }
    },
    onPointerEvent({ type, hit, event }) {
      if (last?.datum.id !== hit?.datum.id) {
        if (last) interact('mouseout', last, event)
        if (hit) interact('mouseover', hit, event)
      }
      if (hit && type === 'mousemove') interact('mousemove', hit, event)
      last = hit ?? undefined
      if ((type === 'mousedown' || type === 'click') && hit) interact(type, hit, event)
    }
  })
  // Keyboard proxies do not intercept the core pointer dispatcher.
  const proxies = svg('g') as SVGGElement
  canvas.parentNode!.parentNode!.appendChild(proxies)
  const focus = svgPainter(proxies, interact)
  return {
    draw(items: Shape[], opacity: number, width: number, height: number) {
      const ratio = window.devicePixelRatio || 1
      if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio)
      if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      hits = []
      for (const s of items) {
        ctx.save()
        ctx.scale(ratio, ratio)
        if (s.clip) {
          ctx.beginPath()
          ctx.rect(s.clip.x, s.clip.y, s.clip.width, s.clip.height)
          ctx.clip()
        }
        ctx.translate(s.x, s.y)
        ctx.scale(s.scale ?? 1, s.scale ?? 1)
        ctx.globalAlpha = opacity * (s.opacity ?? 1)
        if (s.shadow) {
          ctx.shadowColor = '#0003'
          ctx.shadowBlur = 4 * ratio
          ctx.shadowOffsetY = 2 * ratio
        }
        const path = s.path !== undefined ? (paths.get(s.path) ?? new Path2D(s.path)) : new Path2D()
        if (s.path !== undefined) {
          if (paths.size > 50) paths.clear()
          paths.set(s.path, path)
        } else if (s.radius !== undefined) path.arc(0, 0, s.radius, 0, Math.PI * 2)
        else path.roundRect(0, 0, s.width!, s.height!, s.corner ?? 0)
        if (s.gradient) {
          const grad = ctx.createLinearGradient(0, s.gradientTop ?? 0, 0, s.gradientHeight ?? 190)
          s.gradient.forEach((color, i) => grad.addColorStop(i / (s.gradient!.length - 1), color))
          ctx.fillStyle = grad
        } else ctx.fillStyle = s.fill
        if (s.fill !== 'none') ctx.fill(path)
        if (s.stroke) {
          ctx.strokeStyle = s.stroke
          ctx.lineWidth = s.line ?? 1
          ctx.lineCap = s.dash ? 'butt' : 'round'
          ctx.lineJoin = s.join ?? 'miter'
          if (s.dash) ctx.setLineDash(s.dash)
          ctx.stroke(path)
        }
        if (s.target) hits.push({ path, shape: s, target: s.target })
        ctx.restore()
      }
      focus.draw(
        hits.map(({ shape }) => ({
          ...shape,
          fill: 'transparent',
          gradient: undefined,
          stroke: undefined,
          shadow: false
        })),
        1
      )
      proxies.querySelectorAll('[data-hit]').forEach((el) => el.setAttribute('pointer-events', 'none'))
    },
    destroy() {
      unregister()
      focus.destroy()
      proxies.remove()
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }
  }
}
