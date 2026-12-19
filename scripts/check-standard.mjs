import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const ids = 's03 c01 c02 c07 c08 b01 b02 b03 s06 s10 c05 c06 s09 c03 s07 c04 s08 c09 s04 c10 h01'.split(' ')
const browser = await chromium.launch({ channel: 'chrome' })
const demo = 'http://localhost:3101/choose/'
const base = 'http://localhost:3102' + (process.env.BPCHARTS_BASE_PATH || '') + '/'
const site = base + 'choose/'
const page = await browser.newPage({ viewport: { width: 1280, height: 940 } })
page.setDefaultTimeout(8000)
const wait = (ms) => page.waitForTimeout(ms)
const button = (name) => page.getByRole('button', { name, exact: true })
const field = (name) => page.getByLabel(name, { exact: true })
const hits = page.locator('[data-part] [data-hit]')
const errors = []
page.on('pageerror', (e) => errors.push(page.url() + ' ' + e.message.slice(0, 230)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(page.url() + ' ' + m.text().slice(0, 250))
})
const go = async (url, selector = '[data-part] [data-hit]') => {
  const response = await page.goto(url, { timeout: 60000 })
  assert.equal(response.status(), 200, url)
  await page.locator(selector).first().waitFor({ state: 'attached', timeout: 20000 })
}
const check = async (id) => {
  const bad = await page
    .locator('[data-part]')
    .evaluateAll((els) => els.some((el) => /(NaN|Infinity)/.test(el.innerHTML)))
  assert.ok(!bad, id + ' non-finite geometry')
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), id + ' overflow')
}
const scenario = async (v) => {
  await field('資料情境').selectOption(v)
  await wait(410)
}
async function exportChart(name) {
  const [down] = await Promise.all([page.waitForEvent('download', { timeout: 25000 }), button(name).click()])
  const chunks = []
  for await (const chunk of await down.createReadStream()) chunks.push(chunk)
  const file = Buffer.concat(chunks)
  assert.equal(file.toString('ascii', 1, 4), 'PNG')
  assert.ok(file.length > 6000)
  console.log(down.suggestedFilename(), file.readUInt32BE(16), file.readUInt32BE(20))
}
async function allPages() {
  for (const [origin, mode] of [
    [demo, 'SVG'],
    [site, 'Canvas']
  ]) {
    for (const id of ids) {
      await go(origin + id)
      await button(mode).click()
      await wait(440)
      await check(id)
      if (mode === 'Canvas') assert.ok(await page.locator('article canvas').count(), id)
      await field('原版對照').check()
      await page.waitForFunction(() => document.querySelector('figure img')?.naturalWidth > 0)
      await hits.first().press('Enter')
      await page.locator('.bp-event').filter({ hasText: id.toUpperCase() }).waitFor()
      await scenario('update')
      await check(id)
      await scenario('zero')
      await check(id)
      await scenario('empty')
      assert.ok((await page.locator('[data-part]').textContent()).includes('沒有搜尋結果'), id + ' empty')
      console.log('OK', id, mode)
    }
  }
  await page.setViewportSize({ width: 390, height: 844 })
  for (const id of [...ids, 'dashboard']) {
    await go(site + id)
    await wait(280)
    await check(id)
  }
  await page.setViewportSize({ width: 1280, height: 940 })
  console.log('mobile passed')
  // 官網遊樂場的趨勢圖只留 S07
  for (const id of ids.filter((id) => id !== 'c04')) {
    await go(base + 'playground/' + id + '?theme=choose', '[data-hit]')
  }
  console.log('playgrounds passed')
}
async function controls() {
  for (const mode of ['SVG', 'Canvas']) {
    const open = async (id) => {
      await go(site + id)
      await button(mode).click()
      await wait(470)
    }
    await open('c01')
    const bar = page.locator('[data-hit=word-0]').first()
    const start = await bar.boundingBox()
    await field('排序').selectOption('asc')
    await wait(100)
    const mid = await bar.boundingBox()
    await wait(300)
    const end = await bar.boundingBox()
    assert.ok(mid.y > start.y && mid.y < end.y, 'continuous sorting')
    assert.ok(mid.width >= start.width - 1)
    await page.mouse.click(end.x + end.width * 0.4, end.y + end.height / 2)
    await page.locator('.bp-event').filter({ hasText: '旅行' }).waitFor()
    await field('資料情境').selectOption('zero')
    await wait(80)
    const collapsing = await bar.boundingBox()
    assert.ok(collapsing.width < end.width && collapsing.width > 0, 'animates to zero')
    await field('資料情境').selectOption('normal')
    await wait(420)
    assert.ok(Math.abs((await bar.boundingBox()).width - end.width) < 1, 'retarget from a live frame')
    await open('c08')
    const food = page.locator('[data-legend] [data-hit="legend:美食"]')
    assert.equal(await food.getAttribute('aria-pressed'), 'true')
    await food.click()
    await wait(380)
    assert.equal(await hits.count(), 8)
    assert.equal(await page.locator('article text').filter({ hasText: '55%' }).count(), 4)
    await page.locator('[data-hit="旅行-word-2"]').first().press('Enter')
    const detail = JSON.parse(await page.locator('.bp-spec pre').textContent())
    assert.equal(detail.topic, '旅行')
    assert.equal(detail.item, '音樂')
    assert.equal(await food.getAttribute('aria-pressed'), 'false')
    await food.press('Space')
    await wait(380)
    assert.equal(await hits.count(), 12)
    assert.equal(await food.getAttribute('aria-pressed'), 'true')
    await open('c09')
    await food.press('Enter')
    await wait(400)
    assert.equal(await food.getAttribute('aria-pressed'), 'false')
    // The legacy summary uses all topics, even when the winning dot is hidden.
    await page.locator('[data-hit^="best:"]').first().press('Enter')
    const relation = JSON.parse(await page.locator('.bp-spec pre').textContent())
    assert.equal(relation.item, '旅行')
    assert.equal(relation.topic, '美食')
    assert.equal(relation.percent, 60)
    await scenario('legacy')
    assert.equal(await page.locator('[data-hit^="best:"]').count(), 0)
    assert.equal(await page.locator('article text').filter({ hasText: /^無$/ }).count(), 4)
    await open('c10')
    // C10 與 C09 共用資料，項目以 series 為 id，「美食」項目的清單列也以 :美食 結尾，排除 side: 列。
    const radarFood = page.locator('[data-part] [data-hit$=":美食"]:not([data-hit^="side:"])')
    const radarTravel = page.locator('[data-part] [data-hit$=":旅行"]:not([data-hit^="side:"])')
    assert.equal(await radarFood.count(), 4)
    await food.click()
    await wait(380)
    assert.equal(await radarFood.count(), 0)
    assert.equal(await radarTravel.count(), 4)
    assert.equal(await page.locator('[data-hit^="side:"]').count(), 4)
    await radarTravel.first().press('Enter')
    const point = JSON.parse(await page.locator('.bp-spec pre').textContent())
    assert.equal(point.topic, '旅行')
    assert.equal(point.percent, 30)
    await food.click()
    await scenario('legacy')
    if (mode === 'SVG') {
      // The last item's second topic is drawn on top in the original, including when dots overlap.
      assert.match(
        await page.locator('[data-part] circle[data-hit*=":"]').last().getAttribute('data-hit'),
        /:美食$/
      )
      // Values below one percent still have one 16px winner per item.
      assert.equal(await page.locator('[data-part] circle[data-hit][r="8"]').count(), 4)
      assert.equal(await page.locator('[data-part] circle[data-hit][r="4"]').count(), 4)
    }
    await open('s06')
    await page.locator('[data-hit=more]').click()
    await wait(410)
    assert.equal(await hits.count(), 11)
    await hits.first().press('Enter')
    assert.match(await page.locator('.bp-spec pre').textContent(), /cluster-0/)
    await open('b01')
    await field('Beta 圖型').selectOption('B02')
    await wait(390)
    assert.equal(await hits.count(), 16)
    assert.equal(await page.locator('article').first().getAttribute('data-card'), 'B02')
    for (const title of ['正面', '中立', '負面'])
      await page.locator('[data-legend]').getByRole('button', { name: title, exact: true }).click()
    await wait(350)
    assert.equal(await hits.count(), 0)
    const groups = page.locator('[data-legend] [data-hit="legend-group"]')
    assert.equal(await groups.count(), 2)
    assert.equal(await groups.nth(1).getAttribute('aria-pressed'), 'false')
    await groups.nth(1).press('Enter')
    await wait(380)
    assert.equal(await hits.count(), 16)
    await groups.first().click()
    await wait(380)
    assert.equal(await hits.count(), 0)
    assert.equal(await groups.nth(1).getAttribute('aria-pressed'), 'true')
    await groups.first().press('Space')
    await wait(380)
    assert.equal(await hits.count(), 16)
    await exportChart('B02 下載 PNG')
    await open('s04')
    // Canvas uses the core pointer dispatcher. Its keyboard proxy is intentionally non-interactive for the mouse.
    const node = await page.locator('[data-hit=word-0]').first().boundingBox()
    await page.mouse.move(node.x + node.width / 2, node.y + node.height / 2)
    await page.locator('article text').filter({ hasText: '→ 12%' }).first().waitFor()
    await page.getByRole('group', { name: '熱詞分類' }).getByRole('button', { name: '人物' }).click()
    await wait(420)
    assert.equal(await hits.count(), 10)
    await open('s09')
    const arc = page.locator('[data-hit=word-0]').first()
    const b = await arc.boundingBox()
    await page.mouse.move(b.x + 7, b.y + 10)
    await wait(160)
    await page.locator('[data-hit="rank:word-0"]').hover()
    await page
      .locator('article text')
      .filter({ hasText: /100 則/ })
      .first()
      .waitFor()
    await open('s07')
    await scenario('cross')
    await button('切換列表').click()
    assert.match(await page.locator('table').innerText(), /2027-01/)
    assert.match(await page.locator('table').innerText(), /—/)
    const tableKey = page.locator('[data-legend] [data-hit="legend:positive"]')
    await tableKey.click()
    assert.equal(await page.locator('table th').count(), 4)
    await tableKey.press('Enter')
    await page.locator('table th').nth(4).waitFor()
    await exportChart('S07 下載 PNG')
    await button('切換圖表').click()
    await wait(450)
    await page.locator('[data-hit="legend:positive"]').click()
    await wait(400)
    assert.equal(await hits.count(), 43) // 36 points, 4 legend entries, 2 handles and a draggable selection
    assert.equal(await page.locator('[data-hit=pan]').count(), 1)
    assert.equal(await page.locator('[data-hit^="["]').count(), 36)
    const startBox = await page.locator('[data-hit=start]').boundingBox()
    const endBox = await page.locator('[data-hit=end]').boundingBox()
    await page.locator('[data-hit=start]').hover()
    const now = await page.locator('[data-hit=start]').boundingBox()
    await page.mouse.down()
    await page.mouse.move(now.x + (endBox.x - startBox.x) * 0.45, now.y + 10, { steps: 6 })
    await page.mouse.up()
    await wait(500)
    assert.ok(Number(await field('開始時間').inputValue()) > 0, 'window drag')
    await field('時間粒度').selectOption('quarter')
    await wait(450)
    assert.equal(await field('開始時間').locator('option').count(), 2)
    await exportChart('S07 下載 PNG')
    await open('s08')
    await scenario('cross')
    await field('時間粒度').selectOption('month')
    await wait(350)
    await field('日曆區間').selectOption('2027')
    await wait(380)
    assert.ok((await hits.count()) > 10)
    await open('c10')
    await page.locator('[data-hit="side:旅行"]').hover()
    await wait(200)
    await page.locator('article text').filter({ hasText: '30%' }).first().waitFor()
    console.log(mode, 'standard controls passed')
  }
  await go(demo + 'dashboard')
  for (const [layout, count] of [
    ['search5', 5],
    ['search10', 10],
    ['compare6', 6],
    ['compare8', 8],
    ['compare10', 10],
    ['beta', 10]
  ]) {
    await field('版面').selectOption(layout)
    await wait(480)
    assert.equal(await page.locator('[data-card]').count(), count)
    assert.equal(await page.locator('[data-card]:has([data-hit])').count(), count)
    await check(layout)
  }
  await button('B03 上移').click()
  assert.equal(await page.locator('article').first().getAttribute('data-card'), 'B03')
  await field('B03 重點色').fill('#176b5d')
  assert.equal(
    await page.locator('[data-card=B03]').evaluate((el) => el.style.getPropertyValue('--bp-accent').trim()),
    '#176b5d'
  )
  await field('模擬失敗').selectOption('C03')
  assert.equal(await page.locator('[data-card]:has([data-hit])').count(), 9)
  await button('重試').click()
  await page.locator('[data-card=C03] [data-hit]').first().waitFor()
  await scenario('uneven')
  await check('unequal rows')
  await scenario('empty')
  assert.equal(await page.locator('[data-hit]').count(), 0)
  await scenario('normal')
  await field('版面').selectOption('compare6')
  await wait(750)
  await exportChart('整組下載 PNG')
  console.log('dashboards passed')
}
try {
  if (process.argv[2] !== 'controls') await allPages()
  if (process.argv[2] !== 'pages') await controls()
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(page.url(), errors.slice(0, 5))
  throw e
} finally {
  await browser.close()
}
