import { defineConfig } from 'vite'

// ES 版由 tsc 產生（dist/es），依賴保留為 import，交給使用者的 bundler 去重與 tree-shaking。
// UMD 版為單一檔案並自帶所有依賴（core、d3、rxjs 與 @bpcharts 套件），供 CDN 的 <script> 使用：
// - bpcharts.umd.cjs：Node 的 require 入口（套件為 "type": "module"）
// - bpcharts.umd.js：同內容，供 unpkg、jsdelivr 以 .js 提供給瀏覽器
const browserCopy = () => ({
  name: 'umd-browser-copy',
  generateBundle (_options, bundle) {
    const chunk = bundle['bpcharts.umd.cjs']
    if (chunk?.type === 'chunk') this.emitFile({ type: 'asset', fileName: 'bpcharts.umd.js', source: chunk.code })
  }
})

export default defineConfig({
  plugins: [browserCopy()],
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/index.ts', name: 'bpcharts', formats: ['umd'], fileName: () => 'bpcharts.umd.cjs' }
  }
})
