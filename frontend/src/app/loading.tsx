import { PageLoading } from '@/components/foundry';

/**
 * Default route loading state - the brand loader, shown on navigation to any
 * segment that doesn't provide its own `loading.tsx` (dashboard, findings,
 * suppressions, github-apps). Route-specific files (vulnerabilities,
 * repositories, …) override this with a tailored label.
 */
export default function Loading() {
  return <PageLoading />;
}
