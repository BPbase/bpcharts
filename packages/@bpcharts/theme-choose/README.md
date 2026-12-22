# @bpcharts/theme-choose

藍星球資訊圖表（BPCharts）的蛛思主題與色票，供 [`@orbcharts/core`](https://www.npmjs.com/package/@orbcharts/core) 與 [`@bpcharts/plugin-choose`](https://www.npmjs.com/package/@bpcharts/plugin-choose) 使用。沒有 Vue、React 或 CSS 相依。

## 安裝

```bash
npm i @orbcharts/core @bpcharts/theme-choose
```

`@orbcharts/core` 為 peer dependency，需要 `^5.2.0`。

## 使用

```ts
import { OrbCharts } from '@orbcharts/core'
import { choose, chooseEncoding, topicColors } from '@bpcharts/theme-choose'

const names = ['旅行', '美食', '閱讀']
const chart = new OrbCharts(el, {
  theme: choose,
  data,
  encoding: { ...chooseEncoding(topicColors(names), 'series') },
  plugins: [/* ... */],
})
```

## API

| 匯出 | 說明 |
|---|---|
| `choose` | 主題（ThemePreset），資料色使用十個主題色。原設計只有淺色，深色欄位沿用淺色值 |
| `topicColors(names, emotion?)` | 依名稱順序取主題色，最多十個；可指定 `positive`、`neutral` 或 `negative` 取得情緒色 |
| `chooseEncoding(preset, by?, series?, layer?)` | 回傳 `{ color }`，放入 Encoding 即可。`by` 可選 `series`、`category` 或 `dataset`，可再以系列或圖層覆寫顏色 |
| `choosePresets` | 語意色組：keyword、ring、trend、author、reply、beta、reactions、fanpage、usage |
| `keywordRole(name)` | 將熱詞類別對應到語意角色，無法辨識時回傳 `keyword` |
| `choosePalettes` | 完整色票、透明度與漸層停駐點 |
| `chooseCardColors` | 蛛思原版卡片 ID（如 `S01`、`C01`）對應的主色 |

所有匯出的物件都經深層凍結，修改色票請用 `chooseEncoding` 的覆寫參數。

## 文件

蛛思主題與色票見 [BPCharts 文件](https://bpbase.github.io/bpcharts/docs/api/theme)，主題設定方式見 [OrbCharts 的主題與色彩](https://orbcharts.org/zh/docs/guides/theming)。原始碼見 [BPCharts 儲存庫](https://github.com/BPbase/bpcharts)。

## 授權

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0) © Blue Planet Inc.
