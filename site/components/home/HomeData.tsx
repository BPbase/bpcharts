'use client'
import { createContext, useContext, useState, type ReactNode } from 'react'
import { emotionFields, homeTables, type TableKey, type Tables } from '@/lib/home-demo-data'

export type { Row, TableKey } from '@/lib/home-demo-data'

type HomeData = {
  /** 手機版「編輯資料」抽屜是否開啟；開啟時暫停輪播 */
  editorOpen: boolean
  setEditorOpen: (open: boolean) => void
  tables: Tables
  /** 目前滑入或顯示中的圖表所讀取的資料表與欄位，供資料表標示 */
  focus: { table: TableKey; tables: TableKey[]; fields: string[] } | null
  setFocus: (focus: HomeData['focus']) => void
  edit: (table: TableKey, index: number, key: string, value: number) => void
}
const Context = createContext<HomeData | null>(null)

export function HomeDataProvider({ children }: { children: ReactNode }) {
  const [tables, setTables] = useState<Tables>(() => homeTables())
  const [focus, setFocus] = useState<HomeData['focus']>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  function edit(table: TableKey, index: number, key: string, value: number) {
    setTables((previous) => {
      const rows = previous[table].slice()
      const row = { ...rows[index], [key]: value }
      // 總則數是三種情緒之和，改情緒時一併更新。
      if ((emotionFields as readonly string[]).includes(key))
        row.count = emotionFields.reduce((n, k) => n + Number(row[k]), 0)
      rows[index] = row
      return { ...previous, [table]: rows }
    })
  }
  return <Context.Provider value={{ tables, focus, setFocus, edit, editorOpen, setEditorOpen }}>{children}</Context.Provider>
}
export function useHomeData() {
  const context = useContext(Context)
  if (!context) throw new Error('HomeDataProvider is required')
  return context
}
