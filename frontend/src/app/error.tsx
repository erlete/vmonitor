'use client';

import { statusActionClass, StatusScreen } from '@/components/foundry';
import { VirusIcon } from '@/components/icons';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <StatusScreen
      icon={
        <VirusIcon
          size={104}
          style={{ color: 'var(--fd-haz)' }}
        />
      }
      code="500"
      title="Something went wrong"
      message="An unexpected error occurred while loading this page. You can try again, or head back to the dashboard."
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
  );
}
