import { createRequire } from 'node:module'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1280, height: 1200 }, locale: 'zh-TW' })
const errors = []
page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
page.setDefaultTimeout(8000)
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 180))
})
const dir = 'coverage/phase5'
await mkdir(dir, { recursive: true })
const wait = (ms = 550) => page.waitForTimeout(ms)
const base = 'http://localhost:3102' + (process.env.BPCHARTS_BASE_PATH || '')
const demo = 'http://localhost:3101'
const ids = 'a01 a02 m01 d01 d02 w01 w02 w03 w04'.split(' ')
const routes = ['quick-search', 'topics', 'amnet-brand', 'npm-campaign']
const field = (label) => page.getByLabel(label, { exact: true }).first()
const choose = (label, value) => field(label).selectOption(value)
const el = (selector) => page.locator(selector).first()
const part = page.locator('[data-part]')
const card = el('.bp5-card')
const widget = el('[data-widget]')
async function open(host, id) {
  console.log(host, id)
  await page.goto(host + '/choose/' + id, { timeout: 60000 })
  await el('[data-part] svg').waitFor({ state: 'attached' })
  await wait(id.endsWith('01') ? 1300 : 600)
}
const hits = () => page.locator('.bp5-stack [data-hit]').count()
async function capture(id) {
  const code = id.toUpperCase()
  const original = await readFile('examples/reference/' + code + '.png')
  const plot =
    id === 'a01'
      ? part.first()
      : id === 'a02'
        ? el('.bp5-reply')
        : id === 'm01'
          ? el('.bp5-row')
          : id.startsWith('w')
            ? widget
            : card
  const after = await plot.screenshot({ path: dir + '/' + code + '.png' })
  return (
    '<h2>' +
    code +
    '</h2><label><input type=checkbox onchange="this.parentNode.nextSibling.classList.toggle(\'overlay\',this.checked)"> 疊圖（原版 50%，頂端置中）</label><section>' +
    [original, after].map((buf) => '<img src="data:image/png;base64,' + buf.toString('base64') + '">').join('') +
    '</section>'
  )
}
try {
  let html =
    '<!DOCTYPE html><meta charset="utf-8"><title>BPCharts · Phase 5</title><style>body{font:14px system-ui;color:#364859}section{display:grid;grid-template-columns:1fr 1fr;gap:18px}img{max-width:100%;margin:0 auto}section.overlay{grid-template-columns:1fr}.overlay img{grid-area:1/1}.overlay img:last-child{opacity:.5}</style><h1>蛛思原版 ／ BPCharts</h1><p>合成資料。不同尺寸的容器依欄寬縮放。原 M01 是 Element UI 的局部截圖。</p>'
  for (const id of ids) {
    await open(base, id)
    if (!id.startsWith('w')) {
      await card.evaluate((n) => (n.style.width = '1030px'))
      await wait(500)
    }
    console.log(
      'hits',
      await hits(),
      'icons',
      await card.locator('image').count(),
      'w/h',
      await card.evaluate((n) => [n.offsetWidth, n.offsetHeight])
    )
    html += await capture(id)
    if (id === 'w04') assert.equal(await widget.locator('image').count(), 11)
    if (id === 'w03') assert.equal(await part.count(), 5)
    if (id === 'a02') assert.equal(await part.locator('image').count(), 1)
    if (id === 'm01') assert.equal(await part.count(), 3)
    if (id === 'w02' || id === 'w04') {
      const [dl] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: '下載圖層' }).click()
      ])
      assert.ok((await readFile(await dl.path())).length > 1000)
    }
    assert.ok(await hits(), id + ' SVG')
    assert.deepEqual(errors, [])
  }
  await writeFile('coverage/phase5.html', html)
  for (const id of ids) {
    await open(demo, id)
    await choose('繪製', 'canvas')
    await card.locator('canvas').first().waitFor({ state: 'attached' })
    await wait()
    assert.ok(await hits(), id + ' canvas')
    if (id === 'a01' || id === 'd01') {
      await page.getByRole('button', { name: '分類', exact: true }).click()
      await wait()
      assert.equal(await part.locator('[data-hit]').count(), 10)
    }
    if (id === 'w02') {
      for (const type of ['rose', 'treemap', 'donut']) {
        await choose('圖型', type)
        await wait()
        assert.equal(await hits(), 6)
        assert.ok((await widget.locator('image').count()) >= 6)
      }
    }
    if (id === 'w03') {
      await widget.getByRole('button', { name: '新聞' }).click()
      await wait()
      assert.match(await widget.innerText(), /620|619/)
      assert.match(await el('.bp-event').innerText(), /onBottomMenuSelect.*news/)
    }
    if (id === 'w01') {
      await widget.locator('.bp-filters button').nth(1).click()
      await wait()
      assert.equal(await hits(), 10)
      assert.match(await part.textContent(), /25[.]4%/)
      assert.match(await part.textContent(), /相關度/)
    }
    if (id === 'm01') {
      await choose('身分', 'personal')
      assert.equal(await part.count(), 2)
      await field('上限').fill('0')
      await wait()
      assert.match(await card.textContent(), /37 \/ 0/)
    }
    if (id === 'd02') {
      const box = await part.boundingBox()
      await page.mouse.move(box.x + box.width * 0.5, box.y + 110)
      await page.mouse.wheel(0, -47)
      await wait()
      assert.notEqual(await field('起日').inputValue(), '2026-12-10')
      await field('起日').fill('2026-12-14')
      await wait()
      assert.equal(await field('起日').inputValue(), '2026-12-14')
      assert.equal(await card.locator('[data-hit*="2026-12"]').count(), 12)
    }
    for (const state of ['update', 'single', 'zero', 'empty', 'normal']) {
      await choose('情境', state)
      await wait(360)
      if (id === 'a02' && state === 'empty') {
        assert.equal(await part.count(), 0)
        continue
      }
      assert.doesNotMatch(await card.evaluate((n) => n.innerHTML), /NaN|Infinity/)
    }
    await page.setViewportSize({ width: 390, height: 900 })
    await wait()
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      id + ' mobile overflow'
    )
    await page.setViewportSize({ width: 1280, height: 1200 })
  }
  await open(base, 'article')
  await choose('文章來源', 'facebook')
  assert.equal(await page.locator('[data-use=A01]').count(), 0)
  assert.equal(await page.locator('[data-use=A02]').count(), 1)
  await field('有留言').uncheck()
  assert.equal(await part.count(), 0)
  await field('有留言').check()
  await field('有情緒統計').uncheck()
  assert.equal(await part.count(), 0)
  await field('有情緒統計').check()
  await choose('整體情緒', '')
  assert.equal(await part.count(), 0)
  await choose('整體情緒', 'positive')
  await choose('情境', 'zero')
  assert.equal(await part.count(), 1)
  await wait()
  assert.equal(await part.locator('image').count(), 1)
  assert.equal(await part.locator('[data-hit]').count(), 0)
  await open(base, 'lab')
  assert.equal(await page.locator('[data-widget]').count(), 4)
  await page.getByLabel('模擬正式環境').check()
  assert.deepEqual(await page.locator('[data-widget]').evaluateAll((els) => els.map((el) => el.dataset.widget)), [
    'W01',
    'W03'
  ])
  // 官網遊樂場移除圖型重複的 A01、D01、M01、W01、W03
  for (const id of ids.filter((id) => !['a01', 'd01', 'm01', 'w01', 'w03'].includes(id))) {
    console.log('playground', id)
    await page.goto(base + '/playground/' + id + '?theme=choose', { timeout: 50000 })
    await el('[data-hit]').waitFor({ state: 'attached' })
  }
  for (const route of routes) {
    await page.goto(demo + '/demo/' + route, { timeout: 60000 })
    await el('[data-part] svg').waitFor({ state: 'attached' })
    assert.deepEqual(
      await page.locator('[data-use]').evaluateAll((els) => els.map((n) => n.dataset.use)),
      route === 'npm-campaign' ? ['S07', 'S09'] : route === 'amnet-brand' ? ['S07', 'D02'] : ['D01', 'S07', 'D02']
    )
  }
  for (const width of [767, 768, 1023, 1024, 1320]) {
    await page.setViewportSize({ width, height: 940 })
    await wait(300)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Demo layout ' + width
    )
  }
  await page.setViewportSize({ width: 1280, height: 1200 })
  const urls = ['keyword-influence', 'fb-social-reaction', 'media-emotion', 'fanpage-social-reaction']
  for (const [i, path] of urls.entries()) {
    const code = 'W0' + (i + 1)
    for (const host of [demo, base]) {
      await page.goto(
        host + '/widget/' + path + '.html?token=placeholder&keyword=測試&size=s&type=rose&origin=news',
        { timeout: 40000 }
      )
      await widget.locator('svg').first().waitFor({ state: 'attached' })
      assert.equal(await widget.getAttribute('data-widget'), code)
      assert.equal(await widget.getAttribute('data-size'), 's')
      assert.ok(!page.url().includes('token'))
      if (i === 1) assert.equal(await field('圖型').inputValue(), 'rose')
    }
    await open(base, code.toLowerCase())
    await el('.bp5-frame summary').click()
    const iframe = el('iframe[title="' + code + '"]')
    for (const size of ['s', 'l', 'm']) {
      await choose('尺寸', size)
      await iframe.scrollIntoViewIfNeeded()
      const child = page.frameLocator('iframe[title="' + code + '"]')
      const item = child.locator('[data-widget][data-size="' + size + '"]')
      await item.locator('svg').first().waitFor({ state: 'attached' })
      await wait()
      const actual = await item.evaluate((el) => [el.scrollWidth, el.offsetHeight])
      const expected = await iframe.evaluate((el) => [el.clientWidth, el.clientHeight])
      console.log(code, size, actual, expected)
      assert.ok(actual[0] <= expected[0] + 1 && actual[1] <= expected[1], code + size + ' overflow')
      if (code === 'W03' && size === 'm') {
        await item.getByRole('button', { name: '新聞' }).click()
        await wait()
        assert.match(await el('.bp-event').innerText(), /onBottomMenuSelect.*news/)
      }
    }
  }
  assert.deepEqual(errors, [])
  console.log('All application checks passed')
} finally {
  await browser.close()
}
