import { describe, expect, it } from 'vitest'
import {
  RankBadgePlot,
  RankBubblePlot,
  RankPanelPlot,
  badgeDefaults,
  badgeLayout,
  badgeScale,
  evaluationRecipe,
  keywordBubble,
  panelHeight,
  percentage,
  topicWeighted
} from '../index.js'
import { defaults as bubble } from '../plugins/RankBubblePlot/defaults.js'
import { badgeHoverScale } from '../plugins/RankBadgePlot/RankBadgePlot.js'
import { fixedLayout, forceLayout, runForce } from '../plugins/RankBubblePlot/layout.js'
import { bubbleDisplayValue, validateBubble } from '../plugins/RankBubblePlot/RankBubblePlot.js'
import { barWidth } from '../plugins/RankPanelPlot/RankPanelPlot.js'
import { prepareProgress } from '../plugins/ProgressPlot/ProgressPlot.js'
import { defaults as ring } from '../plugins/ProgressPlot/defaults.js'
import type { Scene } from '../shared/types.js'

describe('RankBubblePlot', () => {
  it('預設單位依指標決定，指定單位只取代數字後的文字', () => {
    expect(bubble.unit).toBe('')
    for (const [metric, suffix] of [['count', ' 則'], ['frequency', ' 次'], ['growth', ' 倍']] as const) {
      expect(bubbleDisplayValue(1200, { ...bubble, metric })).toBe('1,200' + suffix)
      expect(bubbleDisplayValue(1200, { ...bubble, metric, unit: '篇' })).toBe('1,200篇')
    }
    expect(bubbleDisplayValue(12.5, { ...bubble, unit: ' 人次' })).toBe('12.5 人次')
  })

  it('固定與力導向版面可還原預設單位，拒絕非字串單位', () => {
    for (const layout of ['fixed', 'force'] as const) {
      const plot = new RankBubblePlot({ layout, unit: '篇' })
      expect(plot.getParams().unit).toBe('篇')
      plot.updateParams({ unit: '' })
      expect(plot.getParams().unit).toBe('')
      expect(RankBubblePlot.manifest.validate({ ...bubble, layout, unit: 12 })).toBe(false)
    }
  })

  it('matches the original 1000px synthetic sample at each center and radius', () => {
    const roles = ['people', 'location', 'group', 'brand', 'keyword']
    const circles = fixedLayout([...roles, ...roles], bubble)
    expect(circles.map((c) => [Math.round(c.x + 500), Math.round(c.y + 435), c.radius])).toEqual([
      [500, 435, 55],
      [590, 511, 55],
      [480, 551, 55],
      [389, 475, 55],
      [611, 395, 55],
      [525, 330, 45],
      [429, 353, 45],
      [376, 583, 45],
      [336, 382, 45],
      [455, 261, 45]
    ])
  })
  it('respects desktop capacity, mobile hidden labels and extra slots', () => {
    const roles = Array.from({ length: 80 }, (_, i) => String(i % 5))
    const desktop = fixedLayout(roles, bubble)
    expect(desktop).toHaveLength(75)
    expect(desktop.map((c) => c.radius).filter((r) => r === 20)).toHaveLength(50)
    expect(desktop.every((c) => Number.isFinite(c.x + c.y))).toBe(true)
    const mobile = fixedLayout(roles, bubble, true)
    expect(mobile).toHaveLength(21)
    expect(mobile.filter((c) => c.showLabel)).toHaveLength(18)
    const slot = { x: -17, y: 33, radius: 38 }
    expect(fixedLayout(roles.slice(0, 3), { ...bubble, slots: [slot] })[0]).toMatchObject(slot)
    expect(fixedLayout([], bubble)).toEqual([])
  })
  it('uses a stable seed and area or radius weighting', () => {
    const rows = [
      { id: 'a', amount: 100, series: 'a' },
      { id: 'b', amount: 25, series: 'b' }
    ]
    const layout = forceLayout(rows, bubble, 600, 400)
    expect(forceLayout(rows, bubble, 600, 400)).toEqual(layout)
    expect(layout[0].radius / layout[1].radius).toBeCloseTo(2)
    const linear = forceLayout(rows, { ...bubble, sizeScaleType: 'radius', groupBy: 'series' }, 600, 400)
    expect(linear[0].radius / linear[1].radius).toBeCloseTo(4)
    expect(validateBubble({ ...bubble, haloStops: [0, 1.1] })).toBe(false)
    expect(validateBubble({ ...bubble, radiusBands: [] })).toBe(false)
  })
  it('keeps the live positions by id and fits settled bubbles on a narrow canvas', () => {
    const rows = Array.from({ length: 60 }, (_, i) => ({ id: String(i), amount: 100 - i, series: 'test' }))
    const nodes = forceLayout(rows, bubble, 332, 350)
    const force = runForce(nodes, { width: 332, height: 350, redraw: () => {} }, false, false)
    for (const d of nodes) {
      expect(Math.abs(d.x) + d.radius).toBeLessThanOrEqual(166.001)
      expect(Math.abs(d.y) + d.radius).toBeLessThanOrEqual(175.001)
    }
    const updated = forceLayout(rows.reverse(), bubble, 332, 350, nodes)
    expect(updated[0]).toMatchObject({
      id: nodes[59].id,
      x: nodes[59].x,
      y: nodes[59].y,
      fromRadius: nodes[59].radius
    })
    force.destroy()
  })
  it('creates separate layer and parameter state', () => {
    const one = new RankBubblePlot(keywordBubble),
      two = new RankBubblePlot()
    expect(RankBubblePlot.manifest.validate(one.getParams())).toBe(true)
    expect(RankBubblePlot.manifest.validate({ layout: 'invalid' })).toBe(false)
    one.hide('Ripple')
    expect(two.getShownLayerNames()).toContain('Ripple')
    expect(one.getShownLayerNames()).not.toContain('Ripple')
    expect(one.getParams()).toMatchObject({ layout: 'force', highlight: 'halo' })
    expect(two.getParams()).toMatchObject({ layout: 'fixed', highlight: 'classic' })
    one.destroy()
    two.destroy()
  })
})

