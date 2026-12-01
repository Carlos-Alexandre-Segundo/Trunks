import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './features.css';
import './ui-motion.css';
import InteractionMotion from '@/components/interaction-motion';
const editorialDisplay = localFont({
  src: '../../public/fonts/BebasNeue-Regular.ttf',
  weight: '400',
  variable: '--font-editorial-display',
  display: 'swap',
  preload: true,
});
const editorialBody = localFont({
  src: '../../public/fonts/Inter-Variable.ttf',
  weight: '100 900',
  variable: '--font-editorial-body',
  display: 'swap',
  preload: true,
});
export const metadata: Metadata = {
  title: 'João Felipe Trunks — Lutador e professor',
  description:
    'João Felipe Trunks: lutador de MMA e professor de boxe, muay thai e MMA em Porto Velho. Trajetória, lutas e aulas.',
};
export const viewport: Viewport = { themeColor: '#060606' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${editorialDisplay.variable} ${editorialBody.variable}`}>
        <InteractionMotion />
        {children}
      </body>
    </html>
  );
}
