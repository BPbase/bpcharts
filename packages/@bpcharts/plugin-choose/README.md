# @bpcharts/plugin-choose

BPCharts 的圖表 Plugin，提供排行、趨勢、比較、占比與關聯圖，以及圖例、提示框和時間區間等控制元件。

BPCharts 是藍星球資訊股份有限公司的共用圖表函式庫，建立在 [`@orbcharts/core`](https://www.npmjs.com/package/@orbcharts/core) 之上：資料是一般的平面資料列，用 Encoding 指定欄位，換圖不需改資料。

## 安裝

```bash
npm i @orbcharts/core @bpcharts/theme-choose @bpcharts/plugin-choose
```

`@orbcharts/core` 為 peer dependency，需要 `^5.2.0`。`@bpcharts/theme-choose` 會隨本套件一起安裝，直接使用其中的主題時再自行列入相依。

## 快速開始

圖表會填滿指定的容器，容器必須有明確的寬度與高度。每列資料要有唯一且穩定的 `id`。

```html
<div id="chart" style="width: 600px; height: 420px;"></div>
```

```ts
import { OrbCharts } from '@orbcharts/core'
import { choose } from '@bpcharts/theme-choose'
import { RankBubblePlot, ChooseTooltip, keywordClassic } from '@bpcharts/plugin-choose'

const chart = new OrbCharts(document.querySelector('#chart')!, {
  theme: choose,
  data: [
    { id: 'a', name: '花蓮', category: 'location', value: 420 },
    { id: 'b', name: '溫泉', category: 'keyword', value: 383 },
    { id: 'c', name: '晴旅旅行社', category: 'brand', value: 213 },
  ],
  plugins: [new RankBubblePlot(keywordClassic), new ChooseTooltip()],
})

// 更新資料時，圖形從目前位置接續動畫
chart.setData([{ id: 'a', name: '花蓮', category: 'location', value: 500 }])

// 不再需要時銷毀
chart.destroy()
```

資料欄位名稱不同時，用 `encoding` 指定來源，例如 `encoding: { category: { from: 'type' }, value: { from: 'count' } }`。

資料圖層支援 SVG 與 Canvas，以參數 `graphicRenderer: 'svg' | 'canvas'` 切換，預設為 `canvas`。

## 圖表 Plugin

| Plugin | 用途 |
|---|---|
| `RankBubblePlot` | 熱詞排行泡泡，固定版位或依資料映射大小與位置 |
| `RankBadgePlot` | 議題排行徽章，依名次分級或依資料映射大小 |
| `ProgressPlot` | 占比進度環 |
| `RankPanelPlot` | 排行卡與條形面板，含分組、分面與觀點比較 |
| `ComparisonPlot` | 條形、堆疊、分組與百分比比較 |
| `SharePlot` | 環圖與占比，含主副環與小倍數 |
| `TrendPlot` | 聲量趨勢的折線與面積圖，含時間縮放與峰值標示 |
| `DotMatrixPlot` | 點陣熱度、比較與排名 |
| `RadialRelationPlot` | 放射關聯、雷達與中心網絡圖 |

## 控制元件

| Plugin | 用途 |
|---|---|
| `ChooseLegend` | 可用鍵盤操作、可整組篩選的圖例 |
| `ChooseTooltip` | 滑入提示框 |
| `StackedLegend` | 堆疊圖例 |
| `TimeWindow` | 時間區間縮圖與拖曳 |

另提供預設參數（如 `keywordClassic`、`keywordBubble`、`topicClassic`、`topicWeighted`）、情緒欄位的 Encoding 工具 `emotionEncoding()`，以及計算圖高的函式（如 `panelHeight`、`topicBarRows`）。完整型別隨套件提供。

## 文件

使用說明、資料格式與各 Plugin 參數見 [BPCharts 文件](https://bpbase.github.io/bpcharts/docs)與 [Plugin 總覽](https://bpbase.github.io/bpcharts/docs/plugins/choose)，各圖表可在[展示頁](https://bpbase.github.io/bpcharts/demo)預覽，並在[遊樂場](https://bpbase.github.io/bpcharts/playground)編輯資料與參數。原始碼見 [BPCharts 儲存庫](https://github.com/BPbase/bpcharts)。

[OrbCharts](https://orbcharts.org) 提供圖表核心，詳見[核心概念](https://orbcharts.org/zh/docs/getting-started/core-concepts)與[自訂 Plugin](https://orbcharts.org/zh/docs/advanced/custom-plugin)。

## 授權

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) © Blue Planet Inc.

部分圖示改自 [Lucide](https://lucide.dev)（ISC 授權），聲明見套件內的 `THIRD_PARTY_NOTICES.md`。
