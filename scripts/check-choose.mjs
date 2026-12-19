import { createRequire } from 'node:module'
import assert from 'node:assert/strict'
import { charts } from '../examples/rankings.ts'
const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const base = 'http://localhost:3102' + (process.env.BPCHARTS_BASE_PATH || '')
const demo = 'http://localhost:3101/choose'
const site = base + '/choose'
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
page.setDefaultTimeout(6000)
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 250))
})
const hits = page.locator('[data-hit]')
const button = (name) => page.getByRole('button', { name, exact: true })
const wait = (ms) => page.waitForTimeout(ms)
const open = async (url, selector = '[data-hit]') => {
  await page.goto(url, { timeout: 45000 })
  await page.locator(selector).first().waitFor({ state: 'attached', timeout: 20000 })
  await wait(450)
}
const geometry = () =>
  page
    .locator('[data-hit]')
    .evaluateAll((nodes) =>
      nodes.map((el) => [el.getAttribute('transform'), el.getAttribute('r'), getComputedStyle(el).opacity])
    )
async function point(locator, click = false) {
  await locator.scrollIntoViewIfNeeded()
  const rect = await locator.boundingBox()
  assert.ok(rect?.width)
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  if (click) await page.mouse.click(x, y)
  else await page.mouse.move(x, y)
}
async function checkProgressRetarget(mode) {
  // At 42%, start heading to 80%, then reverse mid-flight to 20%.
  const frames = await page.getByLabel('正面', { exact: true }).evaluate(async (input) => {
    const ring = document.querySelector('[data-part=positiveShare]')
    const read = () => {
      const number = [...ring.querySelectorAll('text')].find((el) => /^\d+$/.test(el.textContent))
      const canvas = ring.querySelectorAll('canvas')[1]
      if (!canvas) return [Number(number?.textContent), ring.querySelector('path')?.getTotalLength() || 0]
      // Painted area is proportional to arc length for the fixed-width stroke.
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      let area = 0
      for (let i = 3; i < data.length; i += 4) area += data[i]
      return [Number(number?.textContent), area]
    }
    const change = (value) => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(value))
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    const samples = [read()]
    change(2320)
    let reversed = false
    const start = performance.now()
    while (performance.now() - start < 900) {
      await new Promise(requestAnimationFrame)
      const sample = read()
      samples.push(sample)
      if (!reversed && sample[0] >= 54) {
        change(145)
        reversed = true
      }
    }
    return samples
  })
  const values = frames.map(([value]) => value)
  const peak = Math.max(...values)
  assert.equal(values[0], 42)
  assert.ok(peak >= 54 && peak < 80, 'expected an interrupted rise: ' + values)
  assert.equal(values.at(-1), 20)
  assert.ok(
    frames.every(([value, arc]) => value >= 20 && arc > 0),
    'ring restarted: ' + values
  )
  const perPercent = (frames[0][1] - frames.at(-1)[1]) / (42 - 20)
  assert.ok(perPercent > 0)
  for (const [value, arc] of frames) {
    const painted = 20 + (arc - frames.at(-1)[1]) / perPercent
    assert.ok(Math.abs(value - painted) < 1, 'arc and label diverged: ' + painted + ' vs ' + value)
  }
  const top = values.indexOf(peak)
  assert.ok(
    values.slice(1, top + 1).every((v, i) => v >= values[i]),
    'rise: ' + values
  )
  assert.ok(
    values.slice(top + 1).every((v, i) => v <= values[top + i]),
    'fall: ' + values
  )
  console.log(mode, 'progress retarget', [...new Set(values)].join(' → '))
}
async function download() {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByLabel('下載 PNG').click()])
  const chunks = []
  for await (const chunk of await file.createReadStream()) chunks.push(chunk)
  const buffer = Buffer.concat(chunks)
  assert.equal(buffer.toString('ascii', 1, 4), 'PNG')
  const pixels = await page.evaluate(async (src) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + src
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const { data } = ctx.getImageData(0, 0, image.width, image.height)
    const result = [0, 0, 0, 0]
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % image.width,
        y = Math.floor(i / 4 / image.width)
      if (data[i + 2] < 190 && data[i + 1] < 230)
        result[(x >= image.width / 2 ? 1 : 0) + (y > image.height * 0.45 ? 2 : 0)]++
    }
    return result
  }, buffer.toString('base64'))
  assert.ok(
    pixels.every((n) => n > 1000),
    'Empty export regions ' + pixels
  )
}
try {
  for (const url of [demo, site]) {
    for (const item of charts) {
      await open(url + '/' + item.id)
      assert.equal(await page.locator('[data-part]').count(), item.id === 'evaluation' ? 5 : 1)
      assert.ok(await hits.count(), item.id)
      await page.getByLabel('原版對照').check()
      await page.waitForFunction(() => document.querySelector('figure img')?.naturalWidth > 0)
    }
    console.log('7 examples with original images', url)
  }
  for (const mode of ['SVG', 'Canvas']) {
    await open(demo + '/keyword-bubble')
    await button(mode).click()
    await wait(100)
    const moving = await geometry()
    await wait(200)
    const movingAgain = await geometry()
    assert.ok(
      moving.some(([transform], i) => transform !== movingAgain[i][0]),
      'live force motion'
    )
    // D3 cools over ~300 frames. Compare only once it has stopped.
    await page.waitForFunction(
      () => {
        const nodes = Array.from(document.querySelectorAll('[data-hit]'))
        const positions = nodes.map((n) => n.getAttribute('transform')).join()
        if (positions !== window.lastPositions) {
          window.lastPositions = positions
          window.lastMotion = performance.now()
        }
        return performance.now() - window.lastMotion > 230
      },
      null,
      { timeout: 25000 }
    )
    const before = await geometry()
    assert.equal(before.length, 10)
    const bubble = hits.first()
    await point(bubble)
    await wait(120)
    assert.deepEqual(await geometry(), before)
    await page.locator('radialGradient').waitFor({ state: 'attached' })
    const wave = page.locator('circle[fill^="url("]')
    const waveStart = await wave.evaluate((el) => [
      Number(el.getAttribute('r')),
      Number(el.getAttribute('opacity'))
    ])
    await wait(115)
    const waveNext = await wave.evaluate((el) => [
      Number(el.getAttribute('r')),
      Number(el.getAttribute('opacity'))
    ])
    assert.ok(waveNext[0] > waveStart[0] && waveNext[1] < waveStart[1])
    await wait(500)
    assert.equal(await wave.count(), 0)
    await page.locator('[data-part] text').filter({ hasText: '100 則' }).waitFor()
    assert.deepEqual(await geometry(), before)
    await point(bubble, true)
    await page.locator('.bp-event').filter({ hasText: '旅行' }).waitFor()
    // Pick a point in the halo but outside every bubble, regardless of force layout.
    const outer = await hits.evaluateAll((nodes) => {
      const circles = nodes.map((node) => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return { x: x + width / 2, y: y + height / 2, r: width / 2 }
      })
      const first = circles[0]
      for (let i = 0; i < 36; i++) {
        const angle = (i * Math.PI) / 18
        const x = first.x + first.r * 1.12 * Math.cos(angle)
        const y = first.y + first.r * 1.12 * Math.sin(angle)
        if (circles.every((c) => Math.hypot(x - c.x, y - c.y) > c.r + 2)) return { x, y }
      }
    })
    assert.ok(outer, 'expected a clear point just outside the first bubble')
    await page.mouse.move(2, 10)
    await wait(250)
    await point(bubble)
    await wait(100)
    await page.mouse.move(outer.x, outer.y)
    await wait(350)
    assert.deepEqual(await geometry(), before)
    assert.equal(await page.locator('radialGradient').count(), 0)
    await hits.nth(1).press('Enter')
    await page.locator('.bp-event').filter({ hasText: '美食' }).waitFor()
    await hits.nth(1).press('Escape')
    await point(bubble)
    const rect = await bubble.boundingBox()
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width / 2 + 65, rect.y + rect.height / 2 + 40, { steps: 6 })
    await wait(160)
    const dragged = await bubble.boundingBox()
    assert.ok(
      Math.abs(dragged.x - rect.x - 65) < 2 && Math.abs(dragged.y - rect.y - 40) < 2,
      'drag follows cursor'
    )
    assert.equal(dragged.width.toFixed(1), rect.width.toFixed(1))
    await page.mouse.up()
    await wait(260)
    assert.ok(Math.abs((await bubble.boundingBox()).x - dragged.x) > 1, 'reheats on release')
    await button('固定版').click()
    await wait(550)
    const fixed = await geometry()
    await point(hits.first())
    await wait(260)
    const highlighted = await geometry()
    assert.equal(Number(highlighted[0][1]), 66)
    assert.notEqual(highlighted[1][0], fixed[1][0])
    await page.mouse.move(2, 10)
    await wait(320)
    assert.deepEqual(await geometry(), fixed)
    await page.getByLabel('筆數').selectOption('60')
    await page.locator('.bp-list-toggle').click()
    await wait(500)
    assert.equal(await hits.count(), 60)
    await point(hits.nth(21), true)
    await page.locator('.bp-event').filter({ hasText: '美食2' }).waitFor()
    await open(site + '/topic-classic')
    await button(mode).click()
    await wait(450)
    const badge = hits.nth(1)
    const normal = await badge.boundingBox()
    await point(badge)
    await wait(270)
    assert.ok(Math.abs((await badge.boundingBox()).width / normal.width - 1.1) < 0.001)
    await page.mouse.move(2, 10)
    assert.ok(Math.abs((await badge.boundingBox()).width - normal.width) < 0.1)
    await button('並排比較').click()
    await page.getByLabel('筆數').selectOption('7')
    await page.getByLabel('資料情境').selectOption('long')
    await wait(500)
    assert.equal(await hits.count(), 21)
    await point(hits.first(), true)
    await page.locator('.bp-spec summary').click()
    assert.match(await page.locator('.bp-spec pre').innerText(), /城市散步與特色美食探索之旅/)
    await page.getByLabel('筆數').selectOption('0')
    await wait(250)
    assert.equal(await hits.count(), 0)
    await open(demo + '/progress')
    await button(mode).click()
    await wait(500)
    await checkProgressRetarget(mode)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.getByLabel('正面', { exact: true }).fill('420')
    await page.locator('[data-part=positiveShare] text').filter({ hasText: /^42$/ }).waitFor()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await open(site + '/evaluation')
    await button(mode).click()
    await wait(560)
    await download()
    for (const role of ['positiveShare', 'neutralShare', 'negativeShare']) {
      const ring = page.locator('[data-part=' + role + ']')
      const center = ring.locator('circle:not([data-hit])')
      const normal = await center.getAttribute('transform')
      await point(ring.locator('[data-hit]'))
      await wait(250)
      assert.equal(await center.getAttribute('transform'), normal)
    }
    await point(page.locator('[data-part=neutralShare] [data-hit]'), true)
    await page.locator('.bp-event').filter({ hasText: '35%' }).waitFor()
    await checkProgressRetarget(mode)
    await page.getByLabel('正面', { exact: true }).fill('0')
    await wait(450)
    assert.match(
      await page
        .locator('[data-part=neutralShare]')
        .innerText()
        .then(async (text) => text || (await page.locator('[data-part=neutralShare]').textContent())),
      /60/
    )
    const left = page.locator('[data-part=positiveWords]')
    await point(left.locator('[data-hit=more]'), true)
    await wait(550)
    assert.equal(await left.locator('[data-hit]').count(), 11)
    assert.equal(await page.locator('[data-part=negativeWords] [data-hit]').count(), 6)
    await page.getByLabel('清空正面榜').check()
    await wait(400)
    assert.equal(await left.locator('[data-hit]').count(), 0)
    console.log(mode, 'hover, hit tests, list, comparison, composition, update and PNG passed')
  }
  await page.setViewportSize({ width: 390, height: 844 })
  for (const { id } of charts) {
    await open(site + '/' + id)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), id + ' overflow')
    if (id === 'keyword-classic') {
      await page.getByLabel('筆數').selectOption('60')
      await wait(600)
      assert.equal(await hits.count(), 21)
      assert.equal(await page.locator('[data-part] text').count(), 18)
    }
  }
  await page.setViewportSize({ width: 1280, height: 920 })
  const prefix = process.env.BPCHARTS_BASE_PATH || ''
  await open(base + '/docs/plugins/choose', 'a[href$="/choose/evaluation"]')
  for (const { id } of charts) {
    assert.ok(await page.locator(`a[href="${prefix}/choose/${id}"]`).count(), 'link to ' + id)
  }
  for (const { id } of charts.slice(0, 6)) await open(base + '/playground/' + id + '?theme=choose')
  await open(base + '/demo', '#module-plugin-choose')
  assert.deepEqual(errors, [])
  console.log('7 mobile cases, documentation links, 6 playgrounds and site gallery passed')
} catch (e) {
  console.error('At', page.url(), errors.slice(0, 4))
  throw e
} finally {
  await browser.close()
}
