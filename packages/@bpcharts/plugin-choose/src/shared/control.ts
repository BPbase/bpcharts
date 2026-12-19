import { metadata } from './metadata.js'
import {
  defineSVGLayer,
  defineSVGPlugin,
  type DefinePluginConfig,
  type EventData,
  type ValidatorResult
} from '@orbcharts/core'
import { combineLatest, startWith, of } from 'rxjs'
import { svgPainter } from './paint.js'
import { type LayerStyle, type Frame, type PickData, unit } from './types.js'

export interface Surface<P> {
  p: P
  width: number
  height: number
  event: EventData | null
  bounds: DOMRect
}
const ok = { status: 'success', columnName: '', expectToBe: '' } as const
const invalid = (key: string): ValidatorResult => ({
  status: 'error',
  columnName: key,
  expectToBe: 'valid ' + key + ' settings'
})
/** Independent SVG controls share only the core's public event stream. */
export function control<P extends object, L extends Record<keyof L, LayerStyle>>(
  name: string,
  defaults: P,
  keys: (keyof L & string)[],
  valid: (p: P) => boolean,
  draw: (s: Surface<P>) => Frame,
  listen = false
) {
  const layers = keys.map((key, i) =>
    defineSVGLayer<{}, P, LayerStyle>({
      name: key,
      layerIndex: (listen ? 90 : 60) + i,
      initShow: true,
      defaultParams: { opacity: 1 },
      validator: (p) => (p.opacity === undefined || unit(p.opacity) ? ok : invalid('opacity')),
      setup({ svgG, context, pluginParams$, layerParams$ }) {
        let release: (() => void) | undefined
        const painter = svgPainter(svgG, (type, target, event) => {
          const data = target.payload
          const emit = (eventName: EventData['eventName'], payload: PickData, source: Event) =>
            context.eventTrigger$.next({
              eventName,
              pluginName: name,
              layerName: key,
              target: null,
              data: payload,
              event: source
            })
          if (type !== 'mousedown') {
            emit(type, data, event)
            return
          }
          if (
            !(event instanceof MouseEvent) ||
            event.button !== 0 ||
            (data.action !== 'start' && data.action !== 'end' && data.action !== 'pan')
          )
            return
          release?.()
          const box = svgG.ownerSVGElement!.getBoundingClientRect()
          const move = (e: MouseEvent) =>
            emit(
              'drag',
              {
                ...data,
                ratio:
                  data.action === 'pan'
                    ? (e.clientX - event.clientX) / Math.max(1, box.width - 64)
                    : Math.min(1, Math.max(0, (e.clientX - box.left - 32) / Math.max(1, box.width - 64)))
              },
              e
            )
          const end = (e: MouseEvent) => {
            move(e)
            emit('dragend', data, e)
            release?.()
          }
          release = () => {
            window.removeEventListener('mousemove', move)
            window.removeEventListener('mouseup', end)
            window.removeEventListener('blur', release!)
          }
          window.addEventListener('mousemove', move)
          window.addEventListener('mouseup', end)
          window.addEventListener('blur', release)
          event.preventDefault()
        })
        let pendingLeave = 0
        const sub = combineLatest([
          context.size$,
          pluginParams$,
          layerParams$,
          listen ? context.event$.pipe(startWith(null)) : of(null)
        ]).subscribe(([size, p, style, event]) => {
          cancelAnimationFrame(pendingLeave)
          // Crossing adjacent columns generates mouseout then mouseover. Retain the
          // tooltip nodes until the next frame so their X transition can continue.
          if (event?.eventName === 'mouseout' && event.data?.trend) {
            pendingLeave = requestAnimationFrame(() => painter.draw([], 1))
            return
          }
          if (!valid(p) || !size.width || !size.height) {
            painter.draw([], 1)
            return
          }
          const f = draw({ p, ...size, event, bounds: svgG.ownerSVGElement!.getBoundingClientRect() })
          painter.draw(f[key] || [], style.opacity)
        })
        return () => {
          cancelAnimationFrame(pendingLeave)
          sub.unsubscribe()
          release?.()
          painter.destroy()
        }
      }
    })
  )
  const ctor = defineSVGPlugin<{}, P, L>({
    name,
    defaultParams: defaults,
    layers: layers as unknown as DefinePluginConfig<{}, P, L>['layers'],
    validator: (patch) => (valid({ ...defaults, ...patch }) ? ok : invalid(name)),
    setup: () => () => {}
  })
  return Object.assign(ctor, {
    manifest: {
      name,
      package: '@bpcharts/plugin-choose',
      docsHref: '/docs/plugins/standard',
      defaults,
      ctor,
      ...metadata(name, keys),
      validate: (input: unknown): input is P => {
        try {
          return valid(input as P)
        } catch {
          return false
        }
      }
    }
  })
}
