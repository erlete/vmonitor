'use client';

import {
  CautionRule,
  EcosystemTag,
  LogoLoader,
  Panel,
  ReachabilityTag,
  SectionLabel,
  SeverityTag,
  SortHeader,
  TabBar,
  Tag,
} from '@/components/foundry';
import { InfiniteFooter } from '@/components/infinite-footer';
import { formatMadridDateTime } from '@/lib/date/helpers';
import { Button, Input, Select, SelectItem } from '@heroui/react';
import { RiSearchLine } from '@remixicon/react';
import { useCallback, useEffect, useRef, useState } from 'react';

type Totals = {
  critical: number;
  high: number;
  medium: number;
  low: number;
  none: number;
  total: number;
};

type Scope = {
  id: string;
  scopeKey: string;
  ecosystem: string;
  kind: string;
  lockPath: string;
  manifestPath: string;
  updatedAt: string;
  repositoryName: string;
  ref: string;
  totals: Totals;
};

type Finding = {
  findingId: string;
  packageName: string;
  detectedVersion: string | null;
  ecosystem: string;
  severity: string;
  reachability: string;
  canonicalId: string;
  epss: number | null;
  fixedVersion: string | null;
};

type TimelineEvent = {
  id: string;
  detected: boolean;
  stateAfter: string;
  sha: string | null;
  ecosystem: string;
  createdAt: string;
  packageName: null | string;
  canonicalId: null | string;
};

/** Compact colored severity tally, e.g. 5C 67H 41M 16L. */
function SevTotals({ totals }: { totals?: Totals }) {
  if (!totals || totals.total === 0) {
    return <span className="fd-label">no findings</span>;
  }
  const parts = [
    { c: 'var(--fd-crit)', l: 'C', n: totals.critical },
    { c: 'var(--fd-high)', l: 'H', n: totals.high },
    { c: 'var(--fd-med)', l: 'M', n: totals.medium },
    { c: 'var(--fd-low)', l: 'L', n: totals.low },
    { c: 'var(--fd-none)', l: '–', n: totals.none },
  ].filter((p) => p.n > 0);
  return (
    <span className="flex items-center gap-2">
      {parts.map((p) => (
        <span
          key={p.l}
          className="fd-mono text-[11px] font-semibold"
          style={{ color: p.c }}
        >
          {p.n.toLocaleString()}
          {p.l}
        </span>
      ))}
    </span>
  );
}

type CursorMeta = {
  hasNext?: boolean;
  hasPrev?: boolean;
  nextCursor?: null | string;
  prevCursor?: null | string;
  total?: null | number;
};

const ECOSYSTEMS = [
  'npm',
  'PyPI',
  'Go',
  'crates.io',
  'Maven',
  'RubyGems',
  'NuGet',
];

// Rank maps so the client-side findings sort orders by real severity/reachability
// (not enum-alphabetical) - possible here because this table sorts in memory.
const SEV_RANK: Record<string, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};
const REACH_RANK: Record<string, number> = {
  function_reachable: 3,
  package_reachable: 2,
  unknown: 1,
  unreachable: 0,
};

/** The dependency-scope path within the repo (root manifest when scopeKey is "."). */
function scopePath(s: Scope): string {
  if (s.scopeKey && s.scopeKey !== '.') return s.scopeKey;
  return s.manifestPath || s.lockPath || 'root';
}

