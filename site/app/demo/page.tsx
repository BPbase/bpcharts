import { pageMetadata } from '@/lib/seo'
import { Suspense } from 'react'
// import { GalleryNav } from '@/components/examples/GalleryNav'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { groupExamplesByModule } from '@/lib/examples/registry'
import { ExampleCard } from '@/components/examples/ExampleCard'
import { DemoThemes } from '@/components/examples/DemoThemes'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Demo')
  return pageMetadata('/demo', t('title'), t('description'))
}

export default async function DemoPage() {
  const t = await getTranslations('Demo')

  const modules = groupExamplesByModule()
  return (
    // 寬度與 SiteHeader 的 container 一致（max-w-site + px-4 md:px-6）
    <div className="w-full max-w-site mx-auto px-4 md:px-6 py-16">
      <div className="max-w-2xl space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">{t('title')}</h1>
        <p className="text-lg text-muted-foreground">{t('description')}</p>
      </div>

      <Suspense><DemoThemes>
        {/* 右欄原為 Plugin 導覽（GalleryNav）。範例精簡後暫時移除，保留欄寬讓左側卡片不整個展開；圖表增加後再考慮加回。 */}
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_12rem] lg:gap-6">
          {/* <GalleryNav modules={modules.map(m => ({ name: m.name, plugins: m.groups.map(g => g.plugin) }))} /> */}
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            {modules.map(m => (
              <section key={m.name} id={'module-' + m.name} className="mb-12 scroll-mt-24">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 className="font-mono text-xl font-bold tracking-tight">@bpcharts/{m.name}</h2>
                  <span className="flex flex-wrap gap-1.5">
                    {m.dataFormats.map(format => (
                      <span key={format} className="rounded-full border bg-muted/50 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                        {format}
                      </span>
                    ))}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{t(`Packages.${m.name}`)}</p>
                <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[120.0625rem]:grid-cols-6">
                  {m.groups.flatMap(({ examples }) => examples).map((spec) => {
                    const title = t(`Examples.${spec.titleKey}`)
                    return (
                      <ExampleCard
                        key={spec.id}
                        spec={spec}
                        title={title}
                        openLabel={t('openInPlayground', { title })}
                      />
                    )
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </DemoThemes></Suspense>
    </div>
  )
}
