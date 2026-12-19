'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { emotionFields, tableColumns, tableKeys, type TableKey } from '@/lib/home-demo-data'
import { useHomeData } from './HomeData'

/** 可編輯的數值欄。名稱與總則數（由三種情緒加總）唯讀，避免破壞三張表的對應。 */
function editable(table: TableKey, key: string) {
  if (table === 'links') return key === 'count'
  return (emotionFields as readonly string[]).includes(key) || key === 'growth'
}

/** 首頁右側的三張核心表：隨捲動停留在畫面中央，頁籤與欄位標示跟著目前的圖表。 */
export function DataTable() {
  const t = useTranslations('Home.dataTable')
  const { tables, focus, edit } = useHomeData()
  // 手動選的頁籤只在同一段落內有效；捲到別段時改跟目前圖表讀的表。
  const [chosen, setChosen] = useState<{ focus?: TableKey; tab: TableKey } | null>(null)
  const [topic, setTopic] = useState('')
  const rail = useRef<HTMLElement>(null)
  const card = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const track = rail.current!
    const box = card.current!
    const grid = track.closest('[data-demo-grid]')!
    const charts = grid.querySelectorAll<HTMLElement>('[data-demo-card]')
    if (charts.length !== 3) return
    const measure = () => {
      const start = charts[0].getBoundingClientRect().top
      const last = charts[2].getBoundingClientRect().top
      const origin = grid.getBoundingClientRect().top + parseFloat(getComputedStyle(grid).paddingTop)
      track.style.setProperty('--start', start - origin + 'px')
      track.style.setProperty('--travel', last - start + box.offsetHeight + 'px')
      track.style.setProperty('--half-card', box.offsetHeight / 2 + 'px')
    }
    const observer = new ResizeObserver(measure)
    grid.querySelectorAll('section, [data-demo-card]').forEach((el) => observer.observe(el))
    observer.observe(box)
    measure()
    return () => observer.disconnect()
  }, [])
  const focusTable = focus?.table
  const tab = chosen && chosen.focus === focusTable ? chosen.tab : (focusTable ?? 'keywords')
  const setTab = (key: TableKey) => setChosen({ focus: focusTable, tab: key })
  const columns = tableColumns[tab]
  const marked = new Set(focus?.tables.includes(tab) ? focus.fields : [])
  const topics = [...new Set(tables.keywords.map((r) => String(r.topic)))]
  const rows = tables[tab].map((row, index) => ({ row, index })).filter(({ row }) => !topic || row.topic === topic)
  return (
    <aside
      ref={rail}
      className="min-w-0 lg:col-start-2 lg:row-start-1 lg:mt-[var(--start)] lg:h-[var(--travel)] lg:self-start"
    >
      <div ref={card} className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-[calc(50svh_-_var(--half-card))]">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <h2 className="font-semibold">{t('title')}</h2>
          <select
            aria-label={t('topicFilter')}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="rounded-md border bg-background px-2 py-1 text-xs"
          >
            <option value="">{t('allTopics')}</option>
            {topics.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div role="group" aria-label={t('title')} className="flex gap-1 border-b px-3">
          {tableKeys.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
              className="border-b-2 border-transparent px-2 py-2 text-sm text-muted-foreground aria-pressed:border-brand aria-pressed:text-brand"
            >
              {t(key)}
            </button>
          ))}
        </div>
        <p className="px-4 pt-2 text-xs text-muted-foreground">{t(tab + 'Note')}</p>
        <div key={tab} tabIndex={0} role="region" aria-label={t(tab)} className="max-h-[55svh] overflow-auto">
          <table className="w-full border-collapse text-left text-sm tabular-nums">
            <thead className="sticky top-0 z-20 bg-muted text-xs text-muted-foreground">
              <tr>
                {columns.map((key) => (
                  <th
                    key={key}
                    scope="col"
                    data-marked={marked.has(key) || undefined}
                    className="whitespace-nowrap border-b px-3 py-2 data-[marked]:bg-brand/15 data-[marked]:text-brand"
                  >
                    {t('columns.' + key)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ row, index }) => (
                <tr key={String(row.id)} className="border-b last:border-0 hover:bg-muted/40">
                  {columns.map((key) => {
                    const value = row[key]
                    const label = t('columns.' + key) + ' · ' + (index + 1)
                    const cell = editable(tab, key) ? (
                      <input
                        aria-label={label}
                        type="number"
                        min={0}
                        step={key === 'growth' ? 0.1 : 1}
                        className="w-16 rounded bg-transparent px-1 py-1 focus:bg-background focus:outline-brand"
                        defaultValue={value}
                        onChange={(e) => {
                          const n = e.currentTarget.valueAsNumber
                          if (Number.isFinite(n) && n >= 0) edit(tab, index, key, n)
                        }}
                        onBlur={(e) => {
                          e.currentTarget.value = String(tables[tab][index][key])
                        }}
                      />
                    ) : key === 'type' ? (
                      t('types.' + value)
                    ) : (
                      String(value)
                    )
                    return (
                      <td key={key} className={cn('whitespace-nowrap px-2 py-1', marked.has(key) && 'bg-brand/5')}>
                        {cell}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </aside>
  )
}
