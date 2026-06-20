'use client';

import '@/styles/globals.css';
import { statusActionClass, StatusScreen } from '@/components/foundry';
import { VirusIcon } from '@/components/icons';
import { fontMono, fontSans } from '@/config/fonts';
import clsx from 'clsx';

// global-error replaces the root layout entirely, so it must render its own
// <html>/<body> and pull in the global styles + fonts itself.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html
      lang="en"
      className="light"
    >
      <body
        className={clsx(
          'min-h-screen font-sans antialiased text-[var(--fd-ink)]',
          fontSans.variable,
          fontMono.variable,
        )}
      >
        <StatusScreen
          icon={
            <VirusIcon
              size={104}
              style={{ color: 'var(--fd-haz)' }}
            />
          }
          code="500"
          title="Something went wrong"
          message="The application hit an unexpected error. You can try again, or head back to the dashboard."
          actions={
            <>
              <button
                type="button"
                onClick={() => reset()}
                className={statusActionClass}
              >
                Try again
              </button>
              <a
                href="/"
                className={statusActionClass}
              >
                Back to dashboard
              </a>
            </>
          }
        />
      </body>
    </html>
  );
}
