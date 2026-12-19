import { metadata } from './metadata.js'
import {
  definePlotPlugin,
  defineLayer,
  type ValidatorResult,
  type DefinePluginConfig,
  type Encoding,
  type ModelData
} from '@orbcharts/core'
import {
  combineLatest,
  debounceTime,
  ReplaySubject,
  type Observable,
  fromEvent,
  startWith,
  map,
  of,
  distinctUntilChanged
} from 'rxjs'
import { canvasPainter, svgPainter, type Interaction } from './paint.js'
import { mergeFolded, valid as validValue, type EmotionNames } from './measures.js'
import {
  label,
  unit,
  type CommonParams,
  type Frame,
  type Input,
  type Scene,
  type LayerStyle,
  type PickData,
  type Datum
} from './types.js'

interface Output {
  frame: Frame
  width: number
  height: number
}
interface PlotContext {
  frame$: Observable<Output>
  interact: Interaction
}
const success = { status: 'success', columnName: '', expectToBe: '' } as const
function invalid(columnName: string, expectToBe: string): ValidatorResult {
  return { status: 'error', columnName, expectToBe }
}

function layer<P extends CommonParams>(name: string, index: number, graphic: boolean) {
  function mount(
    painter: ReturnType<typeof svgPainter> | ReturnType<typeof canvasPainter>,
    context: PlotContext,
    params$: Observable<LayerStyle>
  ) {
    const sub = combineLatest([context.frame$, params$]).subscribe(([{ frame, width, height }, p]) => {
      const shapes = frame[name] || []
      for (const shape of shapes) if (shape.target) shape.target.layer = name
      painter.draw(shapes, unit(p.opacity) ? p.opacity : 1, width, height)
    })
    return () => {
      sub.unsubscribe()
      painter.destroy()
    }
  }
  return defineLayer<PlotContext, P, LayerStyle>({
    name,
    layerIndex: index,
    initShow: true,
    defaultParams: { opacity: 1 },
    validator: (p) => (p.opacity === undefined || unit(p.opacity) ? success : invalid('opacity', '0..1')),
    setup: {
      svg: ({ svgG, context, layerParams$ }) => mount(svgPainter(svgG, context.interact), context, layerParams$),
      canvas: graphic
        ? ({ canvas, context, layerParams$ }) =>
            mount(canvasPainter(canvas, context.interact), context, layerParams$)
        : undefined
    }
  })
}

export function assignment(color: Encoding['color']) {
  return (d: Datum, fallback: string) => {
    const key = color.by === 'category' ? d.category : color.by === 'series' ? d.series : undefined
    // core 依 fold 展開後的 series（如「海岸 總聲量」）取色，合併後的列改用原 series 指定的色碼。
    // 色票索引需要主題，仍沿用 core 的結果。
    const own = color.assign && color.assign !== 'auto' && key !== undefined && Object.hasOwn(color.assign, key)
      ? color.assign[key]
      : undefined
    if (d.fold && typeof own === 'string') return own
    return color.by === 'value' ||
      (color.assign && color.assign !== 'auto' && (key === undefined || Object.hasOwn(color.assign, key)))
      ? d.color
      : fallback
  }
}

/** 以節點 id 建立不分方向的連線查詢。同一對節點有兩個方向時，取 a 到 b 的那條。 */
export function relationOf(graph: ModelData<'graph'> | undefined): Input<CommonParams>['relation'] {
  if (!graph) return () => undefined
  const ids = new Map(graph.nodes.map((n) => [n.index, n.id]))
  const links = new Map<string, number>()
  for (const e of graph.edges) {
    const a = ids.get(e.sourceIndex),
      b = ids.get(e.targetIndex)
    if (a === undefined || b === undefined || !validValue(e.value)) continue
    const key = JSON.stringify([a, b])
    links.set(key, (links.get(key) ?? 0) + e.value)
  }
  return (a, b) => links.get(JSON.stringify([a.id, b.id])) ?? links.get(JSON.stringify([b.id, a.id]))
}

