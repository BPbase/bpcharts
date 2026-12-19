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
  const { example } = await params
  const path = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
  if (usePages.includes(example))
    return (
      <Applications
        id={example}
        base={path + '/choose'}
        paletteLink={false}
        playground={path + '/playground'}
      />
    )
  if (!charts.some((c) => c.id === example))
    return (
      <Dashboard
        id={example}
        base={path + '/choose'}
        paletteLink={false}
        playground={path + '/playground'}
      />
    )
  return (
    <Gallery
      id={example as ExampleId}
      base={path + '/choose'}
      paletteLink={false}
      playground={path + '/playground'}
    />
  )
}
