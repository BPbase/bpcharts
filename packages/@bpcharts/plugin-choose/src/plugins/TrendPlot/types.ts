import type { CommonParams, LayerStyle } from '../../shared/types.js'
export interface TrendPlotPluginParams extends CommonParams {
  /** 主題或總聲量與情緒。 */
  mode: 'topic' | 'emotion'
  /** 時間軸粒度，輸入時間視為當地日曆時間。 */
  unit: 'hour' | 'day' | 'month' | 'quarter' | 'year'
  /** 範圍起點與終點，空字串代表不限。 */
  start: string
  end: string
  /** 關閉的系列名稱。 */
  hidden: string[]
  /** 預留底部範圍軸與圖例高度。 */
  footer: number
  /** 允許點選可見時間刻度。回傳 time-axis: 開頭的 id 與完整 date，不指定系列。預設停用。 */
  timeAxisHit?: boolean
  /** 依日曆選擇可見刻度，縱軸保留完整整數寬度且不加千分位。預設停用。 */
  calendarAxis?: boolean
  /** 將時間軸延伸至 start 與 end，空白時段只保留刻度，不產生資料點。預設停用。 */
  extendDomain?: boolean
  /** 資料未涵蓋完整區間的日期，例如尚未結束的當月。依時間軸粒度比對，該點以空心圓標示，讀值註明未完整。預設空陣列。 */
  incompleteCategories: string[]
  /** 標示各可見線在顯示期間第一次達到的最高值。點選數字與點選資料點回傳相同內容。預設停用。 */
  showPeaks?: boolean
}
export interface TrendPlotAllLayerParams {
  Grid: LayerStyle
  Area: LayerStyle
  Line: LayerStyle
  Point: LayerStyle
  Guide: LayerStyle
  TimeAxis: LayerStyle
  ValueAxis: LayerStyle
}
