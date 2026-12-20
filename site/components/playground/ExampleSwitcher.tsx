'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ExampleCard } from '@/components/examples/ExampleCard'
import { groupExamplesByModule } from '@/lib/examples/registry'

interface Props {
  currentId: string
  /** 已翻譯的當前範例標題（按鈕顯示用） */
  currentTitle: string
}

/**
 * 範例切換選單 — Header 按鈕開啟 DropdownMenu，
 * 內容與展示頁相同，依套件分區塊列出緊湊卡片（共用 ExampleCard）。
 */
export function ExampleSwitcher({ currentId, currentTitle }: Props) {
  const t = useTranslations('Playground')
  const tDemo = useTranslations('Demo')
  const [open, setOpen] = useState(false)
  const modules = groupExamplesByModule()

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        className="inline-flex min-w-0 items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm font-semibold hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        aria-label={t('selectExample')}
      >
        <span className="truncate">{currentTitle}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="flex max-h-[min(80dvh,var(--radix-dropdown-menu-content-available-height))] w-[min(70rem,94vw)] flex-col gap-0 p-0">
        <header className="border-b px-5 py-4">
          <h2>{t('selectExampleTitle')}</h2>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 pb-5">
          {modules.map(module => (
            <section key={module.name} aria-labelledby={'switcher-' + module.name}>
              {/* 與展示頁相同：同一套件的範例放在同一區塊 */}
              <div className="sticky top-0 z-10 flex flex-wrap items-baseline gap-x-3 gap-y-1 bg-popover pb-2 pt-4">
                <h3 id={'switcher-' + module.name} className="font-mono text-base font-bold tracking-tight">@bpcharts/{module.name}</h3>
                <span className="flex flex-wrap gap-1.5">
                  {module.dataFormats.map(format => (
                    <span key={format} className="rounded-full border bg-muted/50 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {format}
                    </span>
                  ))}
                </span>
              </div>
              {/* 點擊卡片（Link 導航）後關閉 DropdownMenu */}
              <div
                className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
                onClick={() => setOpen(false)}
              >
                {module.groups.flatMap(({ examples }) => examples).map((spec) => {
                  const title = tDemo(`Examples.${spec.titleKey}`)
                  return (
                    <ExampleCard
                      key={spec.id}
                      spec={spec}
                      title={title}
                      openLabel={tDemo('openInPlayground', { title })}
                      variant="compact"
                      selected={spec.id === currentId}
                    />
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
