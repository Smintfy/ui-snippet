import { Geist_Mono, Inter } from 'next/font/google';

import { TooltipProvider } from '@/components/ui/tooltip';
import { keepPageScroll } from '@/lib/page-scroll';
import type { Metadata } from 'next';
import { cn } from '@/lib/utils';
import { Toaster } from 'sonner';
import './globals.css';

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'snippet',
  description: 'A playground for interaction and motion experiments, by smintfy.',
  openGraph: {
    url: 'https://snippet.smintfy.com',
    siteName: 'Snippet',
    description: 'A playground for interaction and motion experiments, by smintfy.',
    images: [
      {
        url: '/og-thumbnail.png',
        width: 1200,
        height: 630,
        alt: 'Snippet',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@smintfy',
    title: 'Snippet',
    description: 'A playground for interaction and motion experiments, by smintfy.',
    images: ['/og-thumbnail.png'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={cn(inter.variable, geistMono.variable, 'antialiased')}>
        <Toaster duration={6000} />
        <TooltipProvider>
          <div className="styled-scrollbar outline-none" data-scroller tabIndex={-1}>
            {children}
          </div>
          <script dangerouslySetInnerHTML={{ __html: `(${keepPageScroll})()` }} />
        </TooltipProvider>
      </body>
    </html>
  );
}
