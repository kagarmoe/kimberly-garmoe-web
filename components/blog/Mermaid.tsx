'use client'

import { useEffect, useId, useRef, useState } from 'react'

// The site palette (app/globals.css, docs/color-system.md) as hex: mermaid's
// theme engine computes shades from these, so it needs plain colors, not var().
const palette = {
  paper: '#F6F5F1',
  cream: '#FFFFFF',
  ink: '#162D2C',
  inkMuted: '#416261',
}

export const mermaidConfig = {
  startOnLoad: false,
  securityLevel: 'strict',
  // Without this a broken diagram leaves mermaid's error graphic under the footer.
  suppressErrorRendering: true,
  theme: 'base',
  themeVariables: {
    fontFamily: 'var(--font-source-serif), Georgia, serif',
    fontSize: '15px',
    background: palette.paper,
    primaryColor: palette.cream,
    primaryTextColor: palette.ink,
    primaryBorderColor: palette.ink,
    lineColor: palette.inkMuted,
    textColor: palette.ink,
    clusterBkg: palette.paper,
    clusterBorder: palette.inkMuted,
    // Subgraph titles; mermaid's own CSS colors them under the SVG id, so app CSS cannot.
    titleColor: palette.inkMuted,
    edgeLabelBackground: palette.paper,
    tertiaryColor: palette.paper,
  },
  // Natural size, never shrunk to the column: the card scrolls a wide diagram instead.
  flowchart: { curve: 'basis', padding: 18, nodeSpacing: 44, rankSpacing: 56, useMaxWidth: false },
} as const

/** Draws a Mermaid diagram in the browser; mermaid loads only when a diagram nears the viewport. */
export function Mermaid({ chart }: { chart: string }) {
  const ref = useRef<HTMLDivElement>(null)
  // Fit to column on wide screens; on phones a fitted diagram's text is too small to read.
  const [fitWidth, setFitWidth] = useState(true)
  // mermaid.render needs an id that is valid in a CSS selector.
  const id = `mermaid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  useEffect(() => {
    const el = ref.current
    if (!el) return
    let cancelled = false
    const draw = () =>
      import('mermaid')
        .then(async ({ default: mermaid }) => {
          mermaid.initialize(mermaidConfig)
          const { svg } = await mermaid.render(id, chart)
          if (cancelled || !ref.current) return
          setFitWidth(window.matchMedia('(min-width: 768px)').matches)
          ref.current.innerHTML = svg
        })
        // The diagram's source stays on the page if it cannot be drawn.
        .catch(error => console.error('mermaid:', error))
    // Keep mermaid off the critical path: load it once the diagram is near the viewport.
    const observer = new IntersectionObserver(
      entries => {
        if (!entries.some(e => e.isIntersecting)) return
        observer.disconnect()
        draw()
      },
      { rootMargin: '400px 0px' },
    )
    observer.observe(el)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [chart, id])

  return (
    <div data-mermaid className="not-prose my-10">
      <div className="flex items-center justify-between px-4 py-2 border-b border-line bg-paper/50">
        <span className="label text-ochre" aria-hidden="true">Diagram</span>
        <button
          type="button"
          onClick={() => setFitWidth(v => !v)}
          className="label text-ink-muted hover:text-ochre cursor-pointer bg-transparent border-0 p-0"
        >
          {fitWidth ? 'Natural size' : 'Fit to column'}
        </button>
      </div>
      {/* One tab stop, so keyboard-only readers can scroll a diagram wider than the column.
          The min-height holds space while the source is swapped for the drawing. */}
      <div
        ref={ref}
        tabIndex={0}
        role="region"
        aria-label="Diagram"
        className={`p-6 md:p-8 overflow-x-auto min-h-80 ${fitWidth ? '[&_svg]:!w-full [&_svg]:!h-auto' : ''}`}
      >
        <pre>{chart}</pre>
      </div>
    </div>
  )
}
