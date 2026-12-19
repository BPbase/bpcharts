import { Applications } from '@bpcharts/examples/applications'
import { usePages } from '@bpcharts/examples/uses'
import '@bpcharts/examples/uses.css'
import { Dashboard } from '@bpcharts/examples/dashboard'
import { standardPages } from '@bpcharts/examples/standard'
import { Gallery } from '@bpcharts/examples/gallery'
import { charts, type ExampleId } from '@bpcharts/examples/rankings'
import '@bpcharts/examples/gallery.css'
export const dynamicParams = false
export function generateStaticParams() {
  return [...charts.map((c) => c.id), ...standardPages, ...usePages].map((example) => ({ example }))
}
export default async function Example({ params }: { params: Promise<{ example: string }> }) {
  const id = (await params).example
  if (usePages.includes(id)) return <Applications id={id} base="/choose" />
  if (!charts.some((c) => c.id === id))
    return (
      <main lang="zh-Hant">
        <Dashboard id={id} base="/choose" />
      </main>
    )
  return (
    <main lang="zh-Hant">
      <Gallery id={id as ExampleId} base="/choose" />
    </main>
  )
}
