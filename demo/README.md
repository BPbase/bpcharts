# BPCharts 測試頁

這個 Next.js 專案供本機開發與視覺回歸測試使用，包含蛛思圖表與從 [OrbCharts](https://orbcharts.org) 保留的範例。上游原始碼見 [upstairs0102/orbcharts](https://github.com/upstairs0102/orbcharts)。

## 開始使用

使用根目錄 `.nvmrc` 指定的 Node.js 版本與 pnpm 12，在 repo 根目錄執行以下指令。

```bash
pnpm install --frozen-lockfile
pnpm build:packages
pnpm dev:demo
```

開啟 <http://localhost:3101/>。測試頁使用 npm 發布的 `@orbcharts/core`。`demo/tsconfig.json` 另將 `@orbcharts/plugin-basic` 指向工作區原始碼，方便調整上游範例。

## 頁面

| 路徑 | 內容 |
| --- | --- |
| `/`、`/choose` | 蛛思色票與範例導覽 |
| `/choose/[example]`、`/demo/[example]` | 蛛思圖表與應用案例，例如 [S07](http://localhost:3101/choose/s07) |
| [PartitionPlotOrb](http://localhost:3101/PartitionPlotOrb) | OrbCharts 分群泡泡、水球與泡泡標籤雲 |
| [RacingPlot](http://localhost:3101/RacingPlot) | OrbCharts 競速圖 |
| `/visual` | Playwright 視覺回歸測試，案例見 [cases.ts](visual-tests/cases.ts) |
