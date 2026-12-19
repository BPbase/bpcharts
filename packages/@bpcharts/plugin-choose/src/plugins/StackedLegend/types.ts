import type { LayerStyle } from '../../shared/types.js'
export interface StackedLegendPluginParams {
  /** 依上至下排列的圖例文字與色票。 */
  items: { label: string; color: string }[]
  /** 與繪圖區頂端的距離。 */
  top: number
  /** 與繪圖區右側的距離。 */
  right: number
}
export interface StackedLegendAllLayerParams {
  Swatch: LayerStyle
  Label: LayerStyle
}
