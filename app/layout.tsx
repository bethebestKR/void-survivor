import type { Metadata } from 'next';
import './globals.css';
const OG_DESC =
  '냉각 격납이 붕괴했다. 무기를 모으고 성장하며, 이 심연에서 끝까지 살아남아라.';
export const metadata: Metadata = {
  metadataBase: new URL('https://void-survivor.vtr1844.workers.dev'),
  icons: { icon: '/favicon.svg' },
  title: 'VOID SURVIVOR — 시즌 4',
  description:
    '마우스로 조준하고 WASD로 살아남으세요. 무기를 모으고 성장하는 우주선 무한 생존 게임.',
  openGraph: {
    type: 'website',
    siteName: 'VOID SURVIVOR',
    title: 'VOID SURVIVOR — 시즌 4',
    description: OG_DESC,
    url: 'https://void-survivor.vtr1844.workers.dev',
    locale: 'ko_KR',
    images: [
      { url: '/og.png', width: 1200, height: 630, alt: 'VOID SURVIVOR — 시즌 4' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VOID SURVIVOR — 시즌 4',
    description: OG_DESC,
    images: ['/og.png'],
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className="dark">
      <body>{children}</body>
    </html>
  );
}
