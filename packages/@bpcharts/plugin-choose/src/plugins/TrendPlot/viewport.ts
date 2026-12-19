import type { Scene, PickData } from '../../shared/types.js'

export interface TrendViewport {
  start: number
  end: number
  count: number
  top: number
  bottom: number
  left: number
  right: number
}

/** The original zoom anchors the end date. A horizontal drag pans without changing the interval. */
export function bindViewport(
  root: Element,
  scene: () => Scene,
  emit: (data: PickData, event: MouseEvent) => void
) {
  const locate = (event: MouseEvent) => {
    const view = (scene() as Scene & { viewport?: TrendViewport }).viewport
    if (!view) return
    const box = root.getBoundingClientRect()
    const x = event.clientX - box.left,
      y = event.clientY - box.top
    if (x >= view.left && x <= view.right && y >= view.top && y <= view.bottom) return view
  }
  const send = (a: number, b: number, event: MouseEvent) => {
    emit({ id: 'window', name: 'window', action: 'pan', range: [a, b], value: b - a + 1 }, event)
  }
  let residual = 0,
    lastTime = 0
  const wheel = (event: Event) => {
    if (!(event instanceof WheelEvent) || event.ctrlKey || event.metaKey || !event.deltaY) return
    const view = locate(event)
    if (!view || view.count < 2) return
    const { start, end } = view
    if ((start === 0 && event.deltaY > 0) || (start >= end - 1 && event.deltaY < 0)) return
    if (event.timeStamp - lastTime > 180) residual = 0
    lastTime = event.timeStamp
    event.preventDefault()
    residual -= (event.deltaY * (event.deltaMode === 1 ? 16 : 1)) / 32
    const shift = Math.trunc(residual)
    residual -= shift
    const next = Math.max(0, Math.min(end - 1, start + shift))
    if (start !== next) send(next, end, event)
  }
  let release: (() => void) | undefined
  let dragged = false
  const down = (event: Event) => {
    if (!(event instanceof MouseEvent) || event.button !== 0) return
    dragged = false
    const view = locate(event)
    if (!view || view.end - view.start === view.count - 1) return
    release?.()
    const { start, end, count, left, right } = view
    let last = 0
    const move = (e: MouseEvent) => {
      const delta = Math.round(((event.clientX - e.clientX) * Math.max(1, end - start)) / (right - left))
      const offset = Math.min(count - end - 1, Math.max(-start, delta))
      if (offset === last) return
      last = offset
      dragged = true
      send(start + offset, end + offset, e)
    }
    release = () => {
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', release!)
      window.removeEventListener('blur', release!)
    }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', release)
    window.addEventListener('blur', release)
  }
  const click = (event: Event) => {
    if (dragged && event instanceof MouseEvent && event.detail > 0) event.stopPropagation()
    dragged = false
  }
  root.addEventListener('wheel', wheel, { passive: false })
  root.addEventListener('mousedown', down, true)
  root.addEventListener('click', click, true)
  return () => {
    release?.()
    root.removeEventListener('wheel', wheel)
    root.removeEventListener('mousedown', down, true)
    root.removeEventListener('click', click, true)
  }
}
