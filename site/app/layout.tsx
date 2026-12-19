import { siteUrl } from '@/lib/seo'
import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getMessages } from 'next-intl/server'
import { locale } from '@/lib/i18n/routing'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { SiteFooter } from '@/components/layout/SiteFooter'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'BPCharts',
    template: '%s | BPCharts',
  },
  description: '藍星球資訊圖表：熱詞、聲量、評價與關聯，建立在 @orbcharts/core 之上。',
  keywords: ['chart', 'visualization', 'social listening', 'javascript', 'bpcharts', 'orbcharts'],
  metadataBase: new URL(siteUrl),
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const messages = await getMessages()
  return (
    <html lang="zh-Hant-TW" suppressHydrationWarning>
      <body className="min-h-screen flex flex-col bg-background text-foreground font-sans antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
