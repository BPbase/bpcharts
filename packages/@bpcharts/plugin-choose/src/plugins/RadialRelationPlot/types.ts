import type { CommonParams, LayerStyle } from '../../shared/types.js'
export interface RadialRelationPlotPluginParams extends CommonParams {
  /** 僅radar 的項目清單。auto 維持單行截字，wrap 依欄寬換行並延伸命中區。 */
  itemLabels?: 'auto' | 'wrap'
  /** 僅 radar 模式。雷達圖區塊和圓點，依所有主題的原始順序指定 #RRGGBB 色票，未指定的主題沿用內建配色。 */
  radarColors?: string[]
  /** 僅 radar 模式。指定主題繪製、配色和同分優先順序。預設空陣列，沿用主題（category）的資料順序。重複和不存在的名稱會略過，未指定的主題依資料順序接在後面。 */
  radarTopicOrder?: string[]
  /** 僅 radar 模式。外圈與清單的無障礙標籤。auto 沿用名稱與數值，rank 讀出編號和完整項目名稱。 */
  radarItemLabel?: 'auto' | 'rank'
  /** 僅 network 模式。linked 套用指定色、繪出共現超過四分之一的弧線並由右欄開始排列清單。 */
  networkLayout?: 'auto' | 'linked'
  /** radar 的項目排版。auto 依圖寬配置，stacked 在雷達圖下依編號單欄排列。 */
  itemLayout?: 'auto' | 'stacked'
  /** 熱詞綜合與分類圖的泡泡大小。預設 area 以面積對應數值，radius 以半徑對應。 */
  sizeScaleType: 'area' | 'radius'
  /** 查詢文章總數。auto 為全部節點的聲量合計。0 時直向圖以破折號表示未知占比，網絡圖沿用各詞對中央詞的關聯。 */
  total: number | 'auto'
  /** 熱詞軌道、直向分類弧線、項目雷達或展示網絡。 */
  mode: 'orbit' | 'linear' | 'radar' | 'network'
  /** 關鍵字類別，all 為綜合。 */
  category: string
  /** 隱藏的主題。 */
  hidden: string[]
  /** 綜合圖滑入時在上下方顯示關聯則數與雙向百分比。 */
  showRelationPercent: boolean
  /** 熱詞綜合圖、分類圖或展示網絡的主題詞。auto 時展示網絡取排序後的第一個節點，其餘模式不顯示。 */
  center: string | 'auto'
}
export interface RadialRelationPlotAllLayerParams {
  Orbit: LayerStyle
  Spoke: LayerStyle
  Edge: LayerStyle
  ArcLink: LayerStyle
  Center: LayerStyle
  Glow: LayerStyle
  Node: LayerStyle
  LinearNode: LayerStyle
  Index: LayerStyle
  RelationLabel: LayerStyle
  SideList: LayerStyle
}
