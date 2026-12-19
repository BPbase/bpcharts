import type { CommonParams, LayerStyle } from '../../shared/types.js'
export interface RadiusBand {
  radius: number
  count: number
  showLabel: boolean
}
export interface Slot {
  x: number
  y: number
  radius: number
}
export interface RankBubblePlotPluginParams extends CommonParams {
  /** 固定名次半徑或依聲量計算的力導向版面。 */
  layout: 'fixed' | 'force'
  /** 力導向吸引力。 */
  forceStrength: number
  /** 每次迭代的速度衰減率。 */
  velocityDecay: number
  /** 每個泡泡額外的碰撞半徑。 */
  collisionSpacing: number
  /** 力導向泡泡半徑的倍率。 */
  radiusScale: number
  /** classic 放大本體並推開鄰居。halo 僅疊加光暈。 */
  highlight: 'classic' | 'halo'
  /** 依視窗 767px 分界或指定裝置。 */
  device: 'auto' | 'desktop' | 'mobile'
  /** 依排名套用的半徑、數量及標籤開關。 */
  radiusBands: RadiusBand[]
  /** 手機版排名規格。 */
  mobileRadiusBands: RadiusBand[]
  /** 以畫面中心為原點的指定位置，缺少的名次自動排位。 */
  slots: Slot[]
  /** 第二顆泡泡相對正下方的角度。 */
  startDeg: number
  /** 固定版圓周間距。 */
  space: number
  /** 自動字級下限。 */
  minFontSize: number
  /** 字寬相對直徑的比例。 */
  bubbleFontAdjustRate: number
  /** 資料值對應面積或半徑。 */
  sizeScaleType: 'area' | 'radius'
  /** 依系列聚集或共用中心。 */
  groupBy: 'none' | 'series'
  /** 漸層光暈的半徑倍率。 */
  haloScale: number
  /** 波紋毫秒數，0 停用進場動畫。 */
  haloDuration: number
  /** 由內到外的透明度色標。 */
  haloStops: number[]
  /** count 顯示則數，growth 顯示數值四捨五入後的倍數（以 `encoding.value.from` 指定成長倍數欄位），frequency 顯示出現次數。 */
  metric: 'count' | 'growth' | 'frequency'
  /** 自訂數字後的單位文字，包含所需空白。空字串沿用 metric 的預設單位。 */
  unit: string
}
export interface RankBubblePlotAllLayerParams {
  Bubble: LayerStyle
  Ripple: LayerStyle
  Word: LayerStyle
  Count: LayerStyle
}