export default function EnvironmentsPage() {
  // Scope list + filters
  const [scopes, setScopes] = useState<Scope[]>([]);
  const [scopesMeta, setScopesMeta] = useState<CursorMeta>({});
  const [ecosystem, setEcosystem] = useState<Set<string>>(new Set());
  const [q, setQ] = useState('');
  const [appliedEco, setAppliedEco] = useState<string[]>([]);
  const [appliedQ, setAppliedQ] = useState('');
  const [loadingScopes, setLoadingScopes] = useState(false);
  const [loadingMoreScopes, setLoadingMoreScopes] = useState(false);
  const [scopesError, setScopesError] = useState(false);
  const [scopesSentinelVisible, setScopesSentinelVisible] = useState(false);
  const nextScopeCursor = useRef<null | string>(null);
  const loadingScopesRef = useRef(false);

  // Selected scope detail
  const [selected, setSelected] = useState<null | Scope>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [findingsTotal, setFindingsTotal] = useState<null | number>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [tab, setTab] = useState('findings');
  const [fsort, setFsort] = useState<{ dir: 'asc' | 'desc'; key: string }>({
    dir: 'desc',
    key: 'severity',
  });
  function onFsort(key: string) {
    setFsort((s) =>
      s.key !== key
        ? { dir: 'asc', key }
        : { dir: s.dir === 'asc' ? 'desc' : 'asc', key },
    );
  }

  // Scope list loader. `reset` fetches the first page (replacing the list and
  // re-anchoring the selection); `more` appends the next cursor page. Only the
  // first page asks for the (expensive) total.
  const loadScopes = useCallback(
    async (mode: 'more' | 'reset') => {
      if (loadingScopesRef.current) return;
      if (mode === 'more' && !nextScopeCursor.current) return;
      loadingScopesRef.current = true;
      setScopesError(false);
      if (mode === 'reset') setLoadingScopes(true);
      else setLoadingMoreScopes(true);
      try {
        const p = new URLSearchParams();
        p.set('limit', '50');
        if (mode === 'reset') p.set('includeTotal', 'true');
        for (const e of appliedEco) p.append('softEcosystemIn', e);
        if (appliedQ.trim()) p.set('softScopeKeyContains', appliedQ.trim());
        if (mode === 'more' && nextScopeCursor.current)
          p.set('cursor', nextScopeCursor.current);
        const res = await fetch(`/api/v1/environments/scopes?${p}`);
        if (!res.ok) throw new Error(`scopes: ${res.status}`);
        const data = await res.json();
        const items: Scope[] = data.data ?? [];
        const meta: CursorMeta = data.meta ?? {};
        nextScopeCursor.current = meta.hasNext
          ? (meta.nextCursor ?? null)
          : null;
        setScopesMeta((prev) => ({
          ...meta,
          total: mode === 'reset' ? meta.total : prev.total,
        }));
        if (mode === 'reset') {
          setScopes(items);
          setSelected((prev) =>
            prev && items.some((s) => s.id === prev.id)
              ? prev
              : (items[0] ?? null),
          );
        } else {
          setScopes((prev) => [...prev, ...items]);
        }
      } catch (error) {
        console.error('Failed to fetch scopes:', error);
        if (mode === 'more') setScopesError(true);
      } finally {
        loadingScopesRef.current = false;
        setLoadingScopes(false);
        setLoadingMoreScopes(false);
      }
    },
    [appliedEco, appliedQ],
  );

  // Reload from the first page whenever the applied filters change.
  useEffect(() => {
    nextScopeCursor.current = null;
    loadScopes('reset');
  }, [loadScopes]);

  // Infinite scroll: a sentinel below the list drives the next load, chaining
  // while it stays in view and there is more to fetch.
  const scopesObserver = useRef<IntersectionObserver | null>(null);
  const scopesSentinelRef = useCallback((node: HTMLElement | null) => {
    scopesObserver.current?.disconnect();
    if (!node) return;
    scopesObserver.current = new IntersectionObserver(
      (entries) =>
        setScopesSentinelVisible(entries[0]?.isIntersecting ?? false),
      { rootMargin: '250px 0px' },
    );
    scopesObserver.current.observe(node);
  }, []);
  useEffect(() => () => scopesObserver.current?.disconnect(), []);
  useEffect(() => {
    if (
      scopesSentinelVisible &&
      scopesMeta.hasNext &&
      !loadingScopes &&
      !loadingMoreScopes &&
      !scopesError
    ) {
      loadScopes('more');
    }
  }, [
    scopesSentinelVisible,
    scopesMeta.hasNext,
    loadingScopes,
    loadingMoreScopes,
    scopesError,
    loadScopes,
  ]);

  useEffect(() => {
    if (!selected) {
      setFindings([]);
      setFindingsTotal(null);
      setTimeline([]);
      return;
    }
    const id = selected.id;
    (async () => {
      try {
        const [fRes, tRes] = await Promise.all([
          fetch(
            `/api/v1/environments/scopes/${id}/findings?limit=100&includeTotal=true`,
          ),
          fetch(`/api/v1/environments/scopes/${id}/timeline?limit=50`),
        ]);
        const f = await fRes.json();
        const t = await tRes.json();
        setFindings(f.data ?? []);
        setFindingsTotal(f.meta?.total ?? f.data?.length ?? 0);
        setTimeline(t.data ?? []);
      } catch (error) {
        console.error('Failed to fetch scope detail:', error);
      }
    })();
  }, [selected]);

  function applyFilters() {
    setAppliedEco(Array.from(ecosystem));
    setAppliedQ(q);
  }
  function clearFilters() {
    setEcosystem(new Set());
    setQ('');
    setAppliedEco([]);
    setAppliedQ('');
  }

  const sortedFindings = [...findings].sort((a, b) => {
    const val = (f: Finding): number | string => {
      switch (fsort.key) {
        case 'severity':
          return SEV_RANK[f.severity] ?? -1;
        case 'reachability':
          return REACH_RANK[f.reachability] ?? -1;
        case 'epss':
          return f.epss ?? -1;
        case 'canonicalId':
          return f.canonicalId;
        default:
          return f.packageName;
      }
    };
    const av = val(a);
    const bv = val(b);
    const c = av < bv ? -1 : av > bv ? 1 : 0;
    return fsort.dir === 'asc' ? c : -c;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Environments</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          Scan scopes across all environments · findings &amp; timeline per
          dependency scope
          {scopesMeta.total != null ? (
            <>
              {' · '}
              <span className="fd-mono">
                {scopesMeta.total.toLocaleString()}
              </span>{' '}
              scopes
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            aria-label="Search scope key"
            placeholder="scope key / path…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
            startContent={
              <RiSearchLine className="w-4 h-4 text-[var(--fd-muted)]" />
            }
            size="sm"
            radius="sm"
            variant="bordered"
          />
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
        </div>
        <div className="flex items-center justify-end gap-2 mt-4">
          <Button
            color="primary"
            size="sm"
            radius="sm"
            onPress={applyFilters}
          >
            Apply
          </Button>
          <Button
            variant="bordered"
            size="sm"
            radius="sm"
            onPress={clearFilters}
          >
            Clear
          </Button>
        </div>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(320px,420px)_1fr] gap-3.5">
        {/* Scope list */}
        <div>
          <Panel className="p-0 overflow-hidden">
            <div className="px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
              <SectionLabel marker>scopes</SectionLabel>
            </div>
            {loadingScopes ? (
              <div className="flex justify-center py-10">
                <LogoLoader
                  size={44}
                  label="Loading scopes"
                />
              </div>
            ) : scopes.length === 0 ? (
              <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
                No scopes match these filters.
              </div>
            ) : (
              scopes.map((s) => {
                const on = selected?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelected(s)}
                    className="w-full text-left px-4 py-2.5 border-t border-[var(--fd-divider)] first:border-t-0 transition-colors hover:bg-[color-mix(in_srgb,var(--fd-haz)_8%,transparent)]"
                    style={
                      on
                        ? {
                            background:
                              'color-mix(in srgb, var(--fd-haz) 14%, transparent)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="fd-mono text-sm font-semibold truncate"
                        title={s.repositoryName}
                      >
                        {s.repositoryName || '-'}
                        {s.ref ? (
                          <span className="font-normal text-[var(--fd-muted)]">
                            {' · '}
                            {s.ref}
                          </span>
                        ) : null}
                      </span>
                      <EcosystemTag ecosystem={s.ecosystem} />
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span
                        className="fd-mono text-[11px] text-[var(--fd-muted)] truncate"
                        title={`${scopePath(s)} · ${s.lockPath}`}
                      >
                        {scopePath(s)}
                      </span>
                      <SevTotals totals={s.totals} />
                    </div>
                  </button>
                );
              })
            )}
          </Panel>
          <InfiniteFooter
            sentinelRef={scopesSentinelRef}
            isLoadingMore={loadingMoreScopes}
            hasNext={Boolean(scopesMeta.hasNext)}
            error={scopesError}
            onRetry={() => loadScopes('more')}
            count={scopes.length}
          />
        </div>

        {/* Selected scope */}
        <div>
          {selected ? (
            <>
              <Panel className="p-4 mb-3.5">
                <SectionLabel className="mb-1">Selected scope</SectionLabel>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="fd-mono text-base font-semibold"
                    title={selected.repositoryName}
                  >
                    {selected.repositoryName || '-'}
                    {selected.ref ? (
                      <span className="font-normal text-[var(--fd-muted)]">
                        {' · '}
                        {selected.ref}
                      </span>
                    ) : null}
                  </span>
                  <EcosystemTag ecosystem={selected.ecosystem} />
                  <Tag
                    color={
                      findingsTotal && findingsTotal > 0
                        ? 'var(--fd-crit)'
                        : 'var(--fd-none)'
                    }
                    dot={false}
                  >
                    {(
                      findingsTotal ??
                      selected.totals?.total ??
                      0
                    ).toLocaleString()}{' '}
                    findings
                  </Tag>
                </div>
                <div className="mt-2">
                  <SevTotals totals={selected.totals} />
                </div>
                <p className="fd-mono text-[11px] text-[var(--fd-muted)] mt-2">
                  {scopePath(selected)} · manifest: {selected.manifestPath} ·
                  lock: {selected.lockPath} · updated{' '}
                  <span suppressHydrationWarning>
                    {formatMadridDateTime(selected.updatedAt)}
                  </span>
                </p>
              </Panel>

              <TabBar
                className="mb-3.5"
                active={tab}
                onSelect={setTab}
                items={[
                  {
                    key: 'findings',
                    label: `Findings (${findingsTotal ?? findings.length})`,
                  },
                  { key: 'timeline', label: `Timeline (${timeline.length})` },
                ]}
              />

              {tab === 'findings' ? (
                <Panel className="p-0 overflow-hidden">
                  <div className="grid grid-cols-[1.6fr_0.8fr_1fr_1fr_64px] gap-3 px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
                    <SortHeader
                      sortKey="packageName"
                      activeKey={fsort.key}
                      dir={fsort.dir}
                      onSort={onFsort}
                    >
                      Package
                    </SortHeader>
                    <SortHeader
                      sortKey="severity"
                      activeKey={fsort.key}
                      dir={fsort.dir}
                      onSort={onFsort}
                    >
                      Severity
                    </SortHeader>
                    <SortHeader
                      sortKey="reachability"
                      activeKey={fsort.key}
                      dir={fsort.dir}
                      onSort={onFsort}
                    >
                      Reachability
                    </SortHeader>
                    <SortHeader
                      sortKey="canonicalId"
                      activeKey={fsort.key}
                      dir={fsort.dir}
                      onSort={onFsort}
                    >
                      Advisory
                    </SortHeader>
                    <SortHeader
                      sortKey="epss"
                      activeKey={fsort.key}
                      dir={fsort.dir}
                      onSort={onFsort}
                      align="right"
                    >
                      EPSS
                    </SortHeader>
                  </div>
                  {sortedFindings.length === 0 ? (
                    <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
                      No findings in this scope.
                    </div>
                  ) : (
                    sortedFindings.map((f) => (
                      <div
                        key={f.findingId}
                        className="grid grid-cols-[1.6fr_0.8fr_1fr_1fr_64px] gap-3 px-4 py-2.5 items-center border-t border-[var(--fd-divider)]"
                        style={
                          f.reachability === 'unreachable'
                            ? { opacity: 0.62 }
                            : undefined
                        }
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
                          {f.epss != null ? (
                            f.epss >= 0.5 ? (
                              <b>{f.epss.toFixed(2)}</b>
                            ) : (
                              f.epss.toFixed(2)
                            )
                          ) : (
                            '-'
                          )}
                        </span>
                      </div>
                    ))
                  )}
                </Panel>
              ) : (
                <Panel className="p-4">
                  {timeline.length === 0 ? (
                    <p className="text-center text-[var(--fd-muted)] text-sm py-6">
                      No timeline events.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {timeline.map((event) => (
                        <div
                          key={event.id}
                          className="border-l-2 pl-3"
                          style={{
                            borderColor: event.detected
                              ? 'var(--fd-crit)'
                              : 'var(--fd-low)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <Tag
                                color={
                                  event.detected
                                    ? 'var(--fd-crit)'
                                    : 'var(--fd-low)'
                                }
                                dot={false}
                              >
                                {event.detected ? 'detected' : 'resolved'}
                              </Tag>
                              <span
                                className="fd-mono text-sm font-semibold truncate"
                                title={event.packageName ?? ''}
                              >
                                {event.packageName ?? '-'}
                              </span>
                            </div>
                            <span
                              className="fd-mono text-[11px] text-[var(--fd-muted)] whitespace-nowrap"
                              suppressHydrationWarning
                            >
                              {formatMadridDateTime(event.createdAt)}
                            </span>
                          </div>
                          <p className="fd-mono text-[11px] text-[var(--fd-muted)] mt-0.5">
                            {event.canonicalId ?? '-'} · {event.stateAfter}
                            {event.sha ? ` · ${event.sha.slice(0, 7)}` : ''}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </Panel>
              )}
            </>
          ) : (
            <Panel className="p-10 text-center text-[var(--fd-muted)] text-sm">
              Select a scope to see its findings &amp; timeline.
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
