import {useCases,applicationData,type UseId} from '@bpcharts/examples/uses'
import {standardCases, dataFor, type StandardId} from '@bpcharts/examples/standard'
import { inputs } from '@bpcharts/examples/rankings'
import type { ExampleData, ExampleDataKey } from '../types'

/** 共用資料總表 — ExampleSpec.dataKey 由此解析 */
export const exampleDataMap: Record<ExampleDataKey, ExampleData> = {
  ...inputs,
  ...Object.fromEntries<ExampleData>(useCases.map(c=>[c.id,applicationData(c.code)])) as Record<UseId, ExampleData>,
  ...Object.fromEntries<ExampleData>(standardCases.map(c => [c.id, dataFor(c.code)])) as Record<StandardId, ExampleData>,
}
