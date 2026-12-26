import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/footer';
import { Header, Shell } from '@/components/shell';
import { asset } from '@/lib/media';
import { archivo, bodoni, league } from './fonts';
import './globals.css';

const site = process.env.NEXT_PUBLIC_SITE!, title = 'NOIRÉ', description = 'Outerwear, leather, tailoring, streetwear, shoes, bags and metal, for women and men who don’t mind being looked at.';
export const metadata: Metadata = {
  metadataBase: new URL(site), title: { default: title, template: '%s | NOIRÉ' }, description,
  openGraph: { type: 'website', siteName: title, title, description, images: [{ url: `${site}/share.jpg`, width: 1200, height: 630, alt: 'The word NOIRÉ built as five black towers on a wet floor, with a red accent on the last' }] },
  twitter: { card: 'summary_large_image' }, icons: { icon: asset('/icon.svg') },
};
export const viewport: Viewport = { themeColor: '#060607', colorScheme: 'dark', viewportFit: 'cover' };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${archivo.variable} ${league.variable} ${bodoni.variable}`}><body><a className="skip" href="#main">Skip to content</a><Header /><main id="main" tabIndex={-1}>{children}</main><Footer /><Shell /></body></html>;
}
