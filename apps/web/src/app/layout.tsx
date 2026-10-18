import { ThemeProvider } from '@core/shared/providers';
import { Toaster, TooltipProvider } from '@core/ui';
import type { Metadata } from 'next';
import localFont from 'next/font/local';

import { ServicesProvider } from '@/providers/services-provider';

import './globals.css';

const inter = localFont({
  src: './fonts/inter-variable.ttf',
  weight: '100 900',
  variable: '--font-sans',
  display: 'swap',
});

const sora = localFont({
  src: './fonts/sora-variable.ttf',
  variable: '--font-display',
  weight: '100 800',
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
            <ServicesProvider>{children}</ServicesProvider>
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
