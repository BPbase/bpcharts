import { defineConfig } from 'vite'
export default defineConfig({
  build: {
    emptyOutDir: false,
    lib: { entry: 'src/index.ts', name: 'bpchartsPluginChoose', formats: ['umd'], fileName: () => 'bpcharts-plugin-choose.umd.cjs' },
    rollupOptions: { external: ['@orbcharts/core'], output: { globals: { '@orbcharts/core': 'orbchartsCore' } } }
  }
})
