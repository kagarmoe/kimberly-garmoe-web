import Link from 'next/link'

export function Footer() {
  return (
    <footer className="bg-ink text-cream border-t border-gold/25 mt-auto">
      <div className="px-5 md:px-10 py-10 md:py-12 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-5">
          <Link
            href="/"
            className="font-display font-bold text-lg tracking-tight text-cream no-underline hover:text-gold transition-colors"
          >
            Kimberly Garmoe
          </Link>
          <p className="text-sm text-cream/75 mt-2 max-w-sm leading-relaxed">
            Turning messy technical information into knowledge people and AI systems can actually use.
          </p>
        </div>

        <div className="md:col-span-4">
          <p className="label text-gold mb-3">Site</p>
          <ul className="list-none m-0 p-0 grid grid-cols-2 gap-y-2 gap-x-6 text-sm">
            <li><Link href="/aboutme" className="no-underline text-cream/90 hover:text-gold transition-colors">About</Link></li>
            <li><Link href="/blog" className="no-underline text-cream/90 hover:text-gold transition-colors">Writing</Link></li>
            <li><Link href="/projects" className="no-underline text-cream/90 hover:text-gold transition-colors">Projects</Link></li>
            <li><Link href="/writing-samples" className="no-underline text-cream/90 hover:text-gold transition-colors">Writing samples</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <p className="label text-gold mb-3">Connect</p>
          <ul className="list-none m-0 p-0 space-y-2 text-sm">
            <li><a href="mailto:kagarmoe@gmail.com" className="no-underline text-cream/90 hover:text-gold transition-colors">Email ↗</a></li>
            <li><a href="https://linkedin.com/in/kimberlygarmoe" className="no-underline text-cream/90 hover:text-gold transition-colors">LinkedIn ↗</a></li>
            <li><a href="https://github.com/kagarmoe" className="no-underline text-cream/90 hover:text-gold transition-colors">GitHub ↗</a></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
