import type { Datum } from './types.js'

export type MeasureKey = 'all' | 'positive' | 'neutral' | 'negative'
/** 情緒與總聲量在 `encoding.value.fold` 中的 name。 */
export type EmotionNames = Record<MeasureKey, string>
export const defaultEmotionNames: EmotionNames = { all: '總聲量', positive: '正面', neutral: '中立', negative: '負面' }
const keys = ['all', 'positive', 'neutral', 'negative'] as const

export const validEmotionNames = (names: unknown): names is EmotionNames => {
  if (names === null || typeof names !== 'object') return false
  const values = keys.map((k) => (names as Record<string, unknown>)[k])
  return values.every((v) => typeof v === 'string' && v.length > 0) && new Set(values).size === keys.length
}

/**
 * 把 `value.fold` 展開的資料合併回原始列。
 * - 同一列展開的各筆以展開前的 series、category、name 及出現次序對應。
 * - fold 項目的 name 與 `names` 相符時記為該情緒，其餘依 name 記錄。
 * - 合併後的 value 為總聲量項目；沒有時為三種情緒的合計。
 * - 未使用 fold 的資料原樣保留。
 */
/** 圖表只繪製有限且不小於 0 的數值。 */
export const valid = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0

export function mergeFolded(rows: Datum[], names: EmotionNames): Datum[] {
  const keyOf = new Map<string, string>(keys.map((k) => [names[k], k]))
  const result: Datum[] = []
  const merged = new Map<string, Datum>()
  const seen = new Map<string, number>()
  const seriesOrder = new Map<string, number>()
  for (const d of rows) {
    const fold = d.fold
    if (!fold) {
      result.push(d)
      continue
    }
    const base = [fold.series, d.category, d.name].join('\u0000')
    const occurrence = base + '\u0000' + fold.name
    const ordinal = seen.get(occurrence) ?? 0
    seen.set(occurrence, ordinal + 1)
    const id = base + '\u0000' + ordinal
    let row = merged.get(id)
    if (!row) {
      if (!seriesOrder.has(fold.series)) seriesOrder.set(fold.series, seriesOrder.size)
      const suffix = '-' + fold.name
      row = {
        ...d,
        id: !d.idGenerated && d.id.endsWith(suffix)
          ? d.id.slice(0, -suffix.length)
          : [fold.series, d.category, d.name, ordinal].filter((v) => v !== '').join('-'),
        series: fold.series,
        seriesIndex: seriesOrder.get(fold.series)!,
        measures: {}
      }
      merged.set(id, row)
      result.push(row)
    }
    if (valid(d.value)) row.measures![keyOf.get(fold.name) ?? fold.name] = d.value
  }
  for (const row of merged.values()) {
    const m = row.measures!
    const parts = (['positive', 'neutral', 'negative'] as const).filter((k) => Object.hasOwn(m, k))
    // 沒有任何有效數值的列（例如保留色序的占位列）維持 null，由呼叫端略過。
    row.value = Object.hasOwn(m, 'all')
      ? m.all
      : parts.length ? parts.reduce((n, k) => n + m[k], 0) : (null as unknown as number)
  }
  return result
}

/**
 * 產生情緒的 `encoding.value.fold`。`fields` 指定各項的原始欄名，只展開有指定的項目；
 * fold 依 `fields` 的鍵順序排列，SharePlot 的 reply 圓環依此順序繪製。預設展開 positive、neutral、negative 三個欄位。
 */
export function emotionEncoding(
  fields: Partial<Record<MeasureKey, string>> = { positive: 'positive', neutral: 'neutral', negative: 'negative' },
  names: EmotionNames = defaultEmotionNames
) {
  const fold = (Object.keys(fields) as MeasureKey[])
    .filter((k) => keys.includes(k) && fields[k])
    .map((k) => ({ from: fields[k]!, name: names[k] }))
  return { value: { fold } }
}
