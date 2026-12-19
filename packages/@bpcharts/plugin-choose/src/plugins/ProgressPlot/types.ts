import type { EmotionNames } from '../../shared/measures.js'
import type { Emotion } from '@bpcharts/theme-choose'
import type { CommonParams, LayerStyle } from '../../shared/types.js'

export interface ProgressPlotPluginParams extends CommonParams {
  /**
   * 情緒與總聲量在 `encoding.value.fold` 中的 name。fold 展開的同一列依此合併，
   * 原始欄名可自訂。沒有總聲量項目時以三種情緒合計。
   */
  emotionNames: EmotionNames
  /** 文章占比或服務使用量。 */
  variant: 'sentiment' | 'usage'
  /** 情緒決定預設標題、半徑和資料色。 */
  emotion: Emotion
  /** 分母。auto 時，文章占比為三種情緒合計，使用量為同一資料集的有效值合計。 */
  total: number | 'auto'
  /** 指定外徑，auto 時兩側 168、中立 140。 */
  diameter: number | 'auto'
  /** 進度線寬度。 */
  strokeWidth: number
  /** 自訂環中央的說明文字。 */
  title: string | 'auto'
}
export interface ProgressPlotAllLayerParams {
  Track: LayerStyle
  ProgressArc: LayerStyle
  CenterLabel: LayerStyle
  Value: LayerStyle
}
