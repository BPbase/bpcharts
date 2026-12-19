import type { EmotionNames } from '../../shared/measures.js'
import type { CommonParams, LayerStyle } from '../../shared/types.js'
export interface RankPanelPlotPluginParams extends CommonParams {
  /**
   * 情緒與總聲量在 `encoding.value.fold` 中的 name。fold 展開的同一列依此合併，
   * 原始欄名可自訂。沒有總聲量項目時以三種情緒合計。
   */
  emotionNames: EmotionNames
  /** 滑入時長條粗細倍率。1 維持原樣，1.4 加粗四成。 */
  barHoverScale: number
  /** 詞彙、熱詞、觀點、作者、主題觀點、頻道排行、活躍參與者或星等。 */
  variant: 'words' | 'keyword' | 'opinion' | 'author' | 'views' | 'channels' | 'participants' | 'score'
  /** 主題觀點與頻道來源的排版。auto 沿用原樣，mobile 將觀點分行並加寬頻道名稱。compare、compareTablet 和 compareMobile 分別為桌機、平板與手機比較卡，依欄寬換行，保留原始百分比與無千分位的數字，搭配 comparisonPanelHeight。 */
  panelLayout?: 'auto' | 'mobile' | 'compare' | 'compareTablet' | 'compareMobile'
  /** 頻道長條比例。group 各主題分開計算，shared 以所有主題的最大則數為準，長度取整數百分比。 */
  channelScale?: 'group' | 'shared'
  /** 頻道主題順序。series 對應資料系列，index 為空主題的原始色票位置。color 可指定該主題的 #RRGGBB 色碼。空陣列只顯示有資料的系列。 */
  channelTopics?: { series: string; index: number; color?: string }[]
  /** 僅頻道排行。啟用時，名稱和數值長條使用不同的點擊區，事件資料保留原始 id。 */
  channelLabelHit?: boolean
  /** 僅主題觀點。以指定的系列色繪製主題色點及長條，未指定時沿用原色票。 */
  viewSeriesColors?: boolean
  /** 僅主題觀點。將名稱和數值長條分成兩個點擊區，事件資料保留原始 id。 */
  viewLabelHit?: boolean
  /** 嵌入版雙榜，縮短表頭並將單位移到右下。 */
  compact: boolean
  /** 各組的圖軸圖示，依序指定 reporter、celebrity 或 24 × 24 SVG 路徑。內建圖示以描邊繪製，自訂路徑以填色繪製。 */
  authorIcons: string[]
  /** 僅作者分析。auto 保留原位置，left 將作者軸放在距繪圖區左緣至多 46px 處。 */
  authorAlign?: 'auto' | 'left'
  /** 僅作者分析。依顯示組序指定圖軸、姓名與總數的 #RRGGBB 色碼，未指定的組沿用原配色。 */
  authorColors?: string[]
  /** 僅觀點聚類。依列序循環使用 #RRGGBB 色碼，省略或空陣列沿用主題的兩色。 */
  opinionColors?: string[]
  /** 僅觀點聚類。fixed 固定一位小數，legacy 先取兩位小數，達 1% 時截至一位。 */
  opinionPercentFormat?: 'fixed' | 'legacy'
  /** 僅觀點聚類。auto 維持單行，wrap 依名稱欄寬換行，配合 opinionPanelHeight 設定圖高。 */
  opinionLayout?: 'auto' | 'wrap'
  /** 作者與觀點的情緒篩選。 */
  filter: 'all' | 'positive' | 'neutral' | 'negative'
  /** 選擇正面或負面色票。 */
  emotion: 'positive' | 'negative'
  /** 文章總則數，與詞頻互相獨立。auto 為各列數值合計。 */
  total: number | 'auto'
  /** 僅觀點聲量（views）。`encoding.value.fold` 中占比項目的 name，未提供時以數值除以 total。 */
  percentName: string
  /** 自訂面板標題。 */
  title: string | 'auto'
  /** 回傳給宿主的詞彙抽取方式。 */
  extraction: string
  /** 初始顯示筆數。 */
  limit: number
  /** 切換展開狀態，點擊 More 會送出 expand 或 collapse。 */
  expanded: boolean
  /** 最長的色條寬度。 */
  maxBarWidth: number
  /** 熱詞列表每欄筆數。 */
  columnSize: number
  /** 熱詞顯示則數或取整倍數。 */
  metric: 'count' | 'growth'
}
export interface RankPanelPlotAllLayerParams {
  PercentBar: LayerStyle
  ScoreStars: LayerStyle
  Header: LayerStyle
  Bar: LayerStyle
  RowLabel: LayerStyle
  Value: LayerStyle
  More: LayerStyle
  Percent: LayerStyle
  SegmentBar: LayerStyle
  Crown: LayerStyle
}
