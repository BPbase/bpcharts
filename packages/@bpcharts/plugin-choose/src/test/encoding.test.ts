import type { ModelData } from '@orbcharts/core'
import { describe, expect, it } from 'vitest'
import { assignment, relationOf } from '../shared/contextObservables.js'
import { resolveTotal, validTotal, type Datum } from '../shared/types.js'
import { radarItems, prepareRadialRelation } from '../plugins/RadialRelationPlot/RadialRelationPlot.js'
import { defaults as relations } from '../plugins/RadialRelationPlot/defaults.js'
import { badgeGroups } from '../plugins/RankBadgePlot/RankBadgePlot.js'

function datum(id: string, name: string, series: string, category: string, value: number, index = 0): Datum {
  return {
    id,
    index,
    name,
    modelType: 'series',
    color: '',
    data: undefined,
    value,
    series,
    seriesIndex: index,
    category,
    categoryIndex: index
  }
}

// core graph 模型的節點與連線，source、target 以節點序號對應。
function graph(nodes: string[], edges: [number, number, number][]): ModelData<'graph'> {
  const base = { modelType: 'graph' as const, color: '', data: undefined, series: '', seriesIndex: 0, category: '', categoryIndex: 0 }
  return {
    nodes: nodes.map((id, index) => ({ ...base, id, index, name: id, value: 1 })),
    edges: edges.map(([s, t, value], index) => ({
      ...base,
      id: 'e' + index,
      index,
      name: '',
      value,
      source: nodes[s],
      sourceIndex: s,
      target: nodes[t],
      targetIndex: t
    }))
  }
}

describe('relationOf', () => {
  const nodes = ['山林', '海岸', '老街'].map((n, i) => datum(n, n, '', 'location', 10, i))
  it('不分方向查詢連線，自身連線為對角線次數', () => {
    const relation = relationOf(graph(['山林', '海岸', '老街'], [[0, 1, 6], [0, 0, 12]]))
    expect(relation(nodes[0], nodes[1])).toBe(6)
    expect(relation(nodes[1], nodes[0])).toBe(6)
    expect(relation(nodes[0], nodes[0])).toBe(12)
    expect(relation(nodes[1], nodes[2])).toBeUndefined()
  })
  it('兩個方向都有時各自讀取，同向重複的連線加總，略過無效數值', () => {
    const relation = relationOf(graph(['山林', '海岸'], [[0, 1, 6], [1, 0, 4], [0, 1, 1], [1, 1, Number.NaN]]))
    expect(relation(nodes[0], nodes[1])).toBe(7)
    expect(relation(nodes[1], nodes[0])).toBe(4)
    expect(relation(nodes[1], nodes[1])).toBeUndefined()
  })
  it('series 模型沒有連線', () => {
    expect(relationOf(undefined)(nodes[0], nodes[1])).toBeUndefined()
  })
})

describe('radarItems', () => {
  it('依 series 合併項目，主題依 categoryIndex 排序，數值取各主題最高分', () => {
    const rows = [
      { ...datum('a', '交通', '交通', '海岸', 12, 0), categoryIndex: 1 },
      { ...datum('b', '交通', '交通', '山林', 38, 0), categoryIndex: 0 },
      { ...datum('c', '住宿', '住宿', '山林', 50, 1), categoryIndex: 0 }
    ]
    const { items, topics } = radarItems(rows)
    expect(topics).toEqual(['山林', '海岸'])
    expect(items.map((i) => [i.d.id, i.d.name, i.d.value, [...i.scores]])).toEqual([
      ['交通', '交通', 38, [['海岸', 12], ['山林', 38]]],
      ['住宿', '住宿', 50, [['山林', 50]]]
    ])
  })
  it('同名項目以 series 區分，標籤沿用 name；沒有 name 時用 series', () => {
    const rows = [datum('a', '交通', '交通-1', '山林', 10), datum('b', '交通', '交通-2', '山林', 20), datum('c', '', '住宿', '山林', 5)]
    expect(radarItems(rows).items.map((i) => [i.d.id, i.d.name])).toEqual([
      ['交通-1', '交通'],
      ['交通-2', '交通'],
      ['住宿', '住宿']
    ])
  })
})

describe('assignment', () => {
  it('fold 合併後的列依原 series 套用指定色碼，色票索引沿用 core', () => {
    const folded = { ...datum('a', '觀點', '海岸', '觀點', 3), color: '#000000', fold: { name: '總聲量', from: 'value', series: '海岸' } }
    expect(assignment({ by: 'series', assign: { 海岸: '#833869' } } as never)(folded, '#ffffff')).toBe('#833869')
    expect(assignment({ by: 'series', assign: { 海岸: 2 } } as never)(folded, '#ffffff')).toBe('#000000')
    expect(assignment({ by: 'series', assign: { 山林: '#833869' } } as never)(folded, '#ffffff')).toBe('#ffffff')
  })
})

describe('badgeGroups', () => {
  it('同一 series 依列序合併熱詞，沒有 series 的列依空白拆詞', () => {
    const groups = badgeGroups([
      datum('1', '春遊', '議題一', '', 30),
      datum('2', 'Taylor Swift', '議題一', '', 30),
      datum('3', '花季 賞櫻', '', '', 20),
      datum('4', '夜市', '議題二', '', 10)
    ])
    expect(groups.map((g) => [g.d.id, g.d.value, g.words])).toEqual([
      ['議題一', 30, ['春遊', 'Taylor Swift']],
      ['3', 20, ['花季', '賞櫻']],
      ['議題二', 10, ['夜市']]
    ])
  })
})

describe('total 與 center 的 auto', () => {
  it('auto 分母為各列數值合計，明確的值原樣使用', () => {
    const rows = [{ value: 3 }, { value: 7 }]
    expect(resolveTotal('auto', rows)).toBe(10)
    expect(resolveTotal(0, rows)).toBe(0)
    expect(resolveTotal(25, rows)).toBe(25)
    for (const [value, ok] of [['auto', true], [0, true], [5, true], [-1, false], ['none', false], [Number.NaN, false]] as const)
      expect(validTotal(value)).toBe(ok)
  })
  it('展示網絡的 auto 中心詞取排序後的第一個節點，orbit 不顯示', () => {
    const rows = [datum('a', '旅人', '', 'people', 30, 0), datum('b', '河岸', '', 'keyword', 40, 1)]
    const draw = (params: typeof relations) =>
      prepareRadialRelation(
        {
          width: 740,
          height: 550,
          rows,
          params,
          mobile: false,
          reduced: false,
          redraw: () => {},
          assigned: (_, color) => color,
          relation: () => undefined
        },
        () => ({})
      )({ enter: 1, hover: 0, pulse: 0, reduced: false })
    const network = draw({ ...relations, mode: 'network' })
    expect(network.RelationLabel.at(-1)?.text).toBe('旅人')
    // 預設 total 為 auto，百分比以節點合計 70 為分母。
    expect(network.RelationLabel[0].text).toBe('42.9%')
    expect(draw({ ...relations, mode: 'network', center: '即時新聞' }).RelationLabel.at(-1)?.text).toBe('即時新聞')
    expect(draw(relations).Index.some((s) => s.text === 'auto')).toBe(false)
  })
})
