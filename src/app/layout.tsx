import type { Metadata, Viewport } from 'next';
import './globals.css';
import './features.css';
export const metadata: Metadata = {
  title: 'João Felipe Trunks — Lutador e professor',
  description: 'João Felipe Trunks: lutador de MMA e professor de boxe, muay thai e MMA em Porto Velho. Trajetória, lutas e aulas.'
};
export const viewport: Viewport = { themeColor: '#080a0d' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body>{children}</body></html>;
}
