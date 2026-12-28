import Link from 'next/link'
import { Page, PageHeader } from '@/components/layout/PageHeader'

export default function NotFound() {
  return (
    <Page>
      <PageHeader eyebrow="404" title="This page isn’t here" subtitle="The link may be old, or the address mistyped." />
      <p className="mb-4">Try one of these instead:</p>
      <ul className="list-none m-0 p-0 space-y-2">
        <li><Link href="/" className="underline">Home</Link></li>
        <li><Link href="/blog" className="underline">Writing</Link></li>
        <li><Link href="/projects" className="underline">Projects</Link></li>
      </ul>
    </Page>
  )
}
