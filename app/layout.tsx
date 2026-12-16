import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Newsreader, Source_Serif_4 } from "next/font/google";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { Nav } from "@/components/navigation/Nav";
import { Footer } from "@/components/layout/Footer";
import { routeMetadata } from "@/lib/metadata";
import "./globals.css";

const displayFont = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const bodyFont = Source_Serif_4({
  variable: "--font-source-serif",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const monoFont = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: 'Kimberly Garmoe',
    template: '%s — Kimberly Garmoe',
  },
  description: 'Turning messy technical information into knowledge people and AI systems can actually use. Technical knowledge systems, AI agents and developer infrastructure, customer solutions.',
  metadataBase: new URL('https://kimberlygarmoe.com'),
  // Pages set their own canonical; the layout only supplies the share card.
  openGraph: routeMetadata('/').openGraph,
  twitter: { card: 'summary_large_image' },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displayFont.variable} ${bodyFont.variable} ${monoFont.variable} antialiased`}
    >
      <body className="min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:px-4 focus:py-2 focus:bg-gold focus:text-ink label focus:no-underline"
        >
          Skip to main content
        </a>
        <Nav />
        <div id="main-content" tabIndex={-1} className="flex-1">
          {children}
        </div>
        <Footer />
        <Script
          async
          src="https://www.googletagmanager.com/gtm.js?id=GTM-WMQCM997"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Analytics />
      </body>
    </html>
  );
}
