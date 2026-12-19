import { GalleryNav } from '@bpcharts/examples/gallery'
import '@bpcharts/examples/gallery.css'
import { ThemeLab } from '@bpcharts/examples/lab'
import '@bpcharts/examples/style.css'

export default function Home() {
  return <main lang="zh-Hant" className="min-h-screen bg-white">
    <GalleryNav base="/choose"/>
    <ThemeLab />
  </main>
}
