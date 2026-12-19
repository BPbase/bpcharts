import type { EmotionNames } from '../../shared/measures.js'
import type { CommonParams, LayerStyle, TopicEmotionColors } from '../../shared/types.js'
export interface ComparisonPlotPluginParams extends CommonParams {
  /**
   * 情緒與總聲量在 `encoding.value.fold` 中的 name。fold 展開的同一列依此合併，
   * 原始欄名可自訂。沒有總聲量項目時以三種情緒合計。
   */
  emotionNames: EmotionNames
  /** 僅 beta 的 bar、stacked、grouped。compare 依欄寬換行及配置刻度，篩選全關時保留座標軸。auto 維持原排版。 */
  betaLayout?: 'auto' | 'compare'
  /** 僅 topic 的 bar、stacked。auto 單行截字，desktop 和 mobile 依主題名稱與數值換行並調整列高。 */
  topicLayout?: 'auto' | 'desktop' | 'mobile'
  /** 僅grouped、rate 的 topic 色票。auto 維持單行截字，wrap 依欄寬換行並延伸命中區。 */
  itemLabels?: 'auto' | 'wrap'
  /** 僅 stacked 的 topic 色票。依原主題索引指定中立、正面、負面三種 #RRGGBB 顏色。未指定的主題沿用預設色票。 */
  topicEmotionColors?: TopicEmotionColors[]
  /** 滑入時長條粗細倍率。1 維持原樣，1.4 加粗四成。 */
  barHoverScale: number
  /** 僅單條 bar 模式。讓名稱旁的色點跟隨長條指定的顏色，未指定時沿用原色票。 */
  barMarkerColors?: boolean
  /** 僅 grouped 主題分組。visible 依可見主題決定最大值，all 讓隱藏主題仍參與計算。 */
  groupedScale?: 'visible' | 'all'
  /** 僅 grouped、rate 的 topic 色票。top 由上方依序補位，全部隱藏時仍保留項目列。auto 維持置中。 */
  groupedLayout?: 'auto' | 'top'
  /** 單條、情緒堆疊、分組、比例、社群反應或留言占比。 */
  mode: 'bar' | 'stacked' | 'grouped' | 'rate' | 'reaction' | 'percent'
  /** 主題、熱詞或比較 Beta。 */
  palette: 'topic' | 'keyword' | 'beta'
  /** 總量或單一情緒。 */
  metric: 'all' | 'positive' | 'neutral' | 'negative'
  /** 原始順序或依數值排序。 */
  order: 'input' | 'asc' | 'desc'
  /** 分組排序採用的主題名稱。 */
  sortBy: string
  /** 隱藏的主題或情緒鍵。 */
  hidden: string[]
  /** 色條高度。 */
  barHeight: number
}
export interface ComparisonPlotAllLayerParams {
  PercentBar: LayerStyle
  ReactionBar: LayerStyle
  ReactionIcon: LayerStyle
  Reference: LayerStyle
  Track: LayerStyle
  Bar: LayerStyle
  StackedBar: LayerStyle
  GroupedBar: LayerStyle
  RowLabel: LayerStyle
  Value: LayerStyle
  SegmentLabel: LayerStyle
  RowAxis: LayerStyle
  ValueAxis: LayerStyle
}