/** 圖形共用同一份幾何與動態狀態，互動時只重畫，不重新求解布局。 */
export function defineChoosePlot<P extends CommonParams, L extends Record<keyof L, LayerStyle>>(
  name: string,
  defaults: P,
  graphics: (keyof L & string)[],
  labels: (keyof L & string)[],
  validate: (params: P) => boolean,
  prepare: (input: Input<P>, previous: Scene) => Scene,
  bindViewport?: (
    root: Element,
    scene: () => Scene,
    emit: (data: PickData, event: MouseEvent) => void
  ) => () => void,
  /** 依參數選擇資料模型。graph 讀節點為列，連線經 `relation` 查詢。預設 series。 */
  model?: (params: P) => 'series' | 'graph'
) {
  function valid(p: P) {
    try {
      return (
        ['svg', 'canvas'].includes(p.graphicRenderer) &&
        Number.isInteger(p.datasetIndex) &&
        p.datasetIndex >= 0 &&
        typeof p.emptyText === 'string' &&
        Number.isFinite(p.styles.transitionDuration) &&
        p.styles.transitionDuration >= 0 &&
        p.styles.highlightTarget === 'none' &&
        p.styles.unhighlightedOpacity === 1 &&
        validate(p)
      )
    } catch {
      return false
    }
  }
  // Each layer has the same opacity contract. Instantiate the concrete layer first
  // so core's recursive DeepPartial does not have to distribute over a generic key.
  const layers = [...graphics, ...labels].map((key, i) => layer<P>(key, i + 3, graphics.includes(key)))
  const ctor = definePlotPlugin<PlotContext, P, L>({
    name,
    defaultParams: defaults,
    dataLayers: graphics,
    layers: layers as unknown as DefinePluginConfig<PlotContext, P, L>['layers'],
    layerRenderer: (p) => p.graphicRenderer,
    validator: (patch) =>
      valid({ ...defaults, ...patch, styles: { ...defaults.styles, ...patch.styles } } as P)
        ? success
        : invalid(name, 'valid Choose plot parameters'),
    setup(props) {
      const chart = props.context
      const frames = new ReplaySubject<Output>(1)
      const media = window.matchMedia('(max-width:767px)')
      const mobile$ = fromEvent(media, 'change').pipe(
        startWith(null),
        map(() => media.matches),
        distinctUntilChanged()
      )
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
      let request = 0
      let active: string | undefined
      let pointer: { x: number; y: number } | undefined
      let released = false
      let rendered: Scene = () => ({})
      let width = 0,
        height = 0,
        changed = 0
      let entered: number | undefined
      let duration = 0,
        hoverDuration = 200,
        pulseDuration = 600
      const tick = () => {
        cancelAnimationFrame(request)
        const now = performance.now()
        entered ??= now
        const elapsed = now - changed
        const progress = (ms: number, time: number) => (reduce.matches || !ms ? 1 : Math.min(time / ms, 1))
        const enter = progress(duration, now - entered)
        const hover = progress(hoverDuration, elapsed)
        const pulse = progress(pulseDuration, elapsed)
        if (released && (hover === 1 || rendered.deferLeave)) active = undefined
        const frame = rendered({
          active,
          pointer,
          hover: released ? 1 - hover : hover,
          enter,
          pulse: released ? 1 : pulse,
          reduced: reduce.matches
        })
        frames.next({ frame, width, height })
        if (enter < 1 || (active && !rendered.deferLeave && (hover < 1 || pulse < 1)))
          request = requestAnimationFrame(tick)
      }
      const interact: Interaction = (eventName, hit, event) => {
        if (eventName === 'click' && hit.payload.trend && hit.datum.id.startsWith('gap:')) return
        if (eventName === 'mousedown') {
          if (event instanceof MouseEvent) rendered.mouseDown?.(hit.datum.id, event)
          return
        }
        if (rendered.followPointer && eventName !== 'mouseout' && event instanceof MouseEvent) {
          const box = chart.root.getBoundingClientRect()
          pointer = { x: event.clientX - box.left, y: event.clientY - box.top }
        }
        if (eventName === 'mousemove') {
          if (hit.payload.trend && active !== hit.datum.id) {
            active = hit.datum.id
            released = false
            tick()
          } else if (rendered.followPointer) tick()
        } else if (eventName === 'mouseover' || eventName === 'click') {
          if (active !== hit.datum.id || released) {
            active = hit.datum.id
            released = false
            changed = performance.now()
            tick()
          }
        } else if (active === hit.datum.id) {
          if (rendered.immediateLeave) active = undefined
          // Reverse a partial fade without jumping to full opacity on a quick exit.
          const now = performance.now()
          changed = now - Math.max(0, hoverDuration - (now - changed))
          released = true
          if (rendered.deferLeave) {
            cancelAnimationFrame(request)
            request = requestAnimationFrame(tick)
          } else tick()
        }
        chart.eventTrigger$.next({
          eventName,
          pluginName: name,
          layerName: hit.layer ?? graphics[0],
          target: hit.datum,
          data: hit.payload,
          event
        })
      }
      const clear = (e: Event) => {
        if (active && !chart.root.contains(e.target as Node)) {
          active = undefined
          tick()
        }
      }
      document.addEventListener('pointerdown', clear)
      props.context = { ...chart, frame$: frames, interact }
      const unbind = bindViewport?.(
        chart.root,
        () => rendered,
        (data, event) => {
          active = undefined
          chart.eventTrigger$.next({
            eventName: 'zoom',
            pluginName: name,
            layerName: graphics[0],
            target: null,
            data,
            event
          })
        }
      )
      const graphs$: Observable<ModelData<'graph'>[]> = model ? chart.graphData$ : of([])
      const inputs = combineLatest([
        chart.size$,
        chart.seriesData$,
        props.pluginParams$,
        mobile$,
        chart.encoding$,
        graphs$
      ])
      // Core batches seriesData$ with debounceTime(0), but updateParams emits synchronously.
      // Coalesce the pair so a new total never starts moving the old count.
      const sub = inputs.pipe(debounceTime(0)).subscribe(([size, datasets, params, mobile, encoding, graphs]) => {
        width = size.width
        height = size.height
        // Core reports validation errors without stopping the stream. Keep the last valid scene.
        if (!valid(params)) return
        const graph = model?.(params) === 'graph' ? graphs[params.datasetIndex] : undefined
        const all = (graph ? graph.nodes : (datasets[params.datasetIndex] || []).flat()) as Datum[]
        // 有情緒參數的 Plugin 以原始列為單位，將 value.fold 展開的情緒合併回同一筆。
        // 先合併再過濾，空值列仍計入系列順序，主題色不因缺資料而位移。
        const names = (params as { emotionNames?: EmotionNames }).emotionNames
        const rows = (names && !graph ? mergeFolded(all, names) : all).filter((d) => validValue(d.value))
        const relation = relationOf(graph)
        if (active)
          chart.eventTrigger$.next({
            eventName: 'mouseout',
            pluginName: name,
            layerName: graphics[0],
            target: null
          })
        active = undefined
        pointer = undefined
        duration = params.styles.transitionDuration
        hoverDuration = duration ? Math.min(duration, 200) : 0
        pulseDuration = 'haloDuration' in params ? Number(params.haloDuration) : 0
        entered = undefined
        rendered.destroy?.()
        rendered =
          width && height
            ? prepare(
                {
                  params,
                  rows,
                  width,
                  height,
                  mobile,
                  assigned: assignment(encoding.color),
                  redraw: tick,
                  reduced: reduce.matches,
                  relation
                },
                rendered
              )
            : () => ({})
        tick()
      })
      return () => {
        unbind?.()
        sub.unsubscribe()
        document.removeEventListener('pointerdown', clear)
        cancelAnimationFrame(request)
        rendered.destroy?.()
        frames.complete()
      }
    }
  })
  const manifest = {
    name,
    package: '@bpcharts/plugin-choose',
    docsHref: '/docs/plugins/choose',
    ctor,
    defaults: Object.freeze({ ...defaults }),
    ...metadata(name, [...graphics, ...labels], graphics),
    validate: (input: unknown): input is P => valid(input as P)
  } as const
  return Object.assign(ctor, { manifest })
}

export function empty<P extends CommonParams>({ width, height, params }: Input<P>, layerName: string): Scene {
  return () => ({ [layerName]: [label(width / 2, height / 2, params.emptyText, 14, '#828282')] })
}
