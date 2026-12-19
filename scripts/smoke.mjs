// With pnpm dev running, exercise both servers using the demo's local Playwright.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' })
const demo = 'http://localhost:3101'
const site = 'http://localhost:3102' + (process.env.BPCHARTS_BASE_PATH || '')
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 860 } })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text().slice(0,200)) })
  page.setDefaultTimeout(15000)
  const button = name => page.getByRole('button', { name, exact: true })
  // 色票頁以 TrendPlot 預覽，線條用 stroke，其他圖形用 fill。
  const color = value => page.locator(`.bp-chart svg [fill="${value}"], .bp-chart svg [stroke="${value}"]`).first().waitFor()
  // 色票頁只在 demo；官網已移除。
  for (const url of [demo]) {
    await page.goto(url, { timeout: 60000 })
    await color('#7EAA81')
    await button('熱詞類別').click()
    await color('#608D8C')
    await button('主題比較').click()
    await color('#AAD0AC')
    await page.locator('.bp-lab input[type=checkbox]').check()
    assert.match(await page.locator('.bp-legend span').first().innerText(), /閱讀/)
    await page.locator('.bp-lab input[type=color]').fill('#123456')
    await color('#123456')
    await button('Canvas').click()
    await page.waitForFunction(() => Array.from(document.querySelectorAll('.bp-chart canvas')).some(c => {
      const ctx = c.getContext('2d')
      if (!ctx || !c.width || !c.height) return false
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] === 18 && pixels[i+1] === 52 && pixels[i+2] === 86 && pixels[i+3] === 255) return true
      }
      return false
    }))
    await button('還原設定').click()
    await color('#DE6868')
    assert.equal(await page.locator('.bp-lab input[type=checkbox]').isChecked(), false)
    await page.setViewportSize({ width: 390, height: 844 })
    await page.locator('.bp-lab summary').last().click()
    await page.waitForTimeout(400)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url + ' overflows')
    await page.setViewportSize({ width: 1280, height: 860 })
    console.log('Verified', url)
  }
  await page.goto(site + '/playground/c02?theme=choose')
  await page.locator('table button').filter({ hasText: /^46$/ }).first().click()
  const input = page.locator('td input').first()
  await input.fill('251')
  await input.press('Enter')
  await button('重新繪圖').click()
  await page.getByText('251', { exact:true }).first().waitFor()
  await page.getByText('Source Code', { exact:true }).first().click()
  await page.waitForFunction(() => document.body.innerText.includes('choose') && document.body.innerText.includes('251'))
  // 官網首頁：只有繁中、logo 連回首頁
  await page.goto(site + '/demo')
  await page.getByRole('link', { name: 'BPCharts 首頁' }).click()
  await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === (process.env.BPCHARTS_BASE_PATH || ''))
  await page.getByRole('heading', { name: 'BPCharts', level: 1 }).waitFor()
  assert.equal(await page.locator('main').getByText('藍星球資訊圖表', { exact: true }).count(), 1)
  assert.deepEqual(errors, [])
  console.log('Verified data editing, redraw, source code and home link')
} finally {
  await browser.close()
}
