import type { LayerStyle } from '../../shared/types.js'
export interface ChooseLegendPluginParams {
  /** trend 趨勢圓點、comparison 雙圈比較、filter 可整組切換的篩選圖例。 */
  variant: 'trend' | 'comparison' | 'filter'
  /** 原始鍵、顯示文字與固定色票。 */
  items: { key: string; label: string; color: string }[]
  /** 停用的鍵。 */
  hidden: string[]
  /** 圖例標題。 */
  title: string
  /** 情緒趨勢的總量和情緒分成兩組。 */
  grouped: boolean
}
export interface ChooseLegendAllLayerParams {
  Swatch: LayerStyle
  Toggle: LayerStyle
  GroupLabel: LayerStyle
}
