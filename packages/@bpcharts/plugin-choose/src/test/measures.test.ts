import { describe, expect, it } from 'vitest'
import { defaultEmotionNames, emotionEncoding, mergeFolded, validEmotionNames } from '../shared/measures.js'
import { amount } from '../shared/transition.js'
import type { Datum } from '../shared/types.js'

// 依 core 5.2.0 的 fold 展開結果組資料：series 為「原 series + 空白 + name」，id 加上 `-${name}`。
function folded(base: string, category: string, name: string, foldName: string, value: number | null, id?: string): Datum {
  return {
    id: id ? id + '-' + foldName : ['ds', base ? base + ' ' + foldName : foldName, category, 0].join('-'),
    idGenerated: !id,
    index: 0,
    name,
    modelType: 'series',
    color: '',
    data: undefined,
    value: value as number,
    series: base ? base + ' ' + foldName : foldName,
    seriesIndex: 0,
    category,
    categoryIndex: 0,
    fold: { name: foldName, from: foldName, series: base }
  }
}

describe('mergeFolded', () => {
  it('依展開前的 series、category、name 合併三種情緒，總聲量為合計', () => {
    const rows = ['正面', '中立', '負面'].flatMap((emotion, i) => [
      folded('旅遊 國內', '阿里山', '阿里山', emotion, 30 - i * 10),
      folded('美食', '阿里山', '阿里山', emotion, 3 - i)
    ])
    const merged = mergeFolded(rows, defaultEmotionNames)
    expect(merged.map((d) => [d.series, d.seriesIndex, d.value])).toEqual([
      ['旅遊 國內', 0, 60],
      ['美食', 1, 6]
    ])
    expect(merged[0].measures).toEqual({ positive: 30, neutral: 20, negative: 10 })
    expect(amount(merged[1], 'negative')).toBe(1)
    expect(amount(merged[1], 'all')).toBe(6)
  })

  it('有總聲量項目時以它為 value，其他名稱依原名保存', () => {
    const rows = [
      folded('', '旅遊', '', '總聲量', 99),
      folded('', '旅遊', '', '正面', 40),
      folded('', '旅遊', '', '按讚', 7)
    ]
    const [d] = mergeFolded(rows, defaultEmotionNames)
    expect(d.value).toBe(99)
    expect(d.measures).toEqual({ all: 99, positive: 40, 按讚: 7 })
  })

  it('自訂名稱、原始 id 與重複列', () => {
    const names = { all: 'Total', positive: 'Pos', neutral: 'Neu', negative: 'Neg' }
    const rows = [
      folded('', 'A', 'x', 'Pos', 1, 'r1'),
      folded('', 'A', 'x', 'Neg', 2, 'r1'),
      folded('', 'A', 'x', 'Pos', 3),
      folded('', 'A', 'x', 'Neg', 4)
    ]
    const merged = mergeFolded(rows, names)
    expect(merged.map((d) => [d.id, d.value])).toEqual([
      ['r1', 3],
      ['A-x-1', 7]
    ])
  })

  it('未使用 fold 的資料原樣保留，amount 只讀合併後的數值', () => {
    const plain = { ...folded('', 'A', 'x', '正面', 5), fold: undefined, data: { positive: 5 } }
    const [d] = mergeFolded([plain], defaultEmotionNames)
    expect(d).toBe(plain)
    expect(amount(d, 'positive')).toBe(0)
  })

  it('驗證名稱完整且不重複', () => {
    expect(validEmotionNames(defaultEmotionNames)).toBe(true)
    expect(validEmotionNames({ ...defaultEmotionNames, all: '' })).toBe(false)
    expect(validEmotionNames({ ...defaultEmotionNames, neutral: '正面' })).toBe(false)
    expect(validEmotionNames(null)).toBe(false)
  })

  it('沒有數值的占位列保留系列順序並維持 null，缺資料的主題不影響後續色序', () => {
    const rows = ['正面', '中立', '負面'].flatMap((emotion) => [
      folded('甲', '', '', emotion, null, 'slot-甲'),
      folded('乙', '', '', emotion, null, 'slot-乙'),
      folded('乙', '項目', '項目', emotion, emotion === '正面' ? Number.NaN : 2, 'b'),
    ])
    const merged = mergeFolded(rows, defaultEmotionNames)
    expect(merged.map((d) => [d.id, d.seriesIndex, d.value])).toEqual([
      ['slot-甲', 0, null],
      ['slot-乙', 1, null],
      ['b', 1, 4],
    ])
    expect(merged[2].measures).toEqual({ neutral: 2, negative: 2 })
  })
})

describe('emotionEncoding', () => {
  it('依傳入欄位的順序展開，只含有指定的項目', () => {
    expect(emotionEncoding({ neutral: 'n', positive: 'p', all: 'value' }).value.fold).toEqual([
      { from: 'n', name: '中立' },
      { from: 'p', name: '正面' },
      { from: 'value', name: '總聲量' },
    ])
  })
})
