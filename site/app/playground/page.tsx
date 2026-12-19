import { pageMetadata } from '@/lib/seo'
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { PlaygroundEntry } from '@/components/playground/PlaygroundEntry'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Playground')
  return pageMetadata('/playground', t('title'), t('description'))
}

export default async function PlaygroundPage() {
  const t = await getTranslations('Playground')

  return (
    <>
      <h1 className="sr-only">{t('title')}</h1>
      {/* PlaygroundEntry 使用 useSearchParams（?example=<id>），需 Suspense 邊界以維持 SSG */}
      <Suspense fallback={null}>
        <PlaygroundEntry />
      </Suspense>
    </>
  )
}
