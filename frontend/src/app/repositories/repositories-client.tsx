'use client';

import {
  CautionRule,
  Panel,
  SectionLabel,
  SortHeader,
  Tag,
} from '@/components/foundry';
import { InfiniteFooter } from '@/components/infinite-footer';
import { useTableSort } from '@/components/use-table-sort';
import { formatMadridDateTime } from '@/lib/date/helpers';
import {
  fetchInfinitePage,
  useInfiniteList,
} from '@/lib/pagination/use-infinite-list';
import { BackendDto } from '@/types/backend';
import { Button, Input } from '@heroui/react';
import { RiSearchLine } from '@remixicon/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

type CursorMeta = {
  hasNext?: boolean;
  hasPrev?: boolean;
  nextCursor?: null | string;
  prevCursor?: null | string;
  total?: null | number;
};

export default function RepositoriesClient(props: {
  repositories: BackendDto['RepositoryDto'][];
  meta?: CursorMeta;
  initial: { limit: number; q: string };
}) {
  const { repositories, meta, initial } = props;
  const router = useRouter();
  const sp = useSearchParams();
  const sort = useTableSort('ghPushedAt', 'desc');
  const [q, setQ] = useState(initial.q);

  function buildParams(): URLSearchParams {
    const p = new URLSearchParams();
    p.set('limit', String(initial.limit));
    if (q.trim()) p.set('q', q.trim());
    const s = sp.get('sort');
    if (s) p.set('sort', s);
    return p;
  }
  function navigate() {
    router.push(`/repositories?${buildParams().toString()}`);
  }
  function clear() {
    setQ('');
    router.push('/repositories');
  }

  // Infinite scroll: first page is server-rendered; further pages append on
  // scroll. Restarts when the query (URL) changes.
  const search = sp.toString();
  const infinite = useInfiniteList<BackendDto['RepositoryDto']>({
    initial: { data: repositories, meta },
    resetKey: search,
    fetchMore: (cursor) =>
      fetchInfinitePage<BackendDto['RepositoryDto']>(
        '/api/v1/repositories',
        search,
        cursor,
      ),
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Repositories</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          Repositories monitored for this account
          {meta?.total != null ? (
            <>
              {' · '}
              <span className="fd-mono">
                {meta.total.toLocaleString()}
              </span>{' '}
              total
            </>
          ) : null}
        </p>
      </header>
      <CautionRule className="mt-3 mb-6" />

      <Panel className="p-4 mb-5">
        <SectionLabel
          marker
          className="mb-3"
        >
          Filters
        </SectionLabel>
        <Input
          aria-label="Search repository name"
          placeholder="repository name…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && navigate()}
          startContent={
            <RiSearchLine className="w-4 h-4 text-[var(--fd-muted)]" />
          }
          size="sm"
          radius="sm"
          variant="bordered"
          className="sm:max-w-md"
        />
        <div className="flex items-center justify-end gap-2 mt-4">
          <Button
            color="primary"
            size="sm"
            radius="sm"
            onPress={() => navigate()}
          >
            Apply
          </Button>
          <Button
            variant="bordered"
            size="sm"
            radius="sm"
            onPress={clear}
          >
            Clear
          </Button>
        </div>
      </Panel>

      <Panel className="p-0 overflow-hidden">
        <div className="grid grid-cols-[2fr_0.8fr_1fr_1fr_90px] gap-3 px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
          <SortHeader
            sortKey="ghName"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Repository
          </SortHeader>
          <SortHeader
            sortKey="ignored"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Status
          </SortHeader>
          <SortHeader
            sortKey="ghUpdatedAt"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Updated
          </SortHeader>
          <SortHeader
            sortKey="ghPushedAt"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Last commit
          </SortHeader>
          <span />
        </div>
        {infinite.items.length === 0 ? (
          <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
            No repositories found.
          </div>
        ) : (
          infinite.items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[2fr_0.8fr_1fr_1fr_90px] gap-3 px-4 py-2.5 items-center border-t border-[var(--fd-divider)] hover:bg-[color-mix(in_srgb,var(--fd-haz)_8%,transparent)]"
            >
              <span
                className="fd-mono font-semibold text-sm truncate"
                title={item.ghName}
              >
                {item.ghName}
              </span>
              <span>
                <Tag color={item.ignored ? 'var(--fd-none)' : 'var(--fd-low)'}>
                  {item.ignored ? 'ignored' : 'active'}
                </Tag>
              </span>
              <span
                className="fd-mono text-[11px] text-[var(--fd-muted)]"
                suppressHydrationWarning
              >
                {item.ghUpdatedAt
                  ? formatMadridDateTime(item.ghUpdatedAt)
                  : 'N/A'}
              </span>
              <span
                className="fd-mono text-[11px] text-[var(--fd-muted)]"
                suppressHydrationWarning
              >
                {item.ghPushedAt
                  ? formatMadridDateTime(item.ghPushedAt)
                  : 'N/A'}
              </span>
              <span className="text-right">
                <Button
                  as={Link}
                  href={`/repositories/${item.id}/details`}
                  size="sm"
                  variant="bordered"
                  radius="sm"
                >
                  Details
                </Button>
              </span>
            </div>
          ))
        )}
      </Panel>

      <InfiniteFooter
        sentinelRef={infinite.sentinelRef}
        isLoadingMore={infinite.isLoadingMore}
        hasNext={infinite.hasNext}
        error={infinite.error}
        onRetry={infinite.retry}
        count={infinite.items.length}
      />
    </div>
  );
}
