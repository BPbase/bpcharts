import {usePages} from '@bpcharts/examples/uses'
import {standardPages} from '@bpcharts/examples/standard'
import { charts } from '@bpcharts/examples/rankings'
import type { MetadataRoute } from 'next'
import { getDocSlugs } from '@/lib/docs'
import { exampleRegistry } from '@/lib/examples/registry'
import { siteUrl } from '@/lib/seo'

export const dynamic = 'force-static'

export default function sitemap(): MetadataRoute.Sitemap {
  const docs = getDocSlugs().map(slug => ['docs', ...slug].join('/'))
  const examples = exampleRegistry.map(({ id }) => 'playground/' + id)
  const choose = [...standardPages, ...usePages.filter(k => !k.startsWith('embed-')), ...charts.map(c => c.id)].map(id => 'choose/' + id)
  return ['', ...choose, 'demo', 'playground', ...examples, ...docs].map(path => ({
    url: [siteUrl, path].filter(Boolean).join('/'),
  }))
}
