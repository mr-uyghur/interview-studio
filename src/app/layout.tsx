import type { Metadata } from 'next';
import { Inter, JetBrains_Mono, Newsreader } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';
import { CommandPalette } from '@/components/CommandPalette';
import { TopNav } from '@/components/TopNav';
import { getServerStudySnapshot } from '@/study-state/serverSnapshot';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  style: ['normal', 'italic'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Interview Studio — Interactive Technical Interview Workspace',
  description:
    'Interactive engineering interview workspace: editorial lessons, simulations, WASM coding sandboxes, spaced repetition, and company-calibrated guides.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const initialSnapshot = await getServerStudySnapshot();
  const isDark = initialSnapshot.preferences.theme !== 'light';

  return (
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}${isDark ? ' dark' : ''}`}
    >
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <AppProvider initialSnapshot={initialSnapshot}>
          <TopNav />
          <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
          <CommandPalette />
        </AppProvider>
      </body>
    </html>
  );
}
