import assert from 'node:assert/strict'
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const resolveCore = dir => realpathSync(join(root, dir, 'node_modules/@orbcharts/core'))
const core = resolveCore('examples')
assert.equal(JSON.parse(readFileSync(join(core, 'package.json'))).version, '5.2.0')
assert.notEqual(core, realpathSync(join(root, 'packages/@orbcharts/core')))
const upstream = readdirSync(join(root, 'packages/@orbcharts'), {withFileTypes:true})
  .filter(entry => entry.isDirectory() && entry.name !== 'core')
  .map(entry => 'packages/@orbcharts/' + entry.name)
for (const dir of ['demo', 'site', 'packages/@bpcharts/theme-choose', 'packages/@bpcharts/plugin-choose', 'packages/orbcharts', 'packages/bpcharts', ...upstream]) {
  assert.equal(resolveCore(dir), core, dir + ' must resolve the same npm core')
}
console.log('Verified common registry core:', core)
