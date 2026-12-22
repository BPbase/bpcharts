'use client'

import type { ComponentProps } from 'react'
import { Item as DropdownMenuItem } from '@radix-ui/react-dropdown-menu'
import { Link } from '@/lib/i18n/navigation'

export function ExampleLink({ href, menuItem, ...props }: ComponentProps<typeof Link> & { href: string; menuItem?: boolean }) {
  const link = <Link {...props} href={href} />
  return menuItem ? <DropdownMenuItem asChild>{link}</DropdownMenuItem> : link
}
