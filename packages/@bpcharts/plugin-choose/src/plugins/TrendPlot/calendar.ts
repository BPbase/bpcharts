import type { TrendPlotPluginParams } from './types.js'
type Unit = TrendPlotPluginParams['unit']
/** Calendar arithmetic uses UTC to avoid DST changing a local day into 23 or 25 hours. */
export function bucket(date: string, unit: Unit) {
  const quarter = /^(\d{4})-Q([1-4])$/.exec(date)
  if (quarter) date = quarter[1] + '-' + String(3 * Number(quarter[2]) - 2).padStart(2, '0')
  const match = /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:[T ](\d\d)(?::[0-5]\d(?::[0-5]\d(?:\.\d+)?)?Z?)?)?)?)?$/.exec(date)
  if (!match) return ''
  const [, y, m = '01', d = '01', h = '00'] = match
  const dt = new Date(Date.UTC(+y, +m - 1, +d, +h))
  if (!Number.isFinite(+dt) || dt.toISOString().slice(0, 13) !== y + '-' + m + '-' + d + 'T' + h) return ''
  if (unit === 'year') return y
  if (unit === 'quarter') return y + '-Q' + Math.ceil(+m / 3)
  if (unit === 'month') return y + '-' + m
  return dt.toISOString().slice(0, unit === 'hour' ? 13 : 10)
}
export function calendar(first: string, last: string, unit: Unit) {
  const a = bucket(first, 'hour'),
    b = bucket(last, 'hour')
  if (!a || !b) return []
  const date = new Date(a + ':00:00Z')
  const out: string[] = []
  while (date.toISOString().slice(0, 13) <= b && out.length < 10000) {
    out.push(bucket(date.toISOString(), unit))
    if (unit === 'hour') date.setUTCHours(date.getUTCHours() + 1)
    else if (unit === 'day') date.setUTCDate(date.getUTCDate() + 1)
    else date.setUTCMonth(date.getUTCMonth() + (unit === 'quarter' ? 3 : unit === 'year' ? 12 : 1), 1)
  }
  return out
}
