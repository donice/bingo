import './globals.css';
import type { Metadata } from 'next';
import { Fugaz_One, Inter } from 'next/font/google';
import { Toaster } from '@/components/ui/sonner';
import { NavBar } from '@/components/nav-bar';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const fugazOne = Fugaz_One({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-fugaz-one',
});

export const metadata: Metadata = {
  title: 'Strangers Meet — Human Bingo',
  description: 'Meet new people and fill your bingo card at the Strangers Meet event.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#16a37b',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} ${fugazOne.variable}`}>
        <NavBar />
        {children}
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
