import { describe, it, expect } from 'vitest'
import * as plugins from '../index.js'
import { prepareProgress } from '../plugins/ProgressPlot/ProgressPlot.js'
import { defaults as progress } from '../plugins/ProgressPlot/defaults.js'
import { defaults as share } from '../plugins/SharePlot/defaults.js'
import { sector } from '../plugins/SharePlot/SharePlot.js'
import { prepareSocial } from '../plugins/SharePlot/social.js'
import { dateRank } from '../plugins/DotMatrixPlot/rank.js'
import { defaults as matrix } from '../plugins/DotMatrixPlot/defaults.js'
import { socialRank, socialBars } from '../shared/fanpage.js'
import { defaults as ranks } from '../plugins/RankPanelPlot/defaults.js'
import { defaults as bars } from '../plugins/ComparisonPlot/defaults.js'
import type { Datum, Input, Scene } from '../shared/types.js'

function row(category: string, value: number, series = 'A'): Datum {
  return {
    id: series + category,
    name: category,
    series,
    category,
    seriesIndex: 0,
    index: 0,
    categoryIndex: 0,
    modelType: 'series',
    color: '#ffffff',
    value,
    data: {},
    measures: { positive: 42, negative: 23, neutral: 35 }
  }
}
function input<P>(params: P, rows: Datum[]): Input<P> {
  return {
    params,
    rows,
    width: 600,
    height: 420,
    mobile: false,
    redraw() {},
    reduced: false,
    assigned: (_, color) => color
  }
}
const blank: Scene = () => ({})
const motion = { active: undefined, hover: 0, pulse: 0, reduced: false, enter: 1 }
describe('Application and widget layers', () => {
  it('describes all plugins and validates their layer defaults', () => {
    const entries = [
      plugins.RankBubblePlot,
      plugins.RankBadgePlot,
      plugins.RankPanelPlot,
      plugins.ProgressPlot,
      plugins.TrendPlot,
      plugins.ComparisonPlot,
      plugins.SharePlot,
      plugins.DotMatrixPlot,
      plugins.RadialRelationPlot,
      plugins.ChooseLegend,
      plugins.ChooseTooltip,
      plugins.StackedLegend,
      plugins.TimeWindow
    ]
    for (const { manifest: m } of entries) {
      expect(m.validate(m.defaults)).toBe(true)
      expect(m.validate(null)).toBe(false)
      for (const key of Object.keys(m.defaults)) expect(m.hints[key]?.type, m.name + '.' + key).toBeTruthy()
      expect(Object.keys(m.layers).length).toBeGreaterThan(0)
      for (const layer of Object.values(m.layers)) {
        expect(layer.validate(layer.defaults)).toBe(true)
        expect(layer.validate({ opacity: 1.1 })).toBe(false)
        expect(layer.hints.opacity.max).toBe(1)
      }
    }
  })
  it('isolates zero-limit behaviour and retains the last visible arc', () => {
    const first = prepareProgress(
      input({ ...progress, ...plugins.usagePreset, total: 0 }, [row('quota', 0)]),
      blank
    )
    expect(first(motion).Track[0]).toMatchObject({ line: 14, radius: 38 })
    expect(first.displayedPercent).toBe(100)
    const next = prepareProgress(
      input({ ...progress, ...plugins.usagePreset, total: 100 }, [row('quota', 60)]),
      first
    )
    next({ ...motion, enter: 0.5 })
    expect(next.displayedPercent).toBe(65)
    expect(plugins.percentage(0, 0)).toBe(0)
  })
  it('reranks on the clipped interval and starts at the previous row position', () => {
    const rows = [row('2026-01-01', 80), row('2026-01-02', 1), row('2026-01-02', 20, 'B')]
    const first = dateRank(input(matrix, rows), blank)
    const old = first(motion).Dot[2]
    const next = dateRank(input({ ...matrix, start: '2026-01-02' }, rows), first)
    expect(next({ ...motion, enter: 0 }).Dot[0].y).toBe(old.y)
    const { Dot } = next(motion)
    expect(Dot.length).toBe(2)
    expect(Dot[0].y).toBeLessThan(Dot[1].y)
    expect(Dot[0].radius! / Dot[1].radius!).toBeCloseTo(Math.sqrt(20))
    expect(plugins.DotMatrixPlot.manifest.validate({ ...matrix, end: '2026-02-29' })).toBe(false)
  })
  it('handles one full reply ring and uses a source icon', () => {
    const draw = prepareSocial(input({ ...share, mode: 'reply' as const }, [{ ...row('留言', 10), measures: { positive: 10 } }]), blank, sector)
    const f = draw(motion)
    expect(f.Slice[1].path).toBe(sector(40, 8, 0, 1))
    expect(f.CenterIcon[0].image).toBe(plugins.chooseIcons.news)
  })
  for (const mode of ['donut', 'rose', 'treemap'] as const)
    it('supports ' + mode + ' with zeroes, marks and icons', () => {
      const data = (n: number) => [row('like', 2 * n), row('wow', n)]
      const scene = prepareSocial(input({ ...share, mode }, data(30)), blank, sector)
      const frame = scene(motion)
      expect(frame.ReactionIcon).toHaveLength(2)
      expect(frame[mode === 'donut' ? 'Slice' : mode === 'rose' ? 'Rose' : 'Treemap']).toHaveLength(2)
      const layer = mode === 'donut' ? 'Slice' : mode === 'rose' ? 'Rose' : 'Treemap'
      const clear = prepareSocial(input({ ...share, mode }, data(0)), scene, sector)
      const mid = clear({ ...motion, enter: 0.5 })[layer][0]
      expect(mid).toBeDefined()
      const resume = prepareSocial(input({ ...share, mode }, data(50)), clear, sector)
      const start = resume({ ...motion, enter: 0 })[layer][0]
      expect(start.path ?? start.width).toEqual(mid.path ?? mid.width)
      const empty = clear(motion)
      expect(JSON.stringify(empty)).not.toMatch(/NaN|Infinity/)
    })
  it('displays half-stars, sentiment segments and reaction bars', () => {
    const rows = [row('like', 4.5)]
    const frame = socialRank(input({ ...ranks, variant: 'score' as const }, rows), blank)(motion)
    expect(frame.ScoreStars[4].image).toBe(plugins.chooseIcons['star-half'])
    const bar = socialBars(input({ ...bars, mode: 'percent' as const }, rows), blank)(motion)
    expect(bar.PercentBar.map((s) => s.x)).toEqual([0, 138, 348])
    const draw = socialBars(input({ ...bars, mode: 'reaction' as const }, rows), blank)
    expect(draw(motion).ReactionBar[0].width).toBe(draw({ ...motion, active: rows[0].id }).ReactionBar[0].width)
  })
})
