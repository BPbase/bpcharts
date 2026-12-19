import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as core from '@orbcharts/core'
import * as theme from '@bpcharts/theme-choose'
import * as plugin from '@bpcharts/plugin-choose'
import * as esm from 'bpcharts'

const expected = { ...core, ...theme, ...plugin }

test('ESM 完整轉出 core、theme-choose 與 plugin-choose', () => {
  assert.equal(Object.keys(expected).length, Object.keys(core).length + Object.keys(theme).length + Object.keys(plugin).length, '三個模組的匯出名稱不可重複')
  assert.deepEqual({ ...esm }, expected)
})

test('UMD 自帶依賴且匯出名稱與 ESM 相同', () => {
  const umd = createRequire(import.meta.url)('bpcharts')
  assert.deepEqual(Object.keys(umd).sort(), Object.keys(expected).sort())
  assert.equal(typeof umd.OrbCharts, 'function')
  assert.deepEqual(Object.keys(umd.choosePalettes), Object.keys(theme.choosePalettes))
})

test('瀏覽器用 UMD 與 require 入口內容相同', () => {
  const dist = new URL('../dist/', import.meta.url)
  assert.equal(readFileSync(new URL('bpcharts.umd.js', dist), 'utf8'), readFileSync(new URL('bpcharts.umd.cjs', dist), 'utf8'))
})
