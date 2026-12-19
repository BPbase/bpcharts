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
const center = async (target) => {
  const b = await target.boundingBox()
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2)
}
async function influenceScale() {
  const ticks = await part.evaluate((plot) => {
    const box = plot.getBoundingClientRect()
    const radius = Math.min(box.width * 0.396, box.height * 0.344, 189)
    const nodes = [...plot.querySelectorAll('circle[data-hit]')].map((node) => node.getBoundingClientRect())
    return [...plot.querySelectorAll('text')]
      .filter((node) => /^(高|中|低|相關度)$/.test(node.textContent))
      .map((node) => {
        const bounds = node.getBoundingClientRect()
        const dx = bounds.left + bounds.width / 2 - box.left - box.width / 2
        const dy = bounds.top + bounds.height / 2 - box.top - box.height / 2
        const clear = nodes.every((bubble) => {
          const r = bubble.width / 2
          const x = Math.max(0, bubble.left + r - bounds.right, bounds.left - bubble.right + r)
          const y = Math.max(0, bubble.top + r - bounds.bottom, bounds.top - bubble.bottom + r)
          return Math.hypot(x, y) > r
        })
        return { label: node.textContent, ratio: Math.hypot(dx, dy) / radius, angle: Math.atan2(dy, dx), clear }
      })
  })
  assert.deepEqual(
    ticks.map((tick) => tick.label),
    ['高', '中', '低', '相關度']
  )
  // Each tick belongs to a different band along the lower-right spoke.
  const ranges = [
    [0.2, 0.6],
    [0.62, 0.8],
    [0.81, 1],
    [1, 1.25]
  ]
  ticks.forEach(({ label, ratio, angle, clear }, i) => {
    assert.ok(ratio > ranges[i][0] && ratio < ranges[i][1], label + ' radius ' + ratio)
    assert.ok(Math.abs(angle - Math.PI * 0.3) < 0.18, label + ' spoke')
    assert.ok(clear, label + ' overlaps a bubble')
  })
}
async function influence(mode) {
  await open('s04', mode)
  await influenceScale()
  const viewport = page.viewportSize()
  await page.setViewportSize({ ...viewport, width: 390 })
  await wait(480)
  await influenceScale()
  await page.setViewportSize(viewport)
  await card.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await field('資料情境').selectOption('sparse')
  const focus = part.locator('[data-hit=word-0]')
  const linked = part.locator('[data-hit=word-2]')
  const other = part.locator('[data-hit=word-1]')
  for (const setting of ['true', 'false']) {
    await page.mouse.move(1, 1)
    await field('關聯百分比').selectOption(setting)
    await wait(420)
    await center(focus)
    await wait(280)
    assert.equal(
      await part
        .locator('text')
        .filter({ hasText: /^(高|中|低|相關度)$/ })
        .count(),
      4
    )
    assert.equal(await linked.getAttribute('opacity'), '1')
    assert.ok(Math.abs(Number(await other.getAttribute('opacity')) - 0.2) < 0.01)
    assert.equal(await part.locator('text').filter({ hasText: '→ 12%' }).count(), setting === 'true' ? 4 : 0)
    if (mode === 'SVG') {
      const disk = part.locator('circle[style*="drop-shadow"]').first()
      assert.ok(Math.abs(Number(await disk.getAttribute('opacity')) - 0.2) < 0.01)
      assert.ok(
        await disk.evaluate((el) => {
          const edge = el.ownerSVGElement.querySelector('path[opacity="0.8"]')
          return edge && el.compareDocumentPosition(edge) & Node.DOCUMENT_POSITION_FOLLOWING
        }),
        'the selected links paint above the center disk'
      )
      for (const alpha of ['0.13', '0.05']) {
        const halo = part.locator('circle[opacity="' + alpha + '"]')
        assert.equal(await halo.count(), 1)
        assert.equal(await halo.getAttribute('transform'), await focus.getAttribute('transform'))
      }
    }
  }
  await page.mouse.move(1, 1)
  await wait(350)
  await influenceScale()
  await page.getByRole('group', { name: '熱詞分類' }).getByRole('button', { name: '人物' }).click()
  await wait(400)
  const nodes = part.locator('circle[data-hit]')
  const labels = await part.textContent()
  for (const text of ['高', '低', '相關度', '人物', '旅行', '25.4%', '3.4%'])
    assert.ok(labels.includes(text), text)
  assert.equal(await nodes.count(), 10)
  const boxes = await nodes.evaluateAll((nodes) =>
    nodes.map((n) => {
      const { x, y, width, height } = n.getBoundingClientRect()
      return { x: x + width / 2, y: y + height / 2, r: width / 2 }
    })
  )
  for (const [i, box] of boxes.entries()) {
    close(box.x, boxes[0].x, 'aligned column')
    close(box.y, boxes[0].y + i * 53, 'row spacing')
  }
  close(boxes[0].r, 25, 'largest radius')
  const ratio = 62 / 254
  const radius = async () => Number(await nodes.nth(2).getAttribute('r'))
  assert.ok(Math.abs((await radius()) / boxes[0].r - Math.sqrt(ratio)) < 0.001)
  await field('比例').selectOption('radius')
  await wait(500)
  assert.ok(Math.abs((await radius()) / boxes[0].r - ratio) < 0.001)
  await center(nodes.nth(2))
  await wait(300)
  assert.equal(await nodes.first().getAttribute('opacity'), '1')
  assert.ok(Math.abs(Number(await nodes.nth(1).getAttribute('opacity')) - 0.2) < 0.01)
  if (mode === 'SVG') {
    assert.ok((await part.locator('path[d*="Q"][opacity="1"]').count()) > 0)
    assert.equal(await part.locator('circle[opacity="0.13"]').count(), 1)
  }
  await page.mouse.move(1, 1)
  await page.getByRole('group', { name: '熱詞分類' }).getByRole('button', { name: '綜合' }).click()
  await wait(500)
  await influenceScale()
}
async function dots(mode) {
  await open('s08', mode)
  const hit = part.locator('circle[data-hit]').first()
  const tip = part.locator('path[style*="drop-shadow"]')
  assert.ok((await part.textContent()).includes('55 則'))
  if (mode === 'SVG') {
    assert.equal(await part.locator('rect[fill="#E4E4E4"]').count(), 10)
    assert.ok(Math.abs(Number(await hit.getAttribute('r')) - 11 * Math.sqrt(60 / 72)) < 0.001)
  }
  await center(hit)
  await tip.waitFor({ state: 'attached' })
  await wait(245)
  assert.equal(await tip.getAttribute('opacity'), '1')
  assert.equal(await tip.getAttribute('fill'), '#71BFBD')
  assert.match(await part.textContent(), /2026-12-10.*60 則/)
  const at = await tip.boundingBox()
  const b = await hit.boundingBox()
  await page.mouse.move(b.x + b.width / 2 + 5, b.y + b.height / 2 + 4)
  const moved = await tip.boundingBox()
  close(moved.x - at.x, 5, 'callout x')
  close(moved.y - at.y, 4, 'callout y')
  await page.mouse.move(1, 1)
  await wait(65)
  const opacity = Number(await tip.getAttribute('opacity'))
  assert.ok(opacity > 0 && opacity < 1, 'fading ' + opacity)
  await tip.waitFor({ state: 'detached' })
}
async function bars(mode, id) {
  await open(id, mode)
  const author = id === 's10'
  const bar = part.locator(author ? 'path[data-hit$="-positive"]' : '[data-hit]:not([data-hit^="row:"])').first()
  if (author) {
    for (const label of ['正面篇數', '中立篇數', '負面篇數']) assert.ok((await part.textContent()).includes(label))
    if (mode === 'SVG') assert.equal(await part.locator('path[stroke-dasharray]').count(), 2)
  }
  const axis = author ? 'width' : 'height'
  const size = async () => Number((await bar.boundingBox())[axis])
  const before = await size()
  assert.ok(before > 0)
  await center(bar)
  await wait(245)
  assert.equal(await size(), before, id + ' default')
  if (id === 'c02') {
    const checkRow = async (index, expected) => {
      const label = part.locator('[data-hit="row:word-' + index + '"] + text')
      const marker = part.locator('[data-hit="row:word-' + index + '"] + text + circle')
      for (const el of [label, marker, part.locator('[data-hit="word-' + index + '-neutral"]')]) {
        assert.equal(Number(await el.getAttribute('opacity')), expected)
      }
    }
    await checkRow(0, 1)
    await checkRow(1, 0.38)
    await center(part.locator('[data-hit="row:word-1"]'))
    await wait(240)
    await checkRow(0, 0.38)
    await checkRow(1, 1)
  }
  await page.mouse.move(0, 0)
  await field('滑入粗細').selectOption('1.4')
  await wait(360)
  await center(bar)
  await wait(245)
  assert.ok(Math.abs((await size()) - before * 1.4) < 0.1, id + ' opt-in')
}
async function share(mode) {
  await open('s09', mode)
  const title = part.locator('text').filter({ hasText: '頻道聲量' })
  assert.equal(await title.getAttribute('fill'), '#81A7A6')
  const crown = part.locator('path[fill="#EFC57F"]').first()
  close((await crown.boundingBox()).width, 15, 'crown')
  // Text content alone is insufficient. The white disks used to paint over the first number.
  const rankValues = () =>
    part
      .locator('[data-hit="rank:word-0"]')
      .evaluate((node) =>
        Array.from(node.parentNode.querySelectorAll('circle[style*="drop-shadow"]'), (disk) =>
          [disk.nextElementSibling?.textContent, disk.nextElementSibling?.nextElementSibling?.textContent].join('')
        )
      )
  assert.deepEqual(await rankValues(), ['16%', '14%', '13%'])
  for (const scenario of ['zero', 'normal']) {
    await field('資料情境').selectOption(scenario)
    await wait(420)
    assert.deepEqual(await rankValues(), scenario === 'zero' ? ['0%', '0%', '0%'] : ['16%', '14%', '13%'])
  }
  await center(part.locator('[data-hit="rank:word-0"]'))
  await wait(240)
  assert.equal(await part.locator('text').filter({ hasText: '旅行' }).last().getAttribute('fill'), '#DE6868')
}
async function opinionRows(mode) {
  await open('s06', mode)
  const frames = await part.evaluate(async (plot) => {
    const more = plot.querySelector('[data-hit="more"]')
    const sample = () =>
      [4, 5, 9].map((i) => {
        const row = plot.querySelector('[data-hit="word-' + i + '"]')
        if (!row) return null
        return row.transform.baseVal[0].matrix.f + row.getBBox().height / 2
      })
    const frames = [sample()]
    more.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    const start = performance.now()
    do {
      await new Promise(requestAnimationFrame)
      frames.push(sample())
    } while (performance.now() - start < 600)
    return frames
  })
  const final = frames.at(-1)
  assert.ok(final.every((y) => y !== null))
  assert.ok(final[0] < final[1] && final[1] < final[2])
  for (const frame of frames)
    frame.forEach((y, i) => {
      if (y !== null) close(y, final[i], 'fixed row ' + i)
    })
  await part.locator('[data-hit="more"]').press('Enter')
  await wait(420)
  assert.equal(await part.locator('[data-hit="word-5"]').count(), 0)
}
async function channels(mode) {
  await open('c06', mode)
  const target = part.locator('[data-hit="旅行-word-1"]')
  await target.scrollIntoViewIfNeeded()
  await center(target)
  await wait(240)
  assert.match(await part.textContent(), /旅行 · 美食 · 92 則/)
  await target.press('Enter')
  const detail = JSON.parse(await page.locator('.bp-spec pre').textContent())
  assert.equal(detail.value, 92)
  assert.equal(detail.channel, '美食')
  assert.equal(detail.topic, '旅行')
  assert.equal(detail.percent, undefined)
}
try {
  for (const mode of ['SVG', 'Canvas']) {
    await influence(mode)
    await dots(mode)
    await share(mode)
    await opinionRows(mode)
    await channels(mode)
    for (const id of ['s10', 's03', 'c01', 'c02', 'c07', 'c08', 'b01', 'b02', 'b03']) await bars(mode, id)
    console.log(mode, 'details passed')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
