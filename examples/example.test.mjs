import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeExample, scenarios, themeManifest } from './index.ts'

test('shared specs preserve raw ids, values and labels when order changes', () => {
  for (const key of Object.keys(scenarios)) {
    const svg = makeExample(key)
    const canvas = makeExample(key, 'canvas', true)
    assert.equal(svg.themeName, themeManifest.name)
    assert.equal(canvas.plugins[0].params.graphicRenderer, 'canvas')
    const byId = spec => Object.fromEntries(spec.data.map(row => [row.id, row]))
    assert.equal(Object.keys(byId(svg)).length, svg.data.length)
    assert.deepEqual(byId(canvas), byId(svg))
    assert.deepEqual(canvas.encoding, svg.encoding)
    assert.notEqual(svg.data[0].series, canvas.data[0].series)
  }
})

test('manifest settings reject invalid values and reset to the original assignment', () => {
  for (const bad of [['unknown'], ['trend', 'webgl'], ['trend', 'svg', 1], ['trend', 'svg', true, '#x']]) {
    assert.throws(() => makeExample(...bad), RangeError)
  }
  const original = makeExample().encoding.color.assign
  const edited = makeExample('trend', 'svg', true, '#123456').encoding.color.assign
  assert.equal(edited['總聲量'], '#123456')
  assert.equal(makeExample().encoding.color.assign['總聲量'], '#7EAA81')
  assert.deepEqual(makeExample().encoding.color.assign, original)
})
