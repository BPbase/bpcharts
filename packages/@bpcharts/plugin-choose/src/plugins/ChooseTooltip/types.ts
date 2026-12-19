import type { LayerStyle } from '../../shared/types.js'
export interface ChooseTooltipPluginParams {
  /** 顯示位置。 */
  placement: 'pointer' | 'side'
}
export interface ChooseTooltipAllLayerParams {
  Anchor: LayerStyle
  Content: LayerStyle
}
