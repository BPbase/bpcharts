import { pageMetadata, siteUrl } from '@/lib/seo'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { HomeDataProvider } from '@/components/home/HomeData'
import { DataTable } from '@/components/home/DataTable'
import { HomeHero } from '@/components/home/HomeHero'
import { QuickDemoSection } from '@/components/home/QuickDemoSection'
import { CtaSection } from '@/components/home/CtaSection'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Home')
  return pageMetadata('', t('subtitle'), t('description'))
}

export default function HomePage() {

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'BPCharts',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Web',
    url: siteUrl,
    offers: { '@type': 'Offer', price: '0' },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HomeHero />
      <HomeDataProvider><div data-demo-grid className="max-lg:relative mx-auto grid w-full max-w-site gap-6 px-4 pt-8 md:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-10 lg:px-8">
        <DataTable />
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <QuickDemoSection section="keywords" />
          <QuickDemoSection section="volume" />
          <QuickDemoSection section="links" />
        </div>
      </div></HomeDataProvider>
      <CtaSection />
    </>
  )
}
