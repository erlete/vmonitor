'use client';

import { LogoLoader } from '@/components/foundry';
import { Button } from '@heroui/react';

/**
 * Footer for an infinite-scroll list: an invisible sentinel (watched by the
 * list hook's IntersectionObserver) followed by the live status — the brand
 * loader while fetching, a quiet end-of-list marker once exhausted, or a retry
 * affordance on failure.
 */
export function InfiniteFooter({
  sentinelRef,
  isLoadingMore,
  hasNext,
  error,
  onRetry,
  count,
}: {
  sentinelRef: (node: HTMLElement | null) => void;
  isLoadingMore: boolean;
  hasNext: boolean;
  error: boolean;
  onRetry: () => void;
  count: number;
}) {
  return (
    <div className="mt-5">
      <div
        ref={sentinelRef}
        aria-hidden
        className="h-px w-full"
      />
      <div className="flex min-h-[64px] flex-col items-center justify-center gap-2 py-6">
        {error ? (
          <>
            <span className="fd-label text-[var(--fd-crit)]">
              Couldn’t load more
            </span>
            <Button
              size="sm"
              radius="sm"
              variant="bordered"
              onPress={onRetry}
            >
              Retry
            </Button>
          </>
        ) : isLoadingMore ? (
          <LogoLoader
            size={40}
            label="Loading more"
          />
        ) : !hasNext && count > 0 ? (
          <span className="fd-label opacity-60">
            {'// end · '}
            {count.toLocaleString()} shown
          </span>
        ) : null}
      </div>
    </div>
  );
}
