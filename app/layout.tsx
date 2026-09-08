import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  icons: { icon: '/favicon.svg' },
  title: 'VOID SURVIVOR — 함선 생존 프로토콜',
  description:
    '마우스로 조준하고 WASD로 살아남으세요. 무기를 모으고 성장하는 우주선 무한 생존 게임.',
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
