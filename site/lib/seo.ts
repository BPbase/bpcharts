import type { Metadata } from 'next'

export const siteUrl = process.env.BPCHARTS_SITE_URL || 'http://localhost:3102' + (process.env.NEXT_PUBLIC_BASE_PATH ?? '')

export function pageMetadata(path: string, title: string, description?: string): Metadata {
  const url = siteUrl + path
  const fullTitle = path ? title + ' | BPCharts' : 'BPCharts — ' + title
  return {
    title: { absolute: fullTitle },
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      type: 'website', siteName: 'BPCharts', url,
      title: fullTitle, description, images: [siteUrl + '/images/logo_light_xl_temp2.png'],
    },
  }
}
