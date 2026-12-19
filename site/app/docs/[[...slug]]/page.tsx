import { pageMetadata } from '@/lib/seo'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { compileMDX } from 'next-mdx-remote/rsc'
import remarkGfm from 'remark-gfm'
import rehypeSlug from 'rehype-slug'
import rehypePrettyCode from 'rehype-pretty-code'
import { getDoc, getDocSlugs, type DocFrontmatter } from '@/lib/docs'
import { mdxComponents } from '@/components/mdx-components'

interface Props {
  params: Promise<{ slug?: string[] }>
}

export function generateStaticParams() {
  return getDocSlugs().map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug = [] } = await params
  const doc = getDoc(slug)
  if (!doc) return {}
  return pageMetadata('/' + ['docs', ...slug].join('/'), doc.frontmatter.title, doc.frontmatter.description)
}

export default async function DocPage({ params }: Props) {
  const { slug = [] } = await params
  const doc = getDoc(slug)
  if (!doc) notFound()

  const { content } = await compileMDX<DocFrontmatter>({
    source: doc.content,
    components: mdxComponents,
    options: {
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypePrettyCode,
            { theme: 'github-dark', keepBackground: true },
          ],
        ],
      },
    },
  })

  return (
    <article className="prose prose-zinc dark:prose-invert max-w-3xl prose-headings:scroll-mt-20 prose-table:text-sm">
      {content}
    </article>
  )
}
