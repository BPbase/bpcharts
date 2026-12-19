import type { CommonParams, LayerStyle } from '../../shared/types.js'

export interface BadgeFill {
  /** 單色底。 */
  color: string
  /** 只套用於底圖，文字不跟著變淡。 */
  opacity: number
  /** 垂直漸層色標。兩端使用相同數量，留空則用單色。 */
  stops?: string[]
}
export interface RankBadgePlotPluginParams extends CommonParams {
  /** 依原版名次錨點或依數值取尺寸與顏色。 */
  scaleBy: 'rank' | 'value'
  /** 資料版尺寸對應半徑或面積。 */
  sizeScaleType: 'radius' | 'area'
  /** 最小邊長，單位為 px。 */
  minSize: number
  /** 最大邊長，單位為 px。 */
  maxSize: number
  /** 小圖的底色與透明度。 */
  minFill: BadgeFill
  /** 大圖的底色與透明度。 */
  maxFill: BadgeFill
  /** 顯示數量的單位。 */
  unit: string
  /** 手機直排或桌機置中折行。 */
  device: 'auto' | 'desktop' | 'mobile'
}
export interface RankBadgePlotAllLayerParams {
  Badge: LayerStyle
  WordStack: LayerStyle
  Count: LayerStyle
}
