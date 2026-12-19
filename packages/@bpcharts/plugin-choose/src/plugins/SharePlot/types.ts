import type { EmotionNames } from '../../shared/measures.js'
import type { CommonParams, LayerStyle, TopicEmotionColors } from '../../shared/types.js'
export interface SharePlotPluginParams extends CommonParams {
  /**
   * 情緒與總聲量在 `encoding.value.fold` 中的 name。fold 展開的同一列依此合併，
   * 原始欄名可自訂。沒有總聲量項目時以三種情緒合計。
   */
  emotionNames: EmotionNames
  /** 僅 emotion 模式。依原主題索引指定中立、正面、負面三種 #RRGGBB 顏色。未指定的主題沿用預設色票。 */
  topicEmotionColors?: TopicEmotionColors[]
  /** 頻道、評價、留言環或社群甜甜圈、玫瑰圖、樹狀圖。 */
  mode: 'channel' | 'emotion' | 'reply' | 'donut' | 'rose' | 'treemap'
  /** 留言環的中央來源圖示。 */
  origin: 'news' | 'facebook' | 'instagram' | 'forum' | 'blog' | 'youtube'
  /** 情緒選取。 */
  metric: 'all' | 'neutral' | 'positive' | 'negative'
  /** 僅 emotion 模式。hover 滑入才顯示比例，metric 在選定單一情緒時固定顯示比例並加粗該弧段。 */
  emotionEmphasis?: 'hover' | 'metric'
  /** 僅 emotion 模式。auto 維持單行標題，wrap 依欄寬換行並在圓環下方排列三項百分比。 */
  emotionLayout?: 'auto' | 'wrap'
  /** 僅 channel 模式。auto 沿用單行排名，wrap 依欄寬折行、整欄可點並限制中央提示寬度。 */
  channelLayout?: 'auto' | 'wrap'
  /** 僅 channel 模式。未指向頻道時的中央標題，空字串顯示「頻道聲量」。 */
  channelTitle?: string
  /** 顯示幾個頻道排行。 */
  top: number
}
export interface SharePlotAllLayerParams {
  Slice: LayerStyle
  CenterIcon: LayerStyle
  ReactionIcon: LayerStyle
  Rose: LayerStyle
  Treemap: LayerStyle
  CenterText: LayerStyle
  PanelTitle: LayerStyle
  SliceLabel: LayerStyle
  Ranking: LayerStyle
}
