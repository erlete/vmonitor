import {
  Bar,
  CautionRule,
  Panel,
  SectionLabel,
  Tag,
} from '@/components/foundry';
import { DashboardAutoRefresh } from '@/components/dashboard-auto-refresh';
import { backendClient } from '@/lib/backend/client';
import type { BackendDto } from '@/types/backend';
import Link from 'next/link';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type Summary = BackendDto['DashboardSummaryDto'];
type Sla = BackendDto['SlaSummaryDto'];

function sev(summary: Summary, s: string): number {
  return summary.bySeverity.find((x) => x.severity === s)?.count ?? 0;
}
function reach(summary: Summary, name: string): number {
  return summary.byReachability.find((x) => x.name === name)?.count ?? 0;
}

const REACH_LABEL: Record<string, string> = {
  function_reachable: 'reachable',
  package_reachable: 'pkg reachable',
  unreachable: 'unreachable',
  unknown: 'unknown',
};

// Canonical sets rendered in full (zero-filled) so the breakdown layout is
// stable as new ecosystems/classes start appearing.
const ALL_ECOSYSTEMS = [
  'npm',
  'PyPI',
  'Go',
  'crates.io',
  'Maven',
  'RubyGems',
  'NuGet',
];
const ALL_REACHABILITY = [
  'function_reachable',
  'package_reachable',
  'unreachable',
  'unknown',
];

/** Merge a {name,count}[] onto a canonical ordered set (extras appended). */
function mergeCounts(
  canonical: string[],
  rows: { count: number; name: string }[],
): { count: number; name: string }[] {
  const byName = new Map(rows.map((r) => [r.name, r.count]));
  const out = canonical.map((name) => ({ count: byName.get(name) ?? 0, name }));
  for (const r of rows) {
    if (!canonical.includes(r.name)) out.push(r);
  }
  return out;
}

const QUICK = [
  {
    desc: 'Open findings with reachability + EPSS',
    href: '/findings',
    title: 'Findings',
  },
  {
    desc: 'Canonical vulnerabilities (clusters)',
    href: '/vulnerabilities',
    title: 'Vulnerabilities',
  },
  {
    desc: 'Suppressions & VEX statements',
    href: '/suppressions',
    title: 'Suppressions',
  },
  {
    desc: 'Findings per environment & scope',
    href: '/environments',
    title: 'Environments',
  },
];

