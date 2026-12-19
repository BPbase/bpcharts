import type { CommonParams, LayerStyle } from '../../shared/types.js'
export interface DotMatrixPlotPluginParams extends CommonParams {
  /** 僅relation 的項目和最相關主題。auto 維持單行截字，wrap 依欄寬換行並延伸命中區。 */
  itemLabels?: 'auto' | 'wrap'
  /** 僅 relation 模式。最相關主題色點及各主題圓點，依主題（category）的順序指定 #RRGGBB 色票，未指定的主題沿用內建配色。 */
  relationColors?: string[]
  /** 僅 relation。auto 維持連續比例。bands、compare 採四級點徑，寬版 bands 依可見圓點增高，compare 採固定列距及分寬度圖例。 */
  relationLayout?: 'auto' | 'bands' | 'compare'
  /** calendar 的手機排版。auto 維持原配置，mobile 加寬名稱、折行圖例並在圖例和日期之間預留宿主操作區。 */
  calendarLayout?: 'auto' | 'mobile'
  /** 僅 calendar 模式。以系列指定色繪製頻道列名、泡泡與提示，未指定時沿用交替色。 */
  calendarSeriesColors?: boolean
  /** relation 的項目排版。auto 依圖寬配置，stacked 將項目和最相關主題由上到下排列。 */
  itemLayout?: 'auto' | 'stacked'
  /** 頻道日期格、相關性與日期排名的泡泡大小。預設 area 以面積對應數值，radius 以半徑對應。 */
  sizeScaleType: 'area' | 'radius'
  /** 最相關主題的候選範圍。all 只隱藏點，visible 會依可見主題重算。 */
  bestScope: 'all' | 'visible'
  /** 頻道日期格、項目關係格或日期排名。 */
  mode: 'calendar' | 'relation' | 'rank'
  /** 日期排名起日，空字串使用第一天。 */
  start: string
  /** 日期排名迄日，空字串使用最後一天。 */
  end: string
  /** 保留滑桿高度，正值啟用縮放及平移。 */
  footer: number
  /** 日格或月格。 */
  unit: 'day' | 'month'
  /** 指定 YYYY-MM 或 YYYY，空白從首筆決定。 */
  period: string
  /** 預設列數。 */
  limit: number
  /** 顯示全部列。 */
  expanded: boolean
  /** 隱藏的主題。 */
  hidden: string[]
}
export interface DotMatrixPlotAllLayerParams {
  RankAxis: LayerStyle
  Grid: LayerStyle
  Dot: LayerStyle
  TimeHeader: LayerStyle
  RowLabel: LayerStyle
  ColumnHeader: LayerStyle
  BestMatch: LayerStyle
  Callout: LayerStyle
  More: LayerStyle
}
