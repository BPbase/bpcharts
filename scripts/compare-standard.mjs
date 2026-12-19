// Local visual review. Reference screenshots contain synthetic data only.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const standardCases = []

const { chromium } = createRequire(new URL('../demo/package.json', import.meta.url))('@playwright/test')
const output = new URL('../coverage/standard.html', import.meta.url)
const browser = await chromium.launch({ channel: 'chrome' })
const sections = []
const png = (bytes) => 'data:image/png;base64,' + bytes.toString('base64')
try {
  const page = await browser.newPage({
    viewport: { width: 1320, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei'
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://localhost:3101/choose/dashboard')
  const links = page.locator('.bp-catalog a')
  await links.first().waitFor({ state: 'attached' })
  standardCases.push(
    ...(await links.evaluateAll((nodes) =>
      nodes.map((a) => {
        const id = a.pathname.split('/').at(-1)
        return { code: id.toUpperCase(), zh: a.textContent, id }
      })
    ))
  )
  assert.equal(standardCases.length, 21)
  standardCases.unshift(
    { code: 'S01', id: 'keyword-classic', zh: '熱詞排行榜', gallery: true },
    { code: 'S02', id: 'topic-classic', zh: '議題排行榜', gallery: true },
    { code: 'S05', id: 'evaluation', zh: '評價分析', gallery: true }
  )
  for (const { code, zh, id, gallery } of standardCases) {
    const original = await readFile(new URL('../examples/reference/' + code + '.png', import.meta.url))
    const url = 'http://localhost:3101/choose/' + id
    await page.goto(url)
    const card = page.locator(gallery ? '.bp-original-card' : '[data-card="' + code + '"]')
    await card.locator('[data-hit]').first().waitFor({ state: 'attached' })
    const legacy = code === 'C09' || code === 'C10'
    if (legacy) await page.getByLabel('資料情境').selectOption('legacy')
    await page.waitForTimeout(390)
    const image = await card.screenshot({ animations: 'disabled' })
    const size = (b) => b.readUInt32BE(16) + ' × ' + b.readUInt32BE(20)
    sections.push(`<section id="${code}"><h2><a href="${url}">${code}　${zh}</a></h2>
   <p>原版 ${size(original)}　BPCharts ${size(image)} ${legacy ? '　原版小數樣本' : ''}</p>
   <div class="pair"><img alt="蛛思原版" src="${png(original)}"><img alt="BPCharts" src="${png(image)}"></div></section>`)
    for (const width of [1024, 1023, 768, 767, 390, 1320]) {
      await page.setViewportSize({ width, height: 900 })
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))))
      // ResizeObserver and core respond asynchronously when crossing a layout breakpoint.
      await page.waitForFunction(
        () => {
          const part = document.querySelector('[data-part]')
          const svg = part?.querySelector('svg')
          return (
            svg &&
            Math.abs(svg.getBoundingClientRect().width - part.getBoundingClientRect().width) < 2 &&
            document.documentElement.scrollWidth <= innerWidth + 1
          )
        },
        undefined,
        { timeout: 3500 }
      )
      const ok = await card.evaluate(
        (el) =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          el.offsetWidth > 0 &&
          !/NaN|Infinity/.test(el.innerHTML)
      )
      assert.ok(ok, code + ' at ' + width)
    }
    console.log(code, size(original), size(image))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
await mkdir(new URL('.', output), { recursive: true })
await writeFile(
  output,
  `<!doctype html><html lang="zh-Hant"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>蛛思圖表比對</title><style>
body{margin:0;color:#233b4b;background:#eef3f6;font:15px/1.6 system-ui,sans-serif}
header,section{padding:16px 4vw}header{background:#fff;position:sticky;top:0;z-index:1;border-bottom:1px solid #cad9e0}
a{color:#236a88;text-decoration:none}nav{display:flex;gap:12px;flex-wrap:wrap}section{scroll-margin-top:175px}
h2{font-size:20px;margin-bottom:0}p{margin:5px 0;color:#456}label{margin-right:24px}input{vertical-align:middle}
.pair{display:flex;align-items:start;gap:2%;max-width:2020px}.pair img{max-width:49%;height:auto;box-shadow:0 3px 8px #10293a17}
.overlay .pair{display:grid;grid-template-columns:minmax(0,1fr);max-width:1000px}.overlay img{grid-area:1/1;max-width:100%}.overlay img+img{opacity:var(--opacity,.5)}
</style><header><strong>蛛思原版與 BPCharts　·　${standardCases.length} 張合成資料案例</strong>
<p>左側為原版，右側為新版。疊圖時兩張圖左上對齊，保留各自的寬高比例。點標題可開啟測試頁。</p>
<label><input type="checkbox" onchange="document.body.classList.toggle('overlay',this.checked)">疊圖</label>
<label>新版不透明度 <input type="range" min="0" max="1" step=".01" value=".5" oninput="document.body.style.setProperty('--opacity',this.value)"></label>
<nav>${standardCases.map((c) => '<a href="#' + c.code + '">' + c.code + '</a>').join('')}</nav></header>
<main>${sections.join('')}</main></html>`
)
console.log(fileURLToPath(output))
