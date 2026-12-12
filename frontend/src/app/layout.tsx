import type { Metadata } from 'next';
import { Poppins, Geist_Mono } from 'next/font/google';
import { AppProviders } from '@/context/AppProviders';
import './globals.css';

const poppins = Poppins({
  variable: '--font-poppins',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'FP-pemweb-K11 — Kantin Kampus Online',
  description: 'Fondasi tech stack aplikasi pemesanan kantin kampus online',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="id"
      className={`${poppins.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen bg-kanpus-ice font-sans text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
