'use client';

import { CautionRule, Panel, SectionLabel, Tag } from '@/components/foundry';
import type { BackendDto } from '@/types/backend';
import { useEffect, useRef, useState } from 'react';

type Snapshot = BackendDto['StatusSnapshotDto'];

const POLL_MS = 2000;

function fmtEta(seconds: null | number): string {
  if (seconds === null) return '';
  if (seconds < 60) return `~${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `~${m}m${s ? ` ${s}s` : ''}`;
}

function fmtRate(r: null | number): string {
  return r && r > 0 ? `${Math.round(r)}/s` : '';
}

export default function StatusClient({ initial }: { initial: Snapshot }) {
  const [snap, setSnap] = useState<Snapshot>(initial);
  const [stale, setStale] = useState(false);
  const timer = useRef<null | ReturnType<typeof setInterval>>(null);

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch('/api/v1/status', { cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        setSnap((await res.json()) as Snapshot);
        setStale(false);
      } catch {
        setStale(true);
      }
    };
    timer.current = setInterval(poll, POLL_MS);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const q = snap.queue;
  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2 flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            System Status
          </h1>
          <p className="text-[var(--fd-muted)] text-sm mt-1">
            Live pipeline &amp; queue health · complements the dashboard
          </p>
        </div>
        <Tag
          color={stale ? 'var(--fd-crit)' : 'var(--fd-low)'}
          title="Auto-refreshing every 2s"
        >
          {stale ? 'reconnecting' : 'live · 2s'}
        </Tag>
      </header>
      <CautionRule className="mt-3 mb-6" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        <Panel
          elevated
          className="p-4 lg:col-span-4"
        >
          <SectionLabel>Workflow queue · BullMQ</SectionLabel>
          <div className="grid grid-cols-3 gap-3 mt-2">
            <Stat
              n={q.active}
              k="active"
              color="var(--fd-med)"
            />
            <Stat
              n={q.waiting}
              k="waiting"
            />
            <Stat
              n={q.delayed}
              k="delayed"
            />
            <Stat
              n={q.completed}
              k="completed"
            />
            <Stat
              n={q.failed}
              k="failed"
              color={q.failed ? 'var(--fd-crit)' : undefined}
            />
            <Stat
              n={q.concurrency}
              k="concurrency"
              color="var(--fd-low)"
            />
          </div>
        </Panel>

        <Panel className="p-4 lg:col-span-8">
          <SectionLabel className="mb-1.5">
            OSV advisory index · build &amp; freshness
          </SectionLabel>
          {snap.osvIndex.map((e) => (
            <div
              key={e.ecosystem}
              className="flex items-center justify-between gap-3 py-1.5 border-t border-[var(--fd-divider)] first:border-0"
            >
              <span className="fd-mono text-sm font-semibold w-24 shrink-0">
                {e.ecosystem}
              </span>
              <PhaseTag phase={e.phase} />
              <span className="fd-mono text-[11px] text-[var(--fd-muted)] text-right flex-1 truncate">
                {e.phase === 'ingesting' || e.phase === 'downloading'
                  ? `${(e.count ?? 0).toLocaleString()}${
                      e.total ? ` / ${e.total.toLocaleString()}` : ''
                    } ${fmtRate(e.ratePerSec)} ${
                      e.etaSeconds !== null
                        ? `· ETA ${fmtEta(e.etaSeconds)}`
                        : e.total === null
                          ? '· ETA pending total'
                          : ''
                    }`
                  : e.builtAt
                    ? `built ${new Date(e.builtAt).toLocaleString()}`
                    : 'not synced yet'}
              </span>
            </div>
          ))}
        </Panel>

        <Panel className="p-4 lg:col-span-6">
          <SectionLabel>Scan activity</SectionLabel>
          <div className="grid grid-cols-4 gap-3 mt-2">
            <Stat
              n={snap.scan.running}
              k="running"
              color="var(--fd-med)"
            />
            <Stat
              n={snap.scan.queued}
              k="queued"
            />
            <Stat
              n={snap.scan.succeeded}
              k="succeeded"
            />
            <Stat
              n={snap.scan.failed}
              k="failed"
              color={snap.scan.failed ? 'var(--fd-crit)' : undefined}
            />
          </div>
        </Panel>

        <Panel className="p-4 lg:col-span-6">
          <SectionLabel>Reachability pass · native</SectionLabel>
          <div className="fd-mono text-2xl font-extrabold mt-2">
            {snap.reachability.ratePerSec && snap.reachability.ratePerSec > 0
              ? `${fmtRate(snap.reachability.ratePerSec)} verdicts`
              : 'idle'}
          </div>
          <p className="text-[11px] text-[var(--fd-muted)] mt-1">
            {snap.reachability.analyzed.toLocaleString()} /{' '}
            {snap.reachability.total.toLocaleString()} findings analyzed ·
            breakdown on the dashboard
          </p>
        </Panel>

        <Panel className="p-4 lg:col-span-12">
          <SectionLabel marker>github sync</SectionLabel>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-2">
            <Stat
              n={snap.sync.repositories}
              k="repositories"
            />
            <Stat
              n={snap.sync.installations}
              k="installations"
            />
            <Stat
              n={snap.sync.apps}
              k="apps"
              color="var(--fd-low)"
            />
            <div className="flex flex-col gap-1">
              <Tag
                color={
                  snap.sync.auditRunnerActive
                    ? 'var(--fd-med)'
                    : 'var(--fd-none)'
                }
              >
                {snap.sync.auditRunnerActive ? 'syncing' : 'idle'}
              </Tag>
              <span className="fd-label">audit runner</span>
            </div>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ color, k, n }: { color?: string; k: string; n: number }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span
        className="fd-mono text-2xl font-extrabold tracking-tight"
        style={color ? { color } : undefined}
      >
        {n.toLocaleString()}
      </span>
      <span className="fd-label">{k}</span>
    </div>
  );
}

function PhaseTag({ phase }: { phase: string }) {
  const color =
    phase === 'fresh'
      ? 'var(--fd-low)'
      : phase === 'ingesting' || phase === 'downloading'
        ? 'var(--fd-med)'
        : phase === 'stale'
          ? 'var(--fd-high)'
          : 'var(--fd-none)';
  return <Tag color={color}>{phase}</Tag>;
}
