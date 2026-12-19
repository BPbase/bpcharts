import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 1120 }, deviceScaleFactor: 1 })
page.setDefaultTimeout(6000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
const wait = (ms) => page.waitForTimeout(ms)
const part = page.locator('[data-part]')
const card = page.locator('article[data-card]')
const field = (name) => page.getByLabel(name, { exact: true })
const trendBox = part.locator('rect[fill^="rgba(255"]')
const base = 'http://localhost:3102' + (process.env.BPCHARTS_BASE_PATH || '') + '/choose/'
const close = (a, b, why) => assert.ok(Math.abs(a - b) < 1.6, why + ' ' + a + ' vs ' + b)
async function open(id, mode) {
  await page.goto((mode === 'SVG' ? base : 'http://localhost:3101/choose/') + id, { timeout: 45000 })
  await part.locator('[data-hit]').first().waitFor({ state: 'attached' })
  await page.getByRole('button', { name: mode, exact: true }).click()
  await card.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await wait(450)
  const box = await part.boundingBox()
  assert.ok(box)
  return box
}
async function bars(mode, id) {
  await open(id, mode)
  const bar = part.locator('[data-hit^="word-0"]').first()
  const before = await bar.boundingBox()
  const tooltip = part.locator('rect[opacity="0.93"]')
  await page.mouse.move(before.x + before.width * 0.28, before.y + 1)
  await tooltip.waitFor()
  const a = await tooltip.boundingBox()
  await page.mouse.move(before.x + before.width * 0.5, before.y + before.height - 1)
  await wait(70)
  const b = await tooltip.boundingBox()
  const after = await bar.boundingBox()
  close(after.height, before.height, 'hover thickness')
  close(after.width, before.width, 'hover width')
  close(b.x - a.x, before.width * 0.22, 'pointer X')
  close(b.y - a.y, before.height - 2, 'pointer Y')
  console.log(mode, id, 'hover height', after.height, 'tooltip delta', b.x - a.x, b.y - a.y)
}
async function trend(mode, id) {
  const { x, y, width } = await open(id, mode)
  const dx = (width - 90) / 6
  close(width, 904, 'chart width')
  const hover = (col, py) => page.mouse.move(x + 50 + dx * col, y + py)
  await hover(2.1, 180)
  await trendBox.waitFor()
  const box = await trendBox.boundingBox()
  const values = await part.innerText()
  for (const v of [
    '2026-12-12',
    '64則',
    '56則',
    '48則',
    '40則',
    ...(id === 's07'
      ? ['情緒監測', '文章總量', '正面', '中立', '負面']
      : ['主題名稱', '旅行', '美食', '音樂', '運動'])
  ])
    assert.ok(values.includes(v), v)
  close(box.x, x + 50 + dx * 2 + 20, 'snapped tip')
  close(box.height, id === 's07' ? 190 : 166, 'tooltip height')
  const guide = part.locator('rect[height="410"][width="1"]')
  close((await guide.boundingBox()).x, x + 50 + dx * 2, 'guide')
  assert.equal(await part.locator('circle[r="4"]').count(), 4)
  assert.equal(await part.locator('path[stroke="#587791"][opacity="0.6"]').count(), 1)
  const tick = part.locator('text').filter({ hasText: /^12-12$/ })
  close((await tick.boundingBox()).y + (await tick.boundingBox()).height / 2, y + 481, 'axis offset')
  await hover(2.3, 224)
  await wait(60)
  const next = await trendBox.boundingBox()
  close(next.x, box.x, 'same date')
  close(next.y, box.y + 44, 'pointer Y')
  await page.evaluate(() => {
    const node = document.querySelector('[data-part] rect[fill^="rgba(255"]')
    window.positions = []
    function frame() {
      window.positions.push(node.isConnected ? node.getBoundingClientRect().left : null)
      if (window.positions.length < 18) requestAnimationFrame(frame)
    }
    frame()
  })
  await hover(3, 224)
  await wait(230)
  const samples = await page.evaluate(() => window.positions)
  const last = await trendBox.boundingBox()
  close(last.x, box.x + dx, 'new date')
  assert.ok(
    samples.some((n) => n > box.x + 1 && n < last.x - 1),
    'animated X ' + JSON.stringify(samples)
  )
  assert.ok(!samples.includes(null), 'tooltip kept mounted')
  await hover(5.95, 220)
  await wait(120)
  assert.ok((await trendBox.boundingBox()).x < x + width - 40 - 100, 'last tooltip flips')
  await page.mouse.move(x + 3, y + 10)
  await trendBox.waitFor({ state: 'detached' })
  await guide.waitFor({ state: 'detached' })
  if (mode === 'SVG') {
    const path = part.locator('path[clip-path][stroke]').first()
    const original = await path.getAttribute('d')
    const node = await path.elementHandle()
    await field('開始時間').selectOption('2')
    await wait(90)
    const mid = await path.getAttribute('d')
    await wait(350)
    const final = await path.getAttribute('d')
    assert.ok(await node.evaluate((el) => el.isConnected))
    assert.equal(original.split('C').length, final.split('C').length)
    assert.ok(mid !== original && mid !== final, 'continuous domain zoom')
    assert.ok(final.startsWith('M-'), 'outside points retained')
    assert.equal(await part.locator('clipPath rect[height="410"]').count(), 2)
  } else {
    await field('開始時間').selectOption('2')
    await wait(410)
    const ink = await part.locator('canvas').evaluateAll((els) =>
      els.map((el) => {
        const ctx = el.getContext('2d')
        return ctx.getImageData(0, 0, 48, 450).data.some((b) => b)
      })
    )
    assert.ok(
      ink.every((v) => !v),
      'canvas clip ' + ink
    )
  }
  await hover(3, 180)
  await page.mouse.wheel(0, -35)
  await wait(410)
  assert.equal(await field('開始時間').inputValue(), '3')
  await page.mouse.down()
  await hover(5.2, 180)
  await page.mouse.up()
  await wait(410)
  const from = Number(await field('開始時間').inputValue())
  assert.ok(from < 3, 'drag plot')
  assert.equal(Number(await field('結束時間').inputValue()) - from, 3)
  const selected = await part.locator('[data-hit=pan]').boundingBox()
  await page.mouse.move(selected.x + selected.width / 2, selected.y + 10)
  await page.mouse.down()
  await page.mouse.move(selected.x + selected.width / 2 + 147, selected.y + 10)
  await page.mouse.up()
  await wait(410)
  assert.equal(Number(await field('開始時間').inputValue()), from + 1)
  console.log(mode, id, 'guide, four series, X tween, Y follow, clipping, zoom and pan passed')
}
try {
  for (const mode of ['SVG', 'Canvas']) {
    for (const id of ['c01', 'c02']) await bars(mode, id)
    for (const id of ['s07', 'c04']) await trend(mode, id)
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(page.url(), errors)
  throw e
} finally {
  await browser.close()
}
