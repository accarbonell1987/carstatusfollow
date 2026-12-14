import { ThemeProvider } from '@core/shared/providers';
import { Toaster, TooltipProvider } from '@core/ui';
import type { Metadata } from 'next';
import localFont from 'next/font/local';

import { ShowcaseNav } from '@/components/showcase-nav';
import { ServicesProvider } from '@/providers/ServicesProvider';

import './globals.css';

// Bundled with next/font/local, not next/font/google: next/font/google downloads the
// fonts while building, and a Docker build in CI that cannot reach Google Fonts fails
// the whole deploy. Variable fonts, OFL (see fonts/).
const inter = localFont({
  src: './fonts/inter-variable.ttf',
  weight: '100 900',
  variable: '--font-sans',
  display: 'swap',
});

const sora = localFont({
  src: './fonts/sora-variable.ttf',
  weight: '100 800',
  variable: '--font-display',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Pixel Studio - Creative Design Agency',
  description: 'Vibrant creative theme example',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} ${sora.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
          defaultColorTheme="zinc"
        >
          <TooltipProvider>
            <ServicesProvider>
              <ShowcaseNav />
              {children}
              <Toaster />
            </ServicesProvider>
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