const weighted = { ...badgeDefaults, ...topicWeighted }
describe('RankBadgePlot', () => {
  it('matches the original shrinkBigOpa samples measured in Chrome every 40ms', () => {
    const samples = [1, 1.05311, 1.10431, 1.12486, 1.13, 1.1]
    samples.forEach((scale, i) => expect(badgeHoverScale(i / 5)).toBeCloseTo(scale, 4))
  })
  it('keeps the five original anchor styles, including individually measured labels', () => {
    const five = badgeScale([1, 9, 7, 3, 1])
    expect(five.map((x) => x.size)).toEqual([190, 150, 130, 115, 95])
    expect(five.map((x) => x.opacity)).toEqual([1, 0.8, 0.7, 0.6, 0.5])
    expect(five.map((x) => x.line)).toEqual([36, 22, 22, 20, 20])
    expect(five.map((x) => x.inset)).toEqual([20, 20, 15, 13, 10])
    expect(five.map((x) => x.font)).toEqual([18, 15, 14, 13, 12])
    expect(badgeScale([2, 2, 2]).map((x) => x.size)).toEqual([190, 130, 95])
  })
  it('interpolates both RGB and alpha and honors custom endpoints', () => {
    const config = {
      ...badgeDefaults,
      minSize: 60,
      maxSize: 210,
      minFill: { color: '#000000', opacity: 0.1, stops: ['#000000', '#FFFFFF'] },
      maxFill: { color: '#FFFFFF', opacity: 0.9, stops: ['#FFFFFF', '#000000'] }
    }
    const seven = badgeScale([1, 2, 3, 4, 5, 6, 7], config)
    expect(seven[0]).toMatchObject({ size: 210, fill: '#FFFFFF', opacity: 0.9 })
    expect(seven[6]).toMatchObject({ size: 60, fill: '#000000', opacity: 0.1 })
    expect(seven[3].gradient).toEqual(['#666666', '#999999'])
  })
  it('distinguishes area and radius within the chosen range', () => {
    const mid = badgeScale([10, 55, 100], weighted)[1]
    expect(mid.size).toBeCloseTo(Math.sqrt((95 ** 2 + 190 ** 2) / 2))
    expect(mid.opacity).toBe(0.75)
    expect(badgeScale([10, 55, 100], { ...weighted, sizeScaleType: 'radius' })[1].size).toBe(142.5)
    expect(badgeScale([10, 20, 100], weighted)[1].size).toBeLessThan(mid.size)
  })
  it('handles invalid values, empty sets, ties, extremes and a single item', () => {
    expect(badgeScale([], weighted)).toEqual([])
    expect(badgeScale([0], weighted)[0].size).toBe(190)
    expect(badgeScale([0, 0], weighted).map((x) => x.size)).toEqual([95, 95])
    expect(badgeScale([5, 5], weighted).map((x) => x.size)).toEqual([190, 190])
    expect(badgeScale([NaN, -2, Infinity, 3, 3, 1e15], weighted).map((x) => x.index)).toEqual([3, 4, 5])
    expect(() => badgeScale([], { ...weighted, minSize: 999 })).toThrow()
    expect(() => badgeScale([], { ...weighted, minFill: { color: '#ff3344', opacity: -1 } })).toThrow()
  })
  it('wraps before shrinking and never changes the logical order', () => {
    const values = [1, 2, 3, 4, 5]
    const wide = badgeLayout(values, badgeDefaults, 1000, false)
    expect(wide.items.map((d) => d.x)).toEqual([135, 365, 565, 747.5, 912.5])
    const narrow = badgeLayout(values, badgeDefaults, 100, true)
    expect(narrow.items[0].scale).toBeLessThan(1)
    expect(new Set(narrow.items.map((s) => s.y)).size).toBe(5)
    const plot = new RankBadgePlot(topicWeighted)
    expect(plot.getShownLayerNames()).toEqual(['Badge', 'WordStack', 'Count'])
    plot.destroy()
  })
})

