'use client';

import {
  CautionRule,
  Panel,
  ReachabilityTag,
  SectionLabel,
  SeverityTag,
  SortHeader,
} from '@/components/foundry';
import { InfiniteFooter } from '@/components/infinite-footer';
import { useTableSort } from '@/components/use-table-sort';
import {
  fetchInfinitePage,
  useInfiniteList,
} from '@/lib/pagination/use-infinite-list';
import type { BackendDto } from '@/types/backend';
import { Button, Input, Select, SelectItem, Switch } from '@heroui/react';
import { RiSearchLine } from '@remixicon/react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

type Finding = BackendDto['CurrentFindingDto'];

type CursorMeta = {
  hasNext?: boolean;
  hasPrev?: boolean;
  nextCursor?: null | string;
  prevCursor?: null | string;
  total?: null | number;
};

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'none'];
const ECOSYSTEMS = [
  'npm',
  'PyPI',
  'Go',
  'crates.io',
  'Maven',
  'RubyGems',
  'NuGet',
];
const REACHABILITIES = [
  { key: 'function_reachable', label: 'reachable' },
  { key: 'package_reachable', label: 'pkg reachable' },
  { key: 'unknown', label: 'unknown' },
  { key: 'unreachable', label: 'unreachable' },
];

function epssText(epss: null | number | undefined): {
  bold: boolean;
  text: string;
} {
  if (epss === null || epss === undefined) return { bold: false, text: '-' };
  return { bold: epss >= 0.5, text: epss.toFixed(2) };
}

export default function FindingsClient(props: {
  initial: {
    ecosystem: string[];
    fixable: boolean;
    limit: number;
    q: string;
    reachability: string[];
    severity: string[];
  };
  items: Finding[];
  meta?: CursorMeta;
}) {
  const { initial, items, meta } = props;
  const router = useRouter();
  const sp = useSearchParams();
  const sort = useTableSort('firstSeenAt', 'desc');

  const [q, setQ] = useState(initial.q);
  const [severity, setSeverity] = useState<Set<string>>(
    new Set(initial.severity),
  );
  const [ecosystem, setEcosystem] = useState<Set<string>>(
    new Set(initial.ecosystem),
  );
  const [reachability, setReachability] = useState<Set<string>>(
    new Set(initial.reachability),
  );
  const [fixable, setFixable] = useState(initial.fixable);

  function buildParams(): URLSearchParams {
    const p = new URLSearchParams();
    p.set('limit', String(initial.limit));
    for (const s of severity) p.append('severity', s);
    for (const e of ecosystem) p.append('ecosystem', e);
    for (const r of reachability) p.append('reachability', r);
    if (fixable) p.set('fixable', 'true');
    if (q.trim()) p.set('q', q.trim());
    const s = sp.get('sort');
    if (s) p.set('sort', s);
    return p;
  }
  function navigate() {
    router.push(`/findings?${buildParams().toString()}`);
  }
  function clear() {
    setQ('');
    setSeverity(new Set());
    setEcosystem(new Set());
    setReachability(new Set());
    setFixable(false);
    router.push('/findings');
  }

  // Infinite scroll: first page is server-rendered (items/meta); further pages
  // load on scroll and append. Restarts when the query (URL) changes.
  const search = sp.toString();
  const infinite = useInfiniteList<Finding>({
    initial: { data: items, meta },
    resetKey: search,
    fetchMore: (cursor) =>
      fetchInfinitePage<Finding>('/api/v1/findings', search, cursor),
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="flex items-end justify-between pt-2">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Findings</h1>
          <p className="text-[var(--fd-muted)] text-sm mt-1">
            Open findings · per package × advisory, with reachability &amp; EPSS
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
        </div>
      </header>
      <CautionRule className="mt-3 mb-6" />

      {/* Filters */}
      <Panel className="p-4 mb-5">
        <SectionLabel
          marker
          className="mb-3"
        >
          Filters
        </SectionLabel>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          <Input
            aria-label="Search package name"
            placeholder="package name…"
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
          <Select
            aria-label="Ecosystem"
            placeholder="Ecosystem"
            size="sm"
            radius="sm"
            variant="bordered"
            selectionMode="multiple"
            selectedKeys={ecosystem}
            onSelectionChange={(k) =>
              setEcosystem(new Set(Array.from(k) as string[]))
            }
          >
            {ECOSYSTEMS.map((e) => (
              <SelectItem key={e}>{e}</SelectItem>
            ))}
          </Select>
          <Select
            aria-label="Reachability"
            placeholder="Reachability"
            size="sm"
            radius="sm"
            variant="bordered"
            selectionMode="multiple"
            selectedKeys={reachability}
            onSelectionChange={(k) =>
              setReachability(new Set(Array.from(k) as string[]))
            }
          >
            {REACHABILITIES.map((r) => (
              <SelectItem key={r.key}>{r.label}</SelectItem>
            ))}
          </Select>
        </div>
        <div className="flex items-center gap-4 mt-4 flex-wrap">
          <Switch
            size="sm"
            isSelected={fixable}
            onValueChange={setFixable}
          >
            <span className="fd-label">Fixable only</span>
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

      {/* Table */}
      <Panel className="p-0 overflow-hidden">
        <div className="grid grid-cols-[1.7fr_0.8fr_1fr_1fr_70px_72px] gap-3 px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
          <SortHeader
            sortKey="packageName"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Package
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
            sortKey="reachability"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Reachability
          </SortHeader>
          <SortHeader
            sortKey="canonicalId"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
          >
            Advisory
          </SortHeader>
          <SortHeader
            sortKey="epss"
            activeKey={sort.key}
            dir={sort.dir}
            onSort={sort.onSort}
            align="right"
          >
            EPSS
          </SortHeader>
          <span />
        </div>
        {infinite.items.length === 0 ? (
          <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
            No findings match these filters.
          </div>
        ) : (
          infinite.items.map((f) => {
            const dim = f.reachability === 'unreachable';
            const e = epssText(f.epss);
            return (
              <div
                key={f.findingId}
                className="grid grid-cols-[1.7fr_0.8fr_1fr_1fr_70px_72px] gap-3 px-4 py-2.5 items-center border-t border-[var(--fd-divider)] hover:bg-[color-mix(in_srgb,var(--fd-haz)_8%,transparent)]"
                style={dim ? { opacity: 0.62 } : undefined}
              >
                <span
                  className="fd-mono font-semibold text-sm truncate"
                  title={f.packageName}
                >
                  {f.packageName}
                  <span className="block fd-mono font-normal text-[11px] text-[var(--fd-muted)]">
                    {f.detectedVersion ?? '-'} · {f.ecosystem}
                  </span>
                </span>
                <span>
                  <SeverityTag severity={f.severity} />
                </span>
                <span>
                  <ReachabilityTag reachability={f.reachability} />
                </span>
                <span
                  className="fd-mono text-xs text-[var(--fd-muted)] truncate"
                  title={f.canonicalId}
                >
                  {f.canonicalId}
                </span>
                <span className="fd-mono text-xs text-right">
                  {e.bold ? <b>{e.text}</b> : e.text}
                </span>
                <span className="text-right">
                  <Link
                    href={`/suppressions?scope=finding&findingId=${f.findingId}&clusterId=${f.clusterId}&label=${encodeURIComponent(
                      f.canonicalId,
                    )}`}
                    className="fd-mono text-[11px] uppercase tracking-wide text-[var(--fd-muted)] hover:text-[var(--fd-ink)] underline-offset-2 hover:underline"
                  >
                    suppress
                  </Link>
                </span>
              </div>
            );
          })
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
