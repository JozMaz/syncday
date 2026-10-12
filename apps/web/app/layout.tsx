import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/Footer';
import { Header } from '@/components/Header';
import { RevealObserver } from '@/components/RevealObserver';
import { site } from '@/lib/site';
import './globals.css';

const description =
  'Syncday lays your day out in blocks of time and shares the plans that matter with your family, team or club. A day planner for iPhone, with widgets, Lock Screen focus and formatted notes.';

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: 'Syncday — Your day, in sync', template: '%s — Syncday' },
  description,
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-64.png', type: 'image/png', sizes: '64x64' },
    ],
    apple: '/apple-touch-icon.png',
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: site.name,
    title: 'Syncday — Your day, in sync',
    description: 'A day planner for iPhone. Plan in blocks of time and share it with your family, team or club.',
    images: [{ url: '/og.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { themeColor: '#fbfbfd' };

/** Set before first paint, so content that reveals on scroll starts hidden only when scripts run. */
const markScripted = "document.documentElement.classList.add('js')";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script dangerouslySetInnerHTML={{ __html: markScripted }} />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <RevealObserver />
      </body>
    </html>
  );
}
