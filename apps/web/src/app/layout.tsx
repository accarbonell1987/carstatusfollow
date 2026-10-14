import { ThemeProvider } from '@core/shared/providers';
import { Toaster, TooltipProvider } from '@core/ui';
import type { Metadata } from 'next';
import { Inter, Sora } from 'next/font/google';

import { ServicesProvider } from '@/providers/services-provider';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const sora = Sora({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CarStatus',
  description: 'Historial de mantenimiento y turnos para talleres',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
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
              {children}
            </ServicesProvider>
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
