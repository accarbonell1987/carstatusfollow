import type { Metadata } from 'next';
import localFont from 'next/font/local';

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

export const metadata: Metadata = {
  title: 'Mono Template Docs',
  description: 'Documentation for the enterprise monorepo template',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>{children}</body>
    </html>
  );
}
