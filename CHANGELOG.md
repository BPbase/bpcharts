# Changelog

本檔案記錄 BPCharts 套件（`@bpcharts/theme-choose`、`@bpcharts/plugin-choose`）各版本對使用者有影響的變更。
分支前 OrbCharts 的歷史見 [CHANGELOG.orbcharts.md](CHANGELOG.orbcharts.md)。

格式參考 [Keep a Changelog](https://keepachangelog.com/zh-TW/1.1.0/)，版號遵循 [Semantic Versioning](https://semver.org/lang/zh-TW/)。
主版號與 `@orbcharts/core` 對齊，兩個套件同步發布相同版號。日期為台灣時間（UTC+8）。

分類：`Added` 新增、`Changed` 變更、`Deprecated` 不建議使用、`Removed` 移除、`Fixed` 修正、`Security` 安全性。

## [Unreleased]

## [5.0.0] - 2026-12-20

首次發布。需要 `@orbcharts/core` ^5.2.0。

### Added

- `bpcharts` 整合套件：轉出 `@orbcharts/core`、`@bpcharts/theme-choose` 與 `@bpcharts/plugin-choose` 的所有匯出，安裝一個套件即可使用；另提供自帶依賴的 UMD 檔（`dist/bpcharts.umd.js`），可由 unpkg、jsDelivr 以 `<script>` 載入，全域變數為 `bpcharts`。
- `@bpcharts/theme-choose`：蛛思主題 `choose`、完整色票 `choosePalettes`、語意色組 `choosePresets`，以及配色工具 `topicColors`、`chooseEncoding`、`keywordRole`。所有匯出經深層凍結，可用覆寫參數調整顏色。
- `@bpcharts/plugin-choose` 圖表 Plugin：
  - `RankBubblePlot`：熱詞排行泡泡，提供固定版位（`keywordClassic`）與資料映射（`keywordBubble`）兩種預設，資料映射版使用可拖曳的力導向排版。
  - `RankBadgePlot`：議題排行徽章，提供名次分級（`topicClassic`）與資料映射（`topicWeighted`）兩種預設。
  - `ProgressPlot`：占比進度環。
  - `RankPanelPlot`：摘要排行卡、條形面板、分面比較與觀點比較，含桌面、平板與手機排版及圖高計算函式。
  - `ComparisonPlot`：條形、堆疊、分組與百分比比較，含刻度軸與圖示版本。
  - `SharePlot`：主副環、環圖小倍數、迷你環圖與圖示環圖。
  - `TrendPlot`：聲量趨勢折線與面積圖，含多序列提示、指引線、時間縮圖、滾輪縮放與平移，可選日曆刻度、峰值標示與未完整日期標示。
  - `DotMatrixPlot`：點陣熱度、比較與排名。
  - `RadialRelationPlot`：放射關聯、雷達與中心網絡圖，關聯資料使用 core 的 graph 模型。
- `@bpcharts/plugin-choose` 控制元件：可鍵盤操作與整組篩選的 `ChooseLegend`、`ChooseTooltip`、`StackedLegend` 與時間區間 `TimeWindow`。
- 資料一律以 Encoding 讀取平面欄位；三種情緒以 core 的 `value.fold` 展開，可用 `emotionEncoding()` 產生，並以 `emotionNames` 對應情緒名稱。
- 資料圖層同時提供 SVG 與 Canvas，以 `graphicRenderer` 切換。更新資料時圖形從目前位置接續動畫。
- 評價分析組合 `evaluationRecipe`：以五個獨立圖表呈現情緒占比與正負詞彙排行。
- 各 Plugin 提供參數型別、預設值與檢查。圖示以內嵌 SVG 繪製，不依賴宿主字型，宿主可直接把圖表匯出為 PNG。
- 圖示：心情反應為自繪圖示；星等、頻道、皇冠、作者與熱詞角色圖示改自 [Lucide](https://lucide.dev)（ISC 授權，聲明見 `@bpcharts/plugin-choose` 的 `THIRD_PARTY_NOTICES.md`）。頻道以通用圖示表示，不使用平台標誌。`chooseIcons` 匯出各圖示的 SVG data URI；`roleIcons` 匯出熱詞角色的 24 × 24 線條路徑，請以描邊繪製。

[Unreleased]: https://github.com/BPbase/bpcharts/compare/v5.0.0...HEAD
[5.0.0]: https://github.com/BPbase/bpcharts/releases/tag/v5.0.0
