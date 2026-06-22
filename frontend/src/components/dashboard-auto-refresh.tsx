'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Periodically revalidates the host server component's data via router.refresh().
 * Renders nothing and changes no visible content - just keeps the dashboard live.
 */
export function DashboardAutoRefresh({
  intervalMs = 15000,
}: {
  intervalMs?: number;
}) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), intervalMs);
    return () => clearInterval(t);
  }, [router, intervalMs]);
  return null;
}
