import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import '@stellargenesis/renderer/fonts.css';
import 'animate.css';
import 'katex/dist/katex.min.css';
import { ThemeProvider } from '@/lib/hooks/use-theme';
import { I18nProvider } from '@/lib/hooks/use-i18n';
import { Toaster } from '@/components/ui/sonner';
import { ServerProvidersInit } from '@/components/server-providers-init';
import { AccessCodeGuard } from '@/components/access-code-guard';

const inter = localFont({
  src: '../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  variable: '--font-sans',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: '星衍 EduAgent',
  description: '面向高校课程的个性化资源生成与学习多智能体系统。',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
  // Matches the app's dark shell so the Android status/navigation bars blend in
  // (Chrome and Android WebView wrappers such as PakePlus read this).
  themeColor: '#070a16',
  colorScheme: 'dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${inter.variable} dark`} style={{ colorScheme: 'dark' }}>
      <body
        className={`${GeistSans.variable} ${GeistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <ThemeProvider>
          <I18nProvider>
            <ServerProvidersInit />
            <AccessCodeGuard>{children}</AccessCodeGuard>
            {/* On phones a top-center toast spans the full width and sat on top of
                the page header (back / settings / export), swallowing taps until
                it faded. Drop it below the header there. */}
            <Toaster
              position="top-center"
              mobileOffset={{ top: 'calc(env(safe-area-inset-top, 0px) + 84px)' }}
            />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
