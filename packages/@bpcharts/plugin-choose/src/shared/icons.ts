import { choosePalettes as p } from '@bpcharts/theme-choose'
import type { Shape } from './types.js'

/*
 * 圖軸與熱詞角色的線條圖示，24 × 24 座標，以描邊繪製（線寬 2、圓角接點）。
 * 路徑取自 Lucide 1.94.0（ISC 授權），多個元素已合併為單一路徑，授權聲明見套件的 THIRD_PARTY_NOTICES.md：
 * crown ← crown、reporter ← mic、celebrity ← glasses、
 * people ← user、location ← map-pin、group ← building、brand ← store、keyword ← tag。
 */
const champion =
  'M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294zM5 21h14'
const reporter =
  'M12 19v3M19 10v2a7 7 0 0 1-14 0v-2M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z'
const celebrity =
  'M2 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0M14 15a4 4 0 1 0 8 0a4 4 0 1 0-8 0M14 15a2 2 0 0 0-2-2 2 2 0 0 0-2 2M2.5 13 5 7c.7-1.3 1.4-2 3-2M21.5 13 19 7c-.7-1.3-1.5-2-3-2'

/** 線條圖示的描邊樣式。`scale` 會一併縮放線寬。 */
export function lineIcon(path: string, color: string, scale: number, line = 2): Pick<Shape, 'path' | 'scale' | 'fill' | 'stroke' | 'line' | 'join'> {
  return { path, scale, fill: 'none', stroke: color, line, join: 'round' }
}

/** 排行第一名的皇冠：填色並描邊，維持實心外觀。 */
export const crown = (x: number, y: number): Shape => ({
  x,
  y: y - 7.5,
  ...lineIcon(champion, p.authorEmotion.positive, 15 / 24),
  fill: p.authorEmotion.positive
})

/**
 * 圖軸圖示。`reporter`、`celebrity` 為內建線條圖示，以描邊繪製；
 * 其他值視為使用者提供的 24 × 24 SVG 路徑，維持填色。
 */
export function authorIcon(value: string, color: string, scale: number): Pick<Shape, 'path' | 'scale' | 'fill' | 'stroke' | 'line' | 'join'> {
  if (value === 'reporter' || value === 'celebrity') return lineIcon(value === 'reporter' ? reporter : celebrity, color, scale)
  return { path: value, scale, fill: color }
}

/** 熱詞角色的線條圖示（24 × 24），請以描邊繪製：`fill="none" stroke="currentColor" stroke-width="2"`。 */
export const roleIcons = {
  people: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M8 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
  location:
    'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
  group:
    'M12 10h.01M12 14h.01M12 6h.01M16 10h.01M16 14h.01M16 6h.01M8 10h.01M8 14h.01M8 6h.01M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z',
  brand:
    'M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05',
  keyword:
    'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42zM7 7.5a.5.5 0 1 0 1 0a.5.5 0 1 0-1 0'
} as const