export default async function HomePage() {
  const [summaryRes, slaRes] = await Promise.all([
    backendClient.GET('/dashboard/summary', {}),
    backendClient.GET('/dashboard/sla', {}),
  ]);

  const summary: Summary = summaryRes.data ?? {
    affectedClusters: 0,
    affectedPackages: 0,
    affectedScopes: 0,
    affectedWorkflows: 0,
    byEcosystem: [],
    byReachability: [],
    bySeverity: [],
    fixableOpen: 0,
    totalOpen: 0,
  };
  const sla: null | Sla = slaRes.data ?? null;

  const ecoRows = mergeCounts(ALL_ECOSYSTEMS, summary.byEcosystem);
  const reachRows = mergeCounts(ALL_REACHABILITY, summary.byReachability);
  const ecoMax = Math.max(1, ...ecoRows.map((e) => e.count));
  const reachMax = Math.max(1, ...reachRows.map((r) => r.count));
  const criticalBreached =
    sla?.bySeverity.find((b) => b.severity === 'critical')?.breached ?? 0;

  // Reachability coverage: how many open findings actually got a verdict.
  // npm/TS uses import-graph reachability; Go & Rust use call-graph analysis.
  // "unknown" = a repo that hasn't been reachability-analyzed yet.
  const reachUnknown = reach(summary, 'unknown');
  const reachAnalyzed = Math.max(0, summary.totalOpen - reachUnknown);
  const reachUnreachable = reach(summary, 'unreachable');

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <DashboardAutoRefresh />
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Security</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          Open findings across {summary.affectedWorkflows} environments ·{' '}
          {summary.affectedScopes} scopes
        </p>
      </header>
      <CautionRule className="mt-3 mb-6" />

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Panel
          elevated
          className="p-4"
        >
          <SectionLabel>Open findings</SectionLabel>
          <div className="fd-mono text-3xl font-extrabold tracking-tight mt-1">
            {summary.totalOpen.toLocaleString()}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Tag
              color="var(--fd-med)"
              title="Findings with a known fixed version available to upgrade to"
            >
              {summary.fixableOpen.toLocaleString()} fixable
            </Tag>
            <Tag
              color="var(--fd-none)"
              title="Distinct vulnerabilities (CVE/GHSA) these findings map to — many findings can share one advisory"
            >
              {summary.affectedClusters.toLocaleString()} distinct CVEs
            </Tag>
          </div>
          <p className="text-[11px] text-[var(--fd-muted)] mt-2 leading-snug">
            One finding = one package affected by one advisory in one
            environment.
          </p>
        </Panel>

        <Panel className="p-4">
          <SectionLabel>Critical</SectionLabel>
          <div
            className="fd-mono text-3xl font-extrabold tracking-tight mt-1"
            style={{ color: 'var(--fd-crit)' }}
          >
            {sev(summary, 'critical').toLocaleString()}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Tag
              color="var(--fd-crit)"
              title="Critical findings older than the 7-day remediation target (SLA = the deadline to fix, by severity)"
            >
              {criticalBreached} past 7-day SLA
            </Tag>
          </div>
        </Panel>

        <Panel className="p-4">
          <SectionLabel>High</SectionLabel>
          <div
            className="fd-mono text-3xl font-extrabold tracking-tight mt-1"
            style={{ color: 'var(--fd-high)' }}
          >
            {sev(summary, 'high').toLocaleString()}
          </div>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Tag
              color="var(--fd-high)"
              dot={false}
              title="High-severity remediation target: fix within 30 days"
            >
              30-day SLA
            </Tag>
          </div>
        </Panel>

        <Panel className="p-4">
          <SectionLabel>Reachability analyzed</SectionLabel>
          <div className="fd-mono text-3xl font-extrabold tracking-tight mt-1">
            {reachAnalyzed.toLocaleString()}
            <span className="text-sm text-[var(--fd-muted)]">
              {' / '}
              {summary.totalOpen.toLocaleString()}
            </span>
          </div>
          <div className="flex gap-2 mt-2 flex-wrap">
            <Link href="/findings?reachability=unreachable">
              <Tag
                color="var(--fd-none)"
                tinted={false}
                dot={false}
                dashed
                title="Analyzed: not imported by your first-party code or any reachable dependency — safe to deprioritize"
              >
                {reachUnreachable.toLocaleString()} unreachable
              </Tag>
            </Link>
          </div>
          <p className="text-[11px] text-[var(--fd-muted)] mt-2 leading-snug">
            npm/TS uses import-graph analysis; Go &amp; Rust use call-graph.
            “Unknown” = repo not analyzed yet.
          </p>
        </Panel>
      </div>

      {/* Breakdown */}
      <SectionLabel
        marker
        className="mt-8 mb-2.5"
      >
        breakdown
      </SectionLabel>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <Panel className="p-4">
          <SectionLabel className="mb-1.5">By ecosystem</SectionLabel>
          {ecoRows.map((e) => (
            <Bar
              key={e.name}
              name={e.name}
              value={e.count}
              max={ecoMax}
            />
          ))}
        </Panel>
        <Panel className="p-4">
          <SectionLabel className="mb-1.5">By reachability</SectionLabel>
          {reachRows.map((r) => (
            <Bar
              key={r.name}
              name={REACH_LABEL[r.name] ?? r.name}
              value={r.count}
              max={reachMax}
              amber={
                r.name === 'function_reachable' || r.name === 'unreachable'
              }
            />
          ))}
          <p className="text-[11px] text-[var(--fd-muted)] mt-2 leading-snug">
            Is the vulnerable package actually used by your code?{' '}
            <b>reachable</b> = vulnerable function called (Go/Rust) ·{' '}
            <b>pkg reachable</b> = package imported by first-party code ·{' '}
            <b>unreachable</b> = analyzed, not imported → deprioritize ·{' '}
            <b>unknown</b> = not analyzed yet.
          </p>
        </Panel>
      </div>

      {/* Attention */}
      {sla && sla.totalBreached > 0 ? (
        <>
          <SectionLabel
            marker
            className="mt-8 mb-2.5"
          >
            attention
          </SectionLabel>
          <Link
            href="/findings?severity=critical"
            className="block"
          >
            <div
              className="flex overflow-hidden fd-shadow"
              style={{
                border: '1.5px solid var(--fd-crit)',
                borderRadius: 2,
                background:
                  'color-mix(in srgb, var(--fd-crit) 7%, transparent)',
              }}
            >
              <div
                aria-hidden
                style={{
                  width: 8,
                  flex: '0 0 auto',
                  background:
                    'repeating-linear-gradient(45deg, var(--fd-haz-ink) 0 7px, var(--fd-haz) 7px 14px)',
                }}
              />
              <div className="px-4 py-3">
                <h4
                  className="font-semibold"
                  style={{ color: 'var(--fd-crit)' }}
                >
                  {sla.totalBreached.toLocaleString()} findings past SLA
                </h4>
                <p className="text-sm text-[var(--fd-muted)] mt-0.5">
                  {criticalBreached} critical breaches (7-day window). Review
                  and remediate or suppress with justification.
                </p>
              </div>
            </div>
          </Link>
        </>
      ) : null}

      {/* Quick access */}
      <SectionLabel
        marker
        className="mt-8 mb-2.5"
      >
        shortcuts
      </SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {QUICK.map((q) => (
          <Link
            key={q.href}
            href={q.href}
          >
            <Panel className="p-4 h-full transition-colors hover:bg-[color-mix(in_srgb,var(--fd-haz)_10%,transparent)]">
              <div className="font-semibold">{q.title}</div>
              <p className="text-sm text-[var(--fd-muted)] mt-1">{q.desc}</p>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}
