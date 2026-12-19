import { roleIcons } from '@bpcharts/plugin-choose'
import { choosePalettes as palette } from '@bpcharts/theme-choose'

// 卡片標題與下載鈕的線條圖示（24 × 24，描邊繪製）。路徑取自 Lucide 1.94.0（ISC 授權），
// 多個元素已合併為單一路徑；授權聲明見 packages/@bpcharts/plugin-choose/THIRD_PARTY_NOTICES.md。
// voice ← audio-lines、relation ← network、download ← circle-arrow-down、hot ← flame、
// likeornot ← thumbs-up、opinion ← message-square-heart、relate_word ← waypoints、viewpoint ← lightbulb。
const icons = {
  voice: 'M2 10v3M6 6v11M10 3v18M14 8v7M18 5v13M22 10v3',
  relation:
    'M17 16h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM3 16h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM10 2h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8',
  download: 'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0M12 8v8M8 12l4 4 4-4',
  hot: 'M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4',
  likeornot:
    'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88M7 10v12',
  opinion:
    'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2zM7.5 9.5c0 .687.265 1.383.697 1.844l3.009 3.264a1.14 1.14 0 0 0 .407.314 1 1 0 0 0 .783-.004 1.14 1.14 0 0 0 .398-.31l3.008-3.264A2.77 2.77 0 0 0 16.5 9.5 2.5 2.5 0 0 0 12 8a2.5 2.5 0 0 0-4.5 1.5',
  relate_word:
    'M10.586 5.414l-5.172 5.172M18.586 13.414l-5.172 5.172M6 12h12M10 20a2 2 0 1 0 4 0a2 2 0 1 0-4 0M10 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0M18 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M2 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  viewpoint: 'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4'
}
const cardIcons: Record<string, keyof typeof icons> = {
  S01: 'hot',
  S02: 'hot',
  S03: 'relate_word',
  S04: 'relate_word',
  S05: 'likeornot',
  S06: 'viewpoint',
  S08: 'relate_word',
  S09: 'relate_word',
  S10: 'opinion',
  C01: 'voice',
  C02: 'voice',
  C03: 'voice',
  C05: 'viewpoint',
  C06: 'relate_word',
  C07: 'voice',
  C08: 'voice',
  C09: 'relation',
  C10: 'relation',
  H01: 'relation'
}
export function CardIcon({ code }: { code: string }) {
  const key = code === 'download' ? 'download' : cardIcons[code]
  const size = code === 'download' ? 15 : 20
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {key && <path d={icons[key]} />}
    </svg>
  )
}
const categories = ['all', 'people', 'location', 'group', 'brand', 'keyword'] as const
const labels = ['綜合', '人物', '地點', '組織團體', '企業品牌', '關鍵字']
export function KeywordFilters({
  category,
  change,
  english = false
}: {
  category: string
  change: (role: string) => void
  english?: boolean
}) {
  return (
    <div className="bp-filters" role="group" aria-label="熱詞分類">
      {categories.map((key, i) => (
        <button
          key={key}
          aria-pressed={key === category}
          style={{ color: key === 'all' ? '#333' : palette.keyword[key] }}
          onClick={() => change(key)}
        >
          {key !== 'all' && (
            <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d={roleIcons[key]} />
            </svg>
          )}
          {english ? key : labels[i]}
        </button>
      ))}
    </div>
  )
}
