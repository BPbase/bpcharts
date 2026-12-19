# bpcharts

藍星球資訊圖表（BPCharts）的整合套件。一次安裝即可取得圖表核心 [`@orbcharts/core`](https://www.npmjs.com/package/@orbcharts/core)、蛛思主題 [`@bpcharts/theme-choose`](https://www.npmjs.com/package/@bpcharts/theme-choose) 與蛛思圖表 Plugin [`@bpcharts/plugin-choose`](https://www.npmjs.com/package/@bpcharts/plugin-choose)，三者的匯出都從 `bpcharts` 轉出。

BPCharts 是藍星球資訊股份有限公司的共用圖表函式庫：資料是一般的平面資料列，用 Encoding 指定欄位，換圖不需改資料。

## 安裝

```bash
npm i bpcharts
```

只需要部分模組，或要自行控制版本時，可改裝個別套件，用法與匯出名稱相同。

## 快速開始

圖表會填滿指定的容器，容器必須有明確的寬度與高度。每列資料要有唯一且穩定的 `id`。

```html
<div id="chart" style="width: 600px; height: 420px;"></div>
```

```ts
import { OrbCharts, choose, RankBubblePlot, ChooseTooltip, keywordClassic } from 'bpcharts'

const chart = new OrbCharts(document.querySelector('#chart')!, {
  theme: choose,
  data: [
    { id: 'a', name: '花蓮', category: 'location', value: 420 },
    { id: 'b', name: '溫泉', category: 'keyword', value: 383 },
    { id: 'c', name: '晴旅旅行社', category: 'brand', value: 213 },
  ],
  plugins: [new RankBubblePlot(keywordClassic), new ChooseTooltip()],
})
```

ES 模組保留各套件的 import，由 bundler 去除重複並 tree-shaking。

## 以 CDN 載入

UMD 檔已包含所有依賴（core、d3、rxjs 與 @bpcharts 套件），以全域變數 `bpcharts` 提供：

```html
<script src="https://cdn.jsdelivr.net/npm/bpcharts@5/dist/bpcharts.umd.js"></script>
<script>
  const { OrbCharts, choose, RankBubblePlot, keywordClassic } = bpcharts
</script>
```

## 文件

各 Plugin、控制元件與主題的說明見 [`@bpcharts/plugin-choose`](https://www.npmjs.com/package/@bpcharts/plugin-choose)、[`@bpcharts/theme-choose`](https://www.npmjs.com/package/@bpcharts/theme-choose) 與 [BPCharts 儲存庫](https://github.com/BPbase/bpcharts) 的 `docs/zh`。圖表核心與自訂 Plugin 見 [OrbCharts 文件](https://bpbase.github.io/orbcharts/docs)。

## 授權

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) © Blue Planet Inc.

部分圖示改自 [Lucide](https://lucide.dev)（ISC 授權），聲明見套件內的 `THIRD_PARTY_NOTICES.md`。UMD 檔另包含 [D3](https://d3js.org)（ISC）與 [RxJS](https://rxjs.dev)（Apache-2.0）。
