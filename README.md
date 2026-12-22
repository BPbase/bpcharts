# BPCharts

[官網](https://bpbase.github.io/bpcharts) · [文件](https://bpbase.github.io/bpcharts/docs) · [展示](https://bpbase.github.io/bpcharts/demo) · [遊樂場](https://bpbase.github.io/bpcharts/playground)

BPCharts 是藍星球資訊的共用圖表函式庫，提供排行、趨勢、比較、占比與關聯圖。專案從 [OrbCharts](https://orbcharts.org) 分出，兩者各自維護與發布。

這個目錄可單獨複製、安裝、建置及啟動。使用 Node.js 26 與 pnpm 12.25.1，無需安裝 Vue、啟動產品後端或登入。

## 開始開發

在此目錄執行以下指令。第一次啟動及切換套件版本時先建置所有套件。

```sh
nvm use
pnpm install --frozen-lockfile
pnpm build:packages
pnpm dev
```

| 指令 | 用途 |
|---|---|
| `pnpm dev` | 同時啟動兩站和`@bpcharts/theme-choose`、`@bpcharts/plugin-choose` 的 TypeScript 監看 |
| `pnpm dev:demo` | 單獨啟動 [測試頁](http://localhost:3101/) |
| `pnpm dev:site` | 單獨啟動[官網](http://localhost:3102/) |
| `pnpm watch:theme` | 單站開發時另開終端，將 Theme 變更編譯到 dist/es |
| `pnpm build` | 依序建置套件、demo 和靜態官網，官網產物位於 site/out |
| `pnpm test` | 共用範例契約和所有套件測試，先執行 build:packages |
| `pnpm test:theme` | 只驗證 `choose` 色票與覆寫 |
| `pnpm test:smoke` | 兩站啟動後用本機 Chrome 驗證操作、SVG、Canvas、手機寬度和遊樂場 |
| `pnpm test:choose` | 兩站啟動後驗證排行榜、評價分析、原版對照、互動、匯出與手機版 |
| `pnpm test:details` | 用 SVG 和 Canvas 驗證關聯標示、頻道提示與比例、作者圖例及滑入粗細 |
| `pnpm test:trends` | 驗 C01／C02 的條高、提示框跟隨，以及 S07／C04 的多序列提示、過渡、遮罩和滑桿 |
| `pnpm test:standard` | 兩站啟動後驗證搜尋、比較、Beta、組合頁、遊樂場與匯出 |
| `node scripts/compare-standard.mjs` | 啟動測試頁後，用 Chrome 檢查 24 個案例的斷點並建立本機比對報告 `coverage/standard.html`，可並排或調整疊圖透明度 |
| `pnpm test:visual` | 上游 Playwright 畫面與互動回歸，需要本機 Chrome，會啟動或重用 3101 的 demo |

[ThemeLab](examples/ThemeLab.tsx) 色票頁只在測試頁。官網只提供繁體中文，網址不帶語系。展示頁與[遊樂場](http://localhost:3102/playground/s07)固定使用 [`choose` 主題](docs/zh/api/theme.mdx)。在遊樂場可直接修改資料、Encoding 和 Plugin Params。編輯 Source Code 後按「重新繪圖」即可執行。

靜態部署子路徑可在建置前設 `BPCHARTS_BASE_PATH`，例如 `/bpcharts`。正式站址以 `BPCHARTS_SITE_URL` 指定，包含子路徑，結尾不加斜線。`main` 的官網相關檔案更新時，[`deploy-pages.yml`](.github/workflows/deploy-pages.yml) 會建置並部署到 [GitHub Pages](https://bpbase.github.io/bpcharts)。

## 排行榜與評價分析

| 案例 | 官網 | 測試頁 |
|---|---|---|
| 熱詞排行榜 | [固定](http://localhost:3102/choose/keyword-classic) · [資料](http://localhost:3102/choose/keyword-bubble) | [固定](http://localhost:3101/choose/keyword-classic) · [資料](http://localhost:3101/choose/keyword-bubble) |
| 議題排行榜 | [名次](http://localhost:3102/choose/topic-classic) · [資料](http://localhost:3102/choose/topic-weighted) | [名次](http://localhost:3101/choose/topic-classic) · [資料](http://localhost:3101/choose/topic-weighted) |
| 評價分析 | [文章占比環](http://localhost:3102/choose/progress) · [詞彙排行面板](http://localhost:3102/choose/rank-panel) · [組合](http://localhost:3102/choose/evaluation) | [文章占比環](http://localhost:3101/choose/progress) · [詞彙排行面板](http://localhost:3101/choose/rank-panel) · [組合](http://localhost:3101/choose/evaluation) |

兩站共用 [Gallery](examples/Gallery.tsx) 和[合成資料](examples/rankings.ts)。開啟「原版對照」可核對舊元件在預設資料下的截圖。切換排行榜版本保留同一組輸入，議題可並排比較名次、半徑與面積。評價分析用 `evaluationRecipe` 建立五個獨立實例，父層更新資料、處理點選及合併匯出 PNG。六個單圖案例另可在[遊樂場](http://localhost:3102/playground/topic-weighted)編輯原始資料和參數。

## 搜尋、比較與 Beta

[ChooseLegend](docs/zh/plugins/choose-legend.mdx) 支援以滑鼠、Enter 或空白鍵切換系列。圖表和列表可以共用篩選狀態，詳見[組合與事件](docs/zh/plugins/standard.mdx)。卡片與選單位於 examples，下載的 PNG 會保留圖例。

[官網組合頁](http://localhost:3102/choose/dashboard) · [測試組合頁](http://localhost:3101/choose/dashboard) · [文件](docs/zh/plugins/standard.mdx)

[Dashboard](examples/Dashboard.tsx) 共用[案例參數與合成資料](examples/standard.ts)。切換搜尋 5／10 張、比較 6／8／10 張或 Beta 自訂版，可重排、調整卡片色彩、模擬失敗與下載。每個案例也能在測試站用同名路徑開啟，例如 [S07](http://localhost:3101/choose/s07)。C09 和 C10 可選原版小數樣本比對。

| 編號 | 官網單圖 | Plugin |
|---|---|---|
| S03 | [TOP10 熱詞分析](http://localhost:3102/choose/s03) | `ComparisonPlot` |
| S04 | [熱詞影響力診斷](http://localhost:3102/choose/s04) | `RadialRelationPlot` |
| S06 | [觀點聚類分析](http://localhost:3102/choose/s06) | `RankPanelPlot` |
| S07 | [時間聲量趨勢](http://localhost:3102/choose/s07) | `TrendPlot` |
| S08 | [頻道聲量趨勢](http://localhost:3102/choose/s08) | `DotMatrixPlot` |
| S09 | [頻道聲量比例](http://localhost:3102/choose/s09) | `SharePlot` |
| S10 | [作者分析](http://localhost:3102/choose/s10) | `RankPanelPlot` + `StackedLegend` |
| C01 | [總聲量比較](http://localhost:3102/choose/c01) | `ComparisonPlot` |
| C02 | [評價則數比較](http://localhost:3102/choose/c02) | `ComparisonPlot` |
| C03 | [評價比例比較](http://localhost:3102/choose/c03) | `SharePlot` |
| C04 | [聲量趨勢比較](http://localhost:3102/choose/c04) | `TrendPlot` |
| C05 | [觀點聚類比較](http://localhost:3102/choose/c05) | `RankPanelPlot` |
| C06 | [頻道來源比較](http://localhost:3102/choose/c06) | `RankPanelPlot` |
| C07 | [項目總聲量比較](http://localhost:3102/choose/c07) | `ComparisonPlot` |
| C08 | [項目聲量比例比較](http://localhost:3102/choose/c08) | `ComparisonPlot` |
| C09 | [項目相關性比較](http://localhost:3102/choose/c09) | `DotMatrixPlot` |
| C10 | [項目連結度比較](http://localhost:3102/choose/c10) | `RadialRelationPlot` |
| B01 | [總聲量比較 Beta](http://localhost:3102/choose/b01) | `ComparisonPlot` |
| B02 | [評價則數堆疊 Beta](http://localhost:3102/choose/b02) | `ComparisonPlot` |
| B03 | [評價則數分組 Beta](http://localhost:3102/choose/b03) | `ComparisonPlot` |
| H01 | [熱詞網絡](http://localhost:3102/choose/h01) | `RadialRelationPlot` |

## 模組與來源

- [主題與配色](docs/zh/api/theme.mdx) · [模組實作](packages/@bpcharts/theme-choose/src/index.ts)
- [Plugin 總覽](docs/zh/plugins/choose.mdx) · [模組實作](packages/@bpcharts/plugin-choose/src/index.ts)
- `@bpcharts/theme-choose`、`@bpcharts/plugin-choose` 供工作區使用，輸出 ESM、UMD 和型別。單站開發時另開終端執行 `pnpm --filter @bpcharts/plugin-choose run dev:bp` 監看 Plugin。
- 套件與範例的部分圖示改自 [Lucide](https://lucide.dev)（ISC 授權），聲明見 [THIRD_PARTY_NOTICES.md](packages/@bpcharts/plugin-choose/THIRD_PARTY_NOTICES.md)。

### 與 OrbCharts 的關係

上游 [upstairs0102/orbcharts](https://github.com/upstairs0102/orbcharts) 與 [BPbase/bpcharts](https://github.com/BPbase/bpcharts/tree/909f6bf217fcce066180aeca1d41ea389f027a8e) 的共同起點為 [`909f6bf217fcce066180aeca1d41ea389f027a8e`](https://github.com/upstairs0102/orbcharts/tree/909f6bf217fcce066180aeca1d41ea389f027a8e)。

- 圖表核心與自訂 Plugin 的說明見 [OrbCharts 文件](https://orbcharts.org/zh/docs)。兩站、範例與套件開發環境使用 npm 發布的 `@orbcharts/core@5.2.0`。本地 core 留作原始碼與測試對照，執行 `node scripts/check-core.mjs` 可驗證版本及實體路徑。
- 本專案保留 [Apache 2.0 授權](LICENSE)、[上游 README](README.orbcharts.md)、[歷史設計提案](docs-ai/)、測試及範例。分出前的版本歷史見 [OrbCharts 變更紀錄](CHANGELOG.orbcharts.md)，後續異動見 [BPCharts 變更紀錄](CHANGELOG.md)。
- BPCharts 已啟用官網部署工作流程。從上游保留的 CI 與發布工作流程仍在 `.github/workflows-disabled`，尚未啟用。
