'use client'

import { useEffect, useRef } from 'react'
import styles from './field-hero.module.css'

/**
 * 首頁 Hero 背景「資料地形」。
 * 一排排平行線依合成的聲量峰值隆起，像等高線地形；由後往前畫並以白色填滿下方，前排會遮住後排。
 * 線條用主色、低透明度；通過最高峰的那一排改用紅色，峰頂加一個圓點，像趨勢圖標出的高點。
 * 峰值緩慢起伏，滑鼠移動時有輕微視差。減少動態效果時只畫靜止畫面；離開視窗或分頁隱藏時暫停。
 */

const BRAND = '#587791'
const ACCENT = '#DE6868'
// 合成的聲量峰：位置（地形座標 -1～1）與高度。最高的一座用紅色標示。
const peaks = [
  { x: -0.95, y: 0.35, a: 0.3, s: 0.26 },
  { x: -0.45, y: -0.25, a: 0.5, s: 0.22 },
  { x: 0.05, y: 0.3, a: 0.42, s: 0.24 },
  { x: 0.5, y: -0.05, a: 0.9, s: 0.2 },
  { x: 0.95, y: 0.4, a: 0.55, s: 0.25 },
  { x: 1.25, y: -0.45, a: 0.35, s: 0.3 },
]
const top = peaks.reduce((best, p, i) => (p.a > peaks[best].a ? i : best), 0)
const ROWS = 72
const STEPS = 160
const X_RANGE = 1.6

export function TerrainBackground() {
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = canvas.current
    const ctx = el?.getContext('2d')
    if (!el || !ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 }
    let w = 0
    let h = 0
    let raf = 0
    let visible = true
    let last = 0

    function resize() {
      const rect = el!.getBoundingClientRect()
      const ratio = Math.min(devicePixelRatio, 2)
      w = rect.width
      h = rect.height
      el!.width = Math.round(w * ratio)
      el!.height = Math.round(h * ratio)
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0)
    }

    function height(x: number, y: number, t: number) {
      let z = 0
      peaks.forEach((p, i) => {
        const breathe = 1 + 0.08 * Math.sin(t * 0.6 + i * 1.7)
        const d = ((x - p.x) ** 2 + (y - p.y) ** 2) / (2 * p.s * p.s)
        z += p.a * breathe * Math.exp(-d)
      })
      return z + 0.012 * Math.sin(6 * x + 2 * y + t * 0.4) + 0.006 * Math.cos(11 * x - 3 * y)
    }

    function draw(time: number) {
      const t = reduced ? 0 : time / 1000
      ctx!.clearRect(0, 0, w, h)
      // 地形座標投影到畫面：斜向俯視，x 向右上延伸，y 往前
      const scale = Math.min(w * 0.42, h * 0.75)
      const ox = w * 0.5 + pointer.x
      const oy = h * 0.52 + pointer.y
      const project = (x: number, y: number, z: number) => ({
        x: ox + scale * (0.95 * x + 0.32 * y),
        y: oy + scale * (-0.2 * x + 0.5 * y - 0.6 * z),
      })
      const peak = peaks[top]
      const accentRow = Math.round(((peak.y + 1) / 2) * (ROWS - 1))
      let peakPoint = { x: 0, y: 0 }
      for (let row = 0; row < ROWS; row++) {
        const y = -1 + (2 * row) / (ROWS - 1)
        const points = []
        for (let k = 0; k <= STEPS; k++) {
          const x = -X_RANGE + (2 * X_RANGE * k) / STEPS
          points.push(project(x, y, height(x, y, t)))
        }
        ctx!.beginPath()
        points.forEach((p, i) => (i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y)))
        // 白色填滿線下方，遮住後排
        ctx!.lineTo(points[STEPS].x, h + 40)
        ctx!.lineTo(points[0].x, h + 40)
        ctx!.closePath()
        ctx!.fillStyle = '#fff'
        ctx!.fill()
        ctx!.beginPath()
        points.forEach((p, i) => (i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y)))
        const accent = row === accentRow
        const depth = row / (ROWS - 1)
        ctx!.strokeStyle = accent ? ACCENT : BRAND
        ctx!.globalAlpha = accent ? 0.95 : 0.22 + 0.45 * depth
        ctx!.lineWidth = accent ? 1.8 : row % 6 === 0 ? 1.1 : 0.7
        ctx!.stroke()
        ctx!.globalAlpha = 1
        if (accent) peakPoint = project(peak.x, peak.y, height(peak.x, peak.y, t))
      }
      // 峰頂圓點與光暈
      const glow = ctx!.createRadialGradient(peakPoint.x, peakPoint.y, 0, peakPoint.x, peakPoint.y, 26)
      glow.addColorStop(0, ACCENT + '66')
      glow.addColorStop(1, ACCENT + '00')
      ctx!.fillStyle = glow
      ctx!.fillRect(peakPoint.x - 26, peakPoint.y - 26, 52, 52)
      ctx!.beginPath()
      ctx!.arc(peakPoint.x, peakPoint.y, 5, 0, Math.PI * 2)
      ctx!.fillStyle = ACCENT
      ctx!.fill()
      ctx!.lineWidth = 2
      ctx!.strokeStyle = '#fff'
      ctx!.stroke()
    }

    function tick(time: number) {
      raf = 0
      if (!visible || document.hidden) return
      // 地形變化很慢，約 30fps 就夠
      if (time - last > 32) {
        last = time
        pointer.x += (pointer.tx - pointer.x) * 0.12
        pointer.y += (pointer.ty - pointer.y) * 0.12
        draw(time)
      }
      raf = requestAnimationFrame(tick)
    }
    const resume = () => {
      if (!reduced && visible && !document.hidden && !raf) raf = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(() => {
      resize()
      draw(performance.now())
    })
    observer.observe(el)
    resize()
    draw(performance.now())
    if (reduced) return () => observer.disconnect()

    function onPointer(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return
      pointer.tx = (event.clientX / innerWidth - 0.5) * -18
      pointer.ty = (event.clientY / innerHeight - 0.5) * -10
    }
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      resume()
    })
    seen.observe(el)
    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('visibilitychange', resume)
    resume()
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      seen.disconnect()
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [])

  return (
    <div className={styles.plate} aria-hidden="true">
      <canvas ref={canvas} className={styles.terrain} />
    </div>
  )
}
