'use client';

import {
  CautionRule,
  Panel,
  SectionLabel,
  SeverityTag,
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
import { Button, Input, Select, SelectItem, Switch } from '@heroui/react';
import { RiSearchLine } from '@remixicon/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

type Cluster = BackendDto['VulnerabilityClusterDto'];

type CursorMeta = {
  hasNext?: boolean;
  hasPrev?: boolean;
  nextCursor?: null | string;
  prevCursor?: null | string;
  total?: null | number;
};

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'none'];

export default function VulnerabilitiesClient(props: {
  initial: {
    affectedOnly: boolean;
    limit: number;
    q: string;
    severity: string[];
    status: string;
  };
  items: Cluster[];
  meta?: CursorMeta;
}) {
  const { initial, items, meta } = props;
  const router = useRouter();
  const sp = useSearchParams();
  const sort = useTableSort('createdAt', 'desc');

  const [q, setQ] = useState(initial.q);
  const [status, setStatus] = useState<string>(initial.status);
  const [severity, setSeverity] = useState<Set<string>>(
    new Set(initial.severity),
  );
  const [affectedOnly, setAffectedOnly] = useState(initial.affectedOnly);

  function buildParams(): URLSearchParams {
    const p = new URLSearchParams();
    p.set('limit', String(initial.limit));
    if (status) p.set('status', status);
    for (const s of severity) p.append('severity', s);
    if (q.trim()) p.set('q', q.trim());
    if (!affectedOnly) p.set('affected', 'all');
    const s = sp.get('sort');
    if (s) p.set('sort', s);
    return p;
  }
  function navigate() {
    router.push(`/vulnerabilities?${buildParams().toString()}`);
  }
  function clear() {
    setQ('');
    setStatus('');
    setSeverity(new Set());
    setAffectedOnly(true);
    router.push('/vulnerabilities');
  }

  // Infinite scroll: first page is server-rendered; further pages append on
  // scroll. Restarts when the query (URL) changes.
  const search = sp.toString();
  const infinite = useInfiniteList<Cluster>({
    initial: { data: items, meta },
    resetKey: search,
    fetchMore: (cursor) =>
      fetchInfinitePage<Cluster>('/api/v1/vulnerabilities', search, cursor),
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Vulnerabilities
        </h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          {affectedOnly
            ? 'Canonical vulnerabilities affecting your repositories'
            : 'All canonical vulnerabilities (full imported advisory corpus)'}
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Input
            aria-label="Search canonical id"
            placeholder="CVE / GHSA …"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && navigate()}
            startContent={
              <RiSearchLine className="w-4 h-4 text-[var(--fd-muted)]" />
            }
            size="sm"
            radius="sm"
            variant="bordered"
          />
          <Select
            aria-label="Status"
            placeholder="Status"
            size="sm"
            radius="sm"
            variant="bordered"
            selectedKeys={status ? [status] : []}
            onSelectionChange={(k) =>
              setStatus((Array.from(k)[0] as string) || '')
            }
          >
            <SelectItem key="active">active</SelectItem>
            <SelectItem key="resolved">resolved</SelectItem>
          </Select>
          <Select
            aria-label="Severity"
            placeholder="Severity"
            size="sm"
            radius="sm"
            variant="bordered"
            selectionMode="multiple"
            selectedKeys={severity}
            onSelectionChange={(k) =>
              setSeverity(new Set(Array.from(k) as string[]))
            }
          >
            {SEVERITIES.map((s) => (
              <SelectItem key={s}>{s}</SelectItem>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-4 mt-4 flex-wrap">
          <Switch
            size="sm"
            isSelected={affectedOnly}
            onValueChange={setAffectedOnly}
          >
            <span className="fd-label">Affected only</span>
          </Switch>
          <div className="flex-1" />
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
        <div className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.6fr_1fr_90px] gap-3 px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
          <SortHeader
            sortKey="canonicalId"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Vulnerability
          </SortHeader>
          <SortHeader
            sortKey="severity"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Severity
          </SortHeader>
          <SortHeader
            sortKey="status"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Status
          </SortHeader>
          <SortHeader
            sortKey="maxBaseScore"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
            align="right"
          >
            CVSS
          </SortHeader>
          <SortHeader
            sortKey="updatedAt"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Updated
          </SortHeader>
          <span />
        </div>
        {infinite.items.length === 0 ? (
          <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
            No vulnerabilities found.
          </div>
        ) : (
          infinite.items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1.6fr_0.8fr_0.8fr_0.6fr_1fr_90px] gap-3 px-4 py-2.5 items-center border-t border-[var(--fd-divider)] hover:bg-[color-mix(in_srgb,var(--fd-haz)_8%,transparent)]"
            >
              <span
                className="fd-mono font-semibold text-sm truncate"
                title={item.canonicalId}
              >
                {item.canonicalId}
              </span>
              <span>
                <SeverityTag severity={item.severity} />
              </span>
              <span>
                <Tag
                  color={
                    item.status === 'active'
                      ? 'var(--fd-crit)'
                      : 'var(--fd-low)'
                  }
                >
                  {item.status}
                </Tag>
              </span>
              <span className="fd-mono text-xs text-right">
                {item.maxBaseScore ?? '-'}
              </span>
              <span
                className="fd-mono text-[11px] text-[var(--fd-muted)]"
                suppressHydrationWarning
              >
                {formatMadridDateTime(item.updatedAt)}
              </span>
              <span className="text-right">
                <Button
                  as={Link}
                  href={`/vulnerabilities/${item.id}`}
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
