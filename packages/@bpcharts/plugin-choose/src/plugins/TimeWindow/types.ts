import type { LayerStyle } from '../../shared/types.js'
export interface TimeWindowPluginParams {
  /** 依時間升冪排列的日期。 */
  dates: string[]
  /** 與 dates 對齊的全區間背景折線。未觀測日期用空字串保留缺口。 */
  values: (number | '')[]
  /** 起始索引，從 0 起算。 */
  start: number
  /** 結束索引，-1 表示最後一筆。 */
  end: number
  /** 底端留給圖例的高度。 */
  bottom: number
}
export interface TimeWindowAllLayerParams {
  Overview: LayerStyle
  Selection: LayerStyle
  Handle: LayerStyle
}
