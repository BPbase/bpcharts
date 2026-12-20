'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { emotionFields, tableColumns, tableKeys, type TableKey } from '@/lib/home-demo-data'
import { useHomeData } from './HomeData'
import styles from './DataTable.module.css'

/** 可編輯的數值欄。名稱與總則數（由三種情緒加總）唯讀，避免破壞三張表的對應。 */
function editable(table: TableKey, key: string) {
  if (table === 'links') return key === 'count'
  return (emotionFields as readonly string[]).includes(key) || key === 'growth'
}

/**
 * 首頁的三張核心表。桌面版在右欄隨捲動停留於畫面中央；
 * 手機版收進右側吸附的「編輯資料」頁籤，點開後以底部抽屜顯示。
 * 頁籤與欄位標示跟著目前的圖表。
 */
export function DataTable() {
  const t = useTranslations('Home.dataTable')
  const { tables, focus, editorOpen, setEditorOpen } = useHomeData()
  const [mobile, setMobile] = useState(false)
  // 手動選的頁籤只在同一段落內有效；捲到別段時改跟目前圖表讀的表。
  const [chosen, setChosen] = useState<{ focus?: TableKey; tab: TableKey } | null>(null)
  const [topic, setTopic] = useState('')
  const rail = useRef<HTMLElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const drawer = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const media = window.matchMedia('(width < 64rem)')
    const sync = () => {
      setMobile(media.matches)
      if (!media.matches) setEditorOpen(false)
    }
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [setEditorOpen])

  useLayoutEffect(() => {
    const track = rail.current!
    const box = card.current
    const grid = track.closest('[data-demo-grid]')!
    const charts = grid.querySelectorAll<HTMLElement>('[data-demo-card]')
    if (!charts.length) return
    // 頁籤只在展示區中段可用，避免在 Hero 或頁尾露出一截。
    const updateVisibility = () => {
      const { top, bottom } = track.getBoundingClientRect()
      track.toggleAttribute('inert', top > window.innerHeight * 0.65 || bottom < window.innerHeight * 0.41)
    }
    const measure = () => {
      const start = charts[0].getBoundingClientRect().top
      const last = charts[charts.length - 1].getBoundingClientRect()
      const origin = grid.getBoundingClientRect().top
      if (box) {
        // 桌面表格在 grid 內容區內，滑到最後一張圖時與其上緣對齊。
        track.style.setProperty('--start', start - origin - parseFloat(getComputedStyle(grid).paddingTop) + 'px')
        track.style.setProperty('--travel', last.top - start + box.offsetHeight + 'px')
        track.style.setProperty('--half-card', box.offsetHeight / 2 + 'px')
      } else {
        track.style.setProperty('--start', start - origin + 'px')
        track.style.setProperty('--travel', last.bottom - start + 'px')
        updateVisibility()
      }
    }
    const observer = new ResizeObserver(measure)
    grid.querySelectorAll('section, [data-demo-card]').forEach((el) => observer.observe(el))
    if (box) observer.observe(box)
    if (mobile) {
      window.addEventListener('scroll', updateVisibility, { passive: true })
      window.addEventListener('resize', measure)
    }
    measure()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', updateVisibility)
      window.removeEventListener('resize', measure)
      track.removeAttribute('inert')
    }
  }, [mobile])

  // 以頁籤最近的圖表為準捲動，讓使用者在抽屜上方看見修改結果。
  const alignChart = () => {
    const grid = rail.current?.closest('[data-demo-grid]')
    const trigger = rail.current?.querySelector('button')?.getBoundingClientRect()
    if (!grid || !trigger || !drawer.current) return
    const y = trigger.top + trigger.height / 2
    const distance = (el: Element) => {
      const r = el.getBoundingClientRect()
      return Math.max(0, r.top - y, y - r.bottom)
    }
    const nearest = Array.from(grid.querySelectorAll('[data-demo-card]')).sort((a, b) => distance(a) - distance(b))[0]
    const plot = nearest?.querySelector('[role="img"]')?.getBoundingClientRect()
    if (!plot) return
    const top = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0
    // 圖表較高時先縮短抽屜，至少保留頁籤和幾列可捲動的資料。
    drawer.current.style.maxHeight = `max(250px, 100dvh - ${top + plot.height + 16}px)`
    const space = window.innerHeight - drawer.current.offsetHeight - top
    window.scrollBy(0, plot.top - top - Math.max(0, (space - plot.height) / 2))
  }

  const focusTable = focus?.table
  const tab = chosen && chosen.focus === focusTable ? chosen.tab : (focusTable ?? 'keywords')
  const setTab = (key: TableKey) => setChosen({ focus: focusTable, tab: key })
  const topics = [...new Set(tables.keywords.map((r) => String(r.topic)))]
  const filter = (
    <select
      aria-label={t('topicFilter')}
      value={topic}
      onChange={(e) => setTopic(e.target.value)}
      className="rounded-md border bg-background px-2 py-1 text-xs max-lg:text-base"
    >
      <option value="">{t('allTopics')}</option>
      {topics.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  )
  const editor = <TableEditor tab={tab} setTab={setTab} topic={topic} />

  if (mobile) {
    return (
      <aside ref={rail} className={styles.rail}>
        <Sheet open={editorOpen} onOpenChange={setEditorOpen}>
          <SheetTrigger className={styles.trigger}>
            <Table2 size={16} aria-hidden="true" />
            <span>{t('edit')}</span>
          </SheetTrigger>
          <SheetContent
            ref={drawer}
            side="bottom"
            showCloseButton={false}
            onOpenAutoFocus={alignChart}
            overlayClassName="bg-black/[.07] motion-reduce:animate-none"
            className="h-[min(54dvh,475px)] gap-0 rounded-t-[20px] bg-card pb-[env(safe-area-inset-bottom)] motion-reduce:animate-none"
          >
            <div className="flex shrink-0 items-center gap-3 px-4 pt-3">
              <SheetTitle className="text-[17px]">{t('edit')}</SheetTitle>
              {filter}
              <SheetClose className="ml-auto min-h-10 shrink-0 cursor-pointer px-1.5 text-sm font-semibold text-brand">
                {t('done')}
              </SheetClose>
            </div>
            <SheetDescription className="mx-4 mb-1.5 text-xs">{t('shared')}</SheetDescription>
            {editor}
          </SheetContent>
        </Sheet>
      </aside>
    )
  }

  return (
    <aside
      ref={rail}
      className="hidden min-w-0 lg:col-start-2 lg:row-start-1 lg:mt-[var(--start)] lg:block lg:h-[var(--travel)] lg:self-start"
    >
      <div ref={card} className="overflow-hidden rounded-xl border bg-card lg:sticky lg:top-[calc(50svh_-_var(--half-card))]">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <h2 className="font-semibold">{t('title')}</h2>
          {filter}
        </div>
        {editor}
      </div>
    </aside>
  )
}

/** 資料表頁籤、說明與可編輯的表格，桌面右欄與手機抽屜共用。 */
function TableEditor({ tab, setTab, topic }: { tab: TableKey; setTab: (key: TableKey) => void; topic: string }) {
  const t = useTranslations('Home.dataTable')
  const { tables, focus, edit } = useHomeData()
  const columns = tableColumns[tab]
  const marked = new Set(focus?.tables.includes(tab) ? focus.fields : [])
  const rows = tables[tab].map((row, index) => ({ row, index })).filter(({ row }) => !topic || row.topic === topic)
  return (
    <>
      <div role="group" aria-label={t('title')} className="flex shrink-0 gap-1 border-b px-3">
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
      <p className="shrink-0 px-4 pt-2 text-xs text-muted-foreground">{t(tab + 'Note')}</p>
      <div key={tab} tabIndex={0} role="region" aria-label={t(tab)} className={styles.scroll}>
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
    </>
  )
}
