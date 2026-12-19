import { buildNav } from '@/lib/docs'
import { DocsSidebar } from '@/components/docs/DocsSidebar'

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  const sections = buildNav()

  return (
    <div className="w-full max-w-site mx-auto md:flex md:gap-8 md:px-6">
      <DocsSidebar sections={sections} />
      <div className="min-w-0 flex-1 px-4 py-8 md:px-0 md:py-10">{children}</div>
    </div>
  )
}
