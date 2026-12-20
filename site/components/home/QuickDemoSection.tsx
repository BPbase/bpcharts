import { getTranslations } from 'next-intl/server'
import type { HomeSection } from '@/lib/home-demo-data'
import { Reveal } from './Reveal'
import { ChooseDemo } from './ChooseDemo'

/** 首頁的一段：標題、說明與該段的蛛思圖表展示。 */
export async function QuickDemoSection({ section }: { section: HomeSection }) {
  const t = await getTranslations(`Home.${section}`)

  return (
    <section aria-labelledby={`demo-${section}`} className="pb-16 sm:pb-24 lg:pt-12">
      {/* 手機版右側有「編輯資料」頁籤，第二段起的標題預留位置。 */}
      <Reveal className={section === 'keywords' ? undefined : 'max-lg:pr-6'}>
        <p className="text-sm font-semibold text-brand">{t('eyebrow')}</p>
        <h2 id={`demo-${section}`} className="mt-2 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{t('heading')}</h2>
        <p className="mt-4 max-w-2xl text-pretty leading-relaxed text-muted-foreground">{t('description')}</p>
      </Reveal>
      <div className="mt-7">
        <ChooseDemo section={section} />
      </div>
    </section>
  )
}
