import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/index.ts', name: 'bpchartsThemeChoose', formats: ['umd'], fileName: () => 'bpcharts-theme-choose.umd.cjs' }
  }
})
