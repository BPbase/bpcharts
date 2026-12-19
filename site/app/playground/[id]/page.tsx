import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PlaygroundShell } from '@/components/playground/PlaygroundShell'
import { exampleRegistry, getExampleById } from '@/lib/examples/registry'
import { pageMetadata } from '@/lib/seo'

type Props = { params: Promise<{ id: string }> }

export function generateStaticParams() {
  return exampleRegistry.map(({ id }) => ({ id }))
}

async function exampleTitle(id: string) {
  const spec = getExampleById(id)
  if (!spec) notFound()
  const t = await getTranslations('Demo.Examples')
  return t(spec.titleKey)
}

export async function generateMetadata({ params }: Props) {
  const { id } = await params
  return pageMetadata('/playground/' + id, await exampleTitle(id))
}

export default async function ExamplePage({ params }: Props) {
  const { id } = await params
  return <>
    <h1 className="sr-only">{await exampleTitle(id)}</h1>
    <Suspense fallback={null}><PlaygroundShell exampleId={id} /></Suspense>
  </>
}
