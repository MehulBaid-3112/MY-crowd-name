import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'Campus Crowd Tracker | Smart Campus Crowd Management',
  description:
    'Live occupancy tracking across campus locations: Mess, Bus Stop, Lecture Hall, and Ground.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-screen bg-[#080c14] text-zinc-100 selection:bg-blue-500/30">
        {children}
      </body>
    </html>
  );
}