describe('ProgressPlot and RankPanelPlot', () => {
  const ringScene = (value: number, total: number, previous: Scene = () => ({})) =>
    prepareProgress(
      {
        params: { ...ring, total },
        width: 168,
        height: 168,
        mobile: false,
        reduced: false,
        redraw: () => {},
        assigned: (_, fallback) => fallback,
        rows: [
          {
            id: 'positive',
            name: 'positive',
            index: 0,
            modelType: 'series',
            data: {},
            color: '',
            series: '',
            seriesIndex: 0,
            category: '',
            categoryIndex: 0,
            value,
            measures: { positive: value }
          }
        ]
      },
      previous
    )
  const paint = (scene: Scene, enter: number) => {
    const frame = scene({ enter, active: undefined, hover: 0, pulse: 0, reduced: false })
    return { arc: frame.ProgressArc[0]?.path, label: frame.Value[0].text }
  }
  it('retargets from the last visible arc even when the rounded label has not changed', () => {
    const initial = ringScene(42, 100)
    expect(paint(initial, 0)).toEqual({ arc: undefined, label: '0' })
    const start = paint(initial, 1)
    const rising = ringScene(84, 100, initial)
    expect(paint(rising, 0)).toEqual(start)
    const interrupted = paint(rising, 0.31)
    expect(Number(interrupted.label)).toBeGreaterThan(42)
    expect(Number(interrupted.label)).toBeLessThan(84)
    const falling = ringScene(84, 400, rising)
    expect(paint(falling, 0)).toEqual(interrupted)
    const next = paint(falling, 0.001)
    expect(next.label).toBe(interrupted.label)
    expect(next.arc).not.toBe(interrupted.arc)
    expect(paint(falling, 1)).toEqual(paint(ringScene(21, 100), 1))
  })
  it('animates down to zero, isolates rings and commits immediately at full progress', () => {
    const left = ringScene(60, 100)
    const right = ringScene(35, 100)
    const a = paint(left, 1)
    const b = paint(right, 1)
    const zero = ringScene(0, 0, left)
    expect(paint(zero, 0)).toEqual(a)
    expect(paint(zero, 0.5).arc).toBeDefined()
    expect(paint(zero, 1)).toEqual({ arc: undefined, label: '0' })
    const changed = ringScene(35, 50, right)
    expect(paint(changed, 0)).toEqual(b)
    expect(paint(changed, 1)).toEqual(paint(ringScene(70, 100), 1))
  })

  it('rounds independently and avoids zero-division', () => {
    expect(percentage(0, 0)).toBe(0)
    expect(percentage(2, 3)).toBe(67)
    expect(percentage(1, 3) * 3).toBe(99)
    expect(barWidth(0, 0, 110)).toBe(0)
    expect(barWidth(15, 30, 110)).toBe(55)
    expect(panelHeight(10, true) - panelHeight(10, false)).toBe(170)
  })
  it('keeps the article counts out of the individual word scales', () => {
    const data = {
      positive: { count: 42, words: [{ name: 'Travel', value: 800 }] },
      neutral: { count: 35, words: [] },
      negative: { count: 23, words: [] }
    }
    const parts = evaluationRecipe(data, { expanded: { positive: true }, barHoverScale: 1.4 })
    expect(parts.map((p) => p.id)).toEqual([
      'positiveShare',
      'neutralShare',
      'negativeShare',
      'positiveWords',
      'negativeWords'
    ])
    expect(parts.map((p) => p.params.total)).toEqual([100, 100, 100, 42, 23])
    const a = parts[3].create(),
      b = parts[4].create()
    expect(a.getParams()).toMatchObject({ expanded: true, barHoverScale: 1.4 })
    expect(b.getParams()).toMatchObject({ expanded: false, barHoverScale: 1.4 })
    a.destroy()
    b.destroy()
    const list = new RankPanelPlot({ variant: 'keyword' })
    expect(list.getParams()).toMatchObject({ columnSize: 20 })
    list.destroy()
    expect(() => evaluationRecipe({ ...data, negative: { count: -1, words: [] } })).toThrow()
  })
})
