import { unit } from './types.js'
import { paramHints } from './paramHints.generated.js'

export function metadata(name: string, keys: string[], graphics: string[] = []) {
  return {
    hints: paramHints[name],
    layers: Object.fromEntries(
      keys.map((key) => [
        key,
        {
          name: key,
          renderers: graphics.includes(key) ? ['svg', 'canvas'] : ['svg'],
          defaults: { opacity: 1 },
          hints: { opacity: { type: 'number', min: 0, max: 1, description: '圖層透明度' } },
          validate: (value: unknown) =>
            typeof value === 'object' &&
            value !== null &&
            (!('opacity' in value) || (typeof value.opacity === 'number' && unit(value.opacity)))
        }
      ])
    )
  }
}
