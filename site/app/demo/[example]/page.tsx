import { demoRoutes } from '@bpcharts/examples/uses'
export { default } from '../../choose/[example]/page'

export const dynamicParams = false
export function generateStaticParams() {
  return Object.keys(demoRoutes).map((example) => ({ example }))
}
