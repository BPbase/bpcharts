# site

BPCharts 官網（Next.js static export），部署於 GitHub Pages：<https://bpbase.github.io/bpcharts>。

內容包含首頁、文件（docs）、展示（demo）、遊樂場（playground）與蛛思原版對照頁（choose），只提供繁體中文，網址不帶語系。

展示頁與遊樂場固定使用 `@bpcharts/theme-choose` 的 `choose`，舊網址的 `theme`、`mode` 參數會被忽略。配色方式與套件的主題相容性見[主題文件](../docs/zh/api/theme.mdx)。

## 環境需求

- Node.js：版本見根目錄 `.nvmrc`
- pnpm 12

## 開始使用

site 透過 pnpm workspace 引用 `packages/` 底下的套件，讀取的是各套件 build 後的 `dist/`，所以要先 build 套件再啟動。以下指令都在 repo 根目錄執行：

```bash
pnpm install --frozen-lockfile
pnpm build:packages
pnpm dev:site
```

開啟 <http://localhost:3102/>。本機開發不加子路徑。

## Build

```bash
BPCHARTS_BASE_PATH=/bpcharts BPCHARTS_SITE_URL=https://bpbase.github.io/bpcharts pnpm --filter site... build
```

`site...` 會連同 site 依賴的 workspace 套件一起 build。輸出在 `out/`，是可直接部署的靜態檔案。

| 環境變數 | 用途 |
| --- | --- |
| `BPCHARTS_BASE_PATH` | 部署的子路徑，GitHub Pages 為 `/bpcharts`；未設定時為根路徑 |
| `BPCHARTS_SITE_URL` | 正式站址，含子路徑、結尾不加斜線，用於 canonical、Open Graph 與 sitemap |

## 部署

push 到 `main`，且 `site/`、`docs/`、`examples/`、`packages/@bpcharts/` 等路徑有變動時，`.github/workflows/deploy-pages.yml` 會自動 build 並部署到 GitHub Pages，也可在 Actions 頁手動執行。儲存庫的 Pages 來源須設為 GitHub Actions。

## 目錄結構

| 路徑 | 內容 |
| --- | --- |
| `app/` | 頁面：首頁、`docs`、`demo`、`playground`、`choose` |
| `components/` | React 元件（`home`、`docs`、`examples`、`playground`、`layout`、`ui`） |
| `lib/docs.ts` | 讀取 repo 根目錄 `docs/zh` 的 MDX 文件，產生文件頁面與側欄 |
| `lib/examples/` | 範例圖表的設定（`registry.ts`）與範例資料（`data/`），展示頁與遊樂場共用 |
| `lib/playground/` | 遊樂場的沙盒執行、參數提示與物件樹工具 |
| `messages/zh.json` | 介面文字 |

文件內容不在 site 裡，而是在 repo 根目錄的 `docs/zh`。修改文件時直接編輯那裡的 `.mdx` 檔即可。
