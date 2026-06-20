import '@/styles/globals.css';
import { Providers } from '@/app/providers';
import { Navbar } from '@/components/navbar';
import { fontMono, fontSans } from '@/config/fonts';
import { siteConfig } from '@/config/site';
import clsx from 'clsx';
import { Metadata, Viewport } from 'next';

// Favicon is generated from code at app/icon.tsx (Next file-based metadata), so
// no manual `icons` entry is needed here.
export const metadata: Metadata = {
  title: {
    default: `${siteConfig.name} - ${siteConfig.description}`,
    template: `%s - ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export const viewport: Viewport = {
  themeColor: '#E9E7E0',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      suppressHydrationWarning
      lang="en"
      className="light"
    >
      <head />
      <body
        className={clsx(
          'min-h-screen text-foreground bg-background font-sans antialiased',
          fontSans.variable,
          fontMono.variable,
        )}
      >
        <Providers
          themeProps={{
            attribute: 'class',
            defaultTheme: 'light',
            forcedTheme: 'light',
          }}
        >
          <div className="relative flex flex-col h-screen">
            <Navbar />
            <main className="w-full mx-auto max-w-7xl pt-4 flex-grow">
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
