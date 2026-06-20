'use client';

import {
  CautionRule,
  Panel,
  SectionLabel,
  SortHeader,
  Tag,
} from '@/components/foundry';
import { formatMadridDateTime } from '@/lib/date/helpers';
import type { BackendDto } from '@/types/backend';
import { Button, Input, Select, SelectItem, Textarea } from '@heroui/react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createSuppression, revokeSuppression } from './actions';

type Suppression = BackendDto['SuppressionDto'];
type ScopeType = BackendDto['CreateSuppressionDto']['scopeType'];
type Reason = BackendDto['CreateSuppressionDto']['reason'];

const SCOPES: { desc: string; key: ScopeType; label: string }[] = [
  { desc: 'one finding', key: 'finding', label: 'finding' },
  {
    desc: 'a cluster in one workflow',
    key: 'cluster_on_workflow',
    label: 'cluster · workflow',
  },
  {
    desc: 'a package across the account',
    key: 'package_on_account',
    label: 'package · account',
  },
  { desc: 'global VEX statement', key: 'global_vex', label: 'global VEX' },
];

const REASONS: Reason[] = [
  'not_affected',
  'false_positive',
  'tolerable_risk',
  'not_used',
  'fix_started',
  'no_bandwidth',
  'wont_fix',
];

// CISA VEX justification codes (required-ish for not_affected).
const VEX_JUSTIFICATIONS = [
  'component_not_present',
  'vulnerable_code_not_present',
  'vulnerable_code_not_in_execute_path',
  'vulnerable_code_cannot_be_controlled_by_adversary',
  'inline_mitigations_already_exist',
];

function targetSummary(t: Record<string, unknown>): string {
  return (
    Object.entries(t)
      .filter(([, v]) => v != null && v !== '')
      .map(([k, v]) => `${k}=${String(v).slice(0, 12)}`)
      .join(' · ') || '-'
  );
}

export default function SuppressionsClient(props: {
  items: Suppression[];
  prefill: {
    clusterId?: string;
    findingId?: string;
    label?: string;
    scope?: string;
  };
  total: null | number;
}) {
  const { items, prefill, total } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<null | string>(null);

  const [scopeType, setScopeType] = useState<ScopeType>(
    (prefill.scope as ScopeType) || 'finding',
  );
  const [reason, setReason] = useState<Reason>('not_affected');
  const [vex, setVex] = useState<string>('vulnerable_code_not_in_execute_path');
  const [justification, setJustification] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [findingId, setFindingId] = useState(prefill.findingId ?? '');
  const [clusterId, setClusterId] = useState(prefill.clusterId ?? '');
  const [workflowId, setWorkflowId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [canonicalId, setCanonicalId] = useState('');
  const [ssort, setSsort] = useState<{ dir: 'asc' | 'desc'; key: string }>({
    dir: 'asc',
    key: 'scopeType',
  });
  function onSsort(key: string) {
    setSsort((s) =>
      s.key !== key
        ? { dir: 'asc', key }
        : { dir: s.dir === 'asc' ? 'desc' : 'asc', key },
    );
  }

  function buildTargetRef(): BackendDto['SuppressionTargetRefDto'] {
    switch (scopeType) {
      case 'cluster_on_workflow':
        return { clusterId: clusterId.trim(), workflowId: workflowId.trim() };
      case 'finding':
        return { findingId: findingId.trim() };
      case 'global_vex':
        return canonicalId.trim()
          ? { canonicalId: canonicalId.trim() }
          : { clusterId: clusterId.trim() };
      case 'package_on_account':
        return { packageId: packageId.trim() };
    }
  }

  function submit() {
    setError(null);
    const payload: BackendDto['CreateSuppressionDto'] = {
      reason,
      scopeType,
      targetRef: buildTargetRef(),
      ...(justification.trim() ? { justification: justification.trim() } : {}),
      ...(reason === 'not_affected' ? { vexJustification: vex } : {}),
      ...(expiresAt
        ? { expiresAt: new Date(`${expiresAt}T23:59:59Z`).toISOString() }
        : {}),
    };
    startTransition(async () => {
      const res = await createSuppression(payload);
      if (!res.ok) {
        setError(res.error ?? 'Failed');
        return;
      }
      setJustification('');
      setFindingId('');
      setCanonicalId('');
      router.refresh();
    });
  }

  function revoke(id: string) {
    startTransition(async () => {
      const res = await revokeSuppression(id);
      if (!res.ok) setError(res.error ?? 'Failed to revoke');
      else router.refresh();
    });
  }

  const isExpired = (s: Suppression) =>
    s.expiresAt != null && new Date(s.expiresAt).getTime() < Date.now();

  const sortedItems = [...items].sort((a, b) => {
    const val = (s: Suppression): number | string => {
      switch (ssort.key) {
        case 'reason':
          return s.reason;
        case 'target':
          return targetSummary(s.targetRef);
        case 'expiresAt':
          return s.expiresAt ? new Date(s.expiresAt).getTime() : Infinity;
        default:
          return s.scopeType;
      }
    };
    const av = val(a);
    const bv = val(b);
    const c = av < bv ? -1 : av > bv ? 1 : 0;
    return ssort.dir === 'asc' ? c : -c;
  });

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Suppressions</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          Suppress findings or assert VEX statements · excluded from the
          findings list &amp; dashboard while active
          {total != null ? (
            <>
              {' · '}
              <span className="fd-mono">{total}</span> total
            </>
          ) : null}
        </p>
      </header>
      <CautionRule className="mt-3 mb-6" />

      <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-3.5">
        {/* Create */}
        <Panel className="p-4 h-fit">
          <SectionLabel
            marker
            className="mb-3"
          >
            new suppression
          </SectionLabel>
          {prefill.label ? (
            <div className="mb-3">
              <Tag
                color="var(--fd-ink)"
                tinted={false}
                dot={false}
                caps={false}
              >
                target: {prefill.label}
              </Tag>
            </div>
          ) : null}

          <div className="flex flex-col gap-3">
            <Select
              aria-label="Scope"
              label="Scope"
              size="sm"
              radius="sm"
              variant="bordered"
              selectedKeys={[scopeType]}
              onSelectionChange={(k) =>
                setScopeType((Array.from(k)[0] as ScopeType) || 'finding')
              }
            >
              {SCOPES.map((s) => (
                <SelectItem
                  key={s.key}
                  description={s.desc}
                >
                  {s.label}
                </SelectItem>
              ))}
            </Select>

            {/* target ref fields by scope */}
            {scopeType === 'finding' && (
              <Input
                label="Finding ID"
                size="sm"
                radius="sm"
                variant="bordered"
                value={findingId}
                onChange={(e) => setFindingId(e.target.value)}
              />
            )}
            {scopeType === 'cluster_on_workflow' && (
              <>
                <Input
                  label="Cluster ID"
                  size="sm"
                  radius="sm"
                  variant="bordered"
                  value={clusterId}
                  onChange={(e) => setClusterId(e.target.value)}
                />
                <Input
                  label="Workflow ID"
                  size="sm"
                  radius="sm"
                  variant="bordered"
                  value={workflowId}
                  onChange={(e) => setWorkflowId(e.target.value)}
                />
              </>
            )}
            {scopeType === 'package_on_account' && (
              <Input
                label="Package ID"
                size="sm"
                radius="sm"
                variant="bordered"
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
              />
            )}
            {scopeType === 'global_vex' && (
              <>
                <Input
                  label="Cluster ID"
                  size="sm"
                  radius="sm"
                  variant="bordered"
                  value={clusterId}
                  onChange={(e) => setClusterId(e.target.value)}
                />
                <Input
                  label="…or Canonical ID (CVE / GHSA)"
                  size="sm"
                  radius="sm"
                  variant="bordered"
                  value={canonicalId}
                  onChange={(e) => setCanonicalId(e.target.value)}
                />
              </>
            )}

            <Select
              aria-label="Reason"
              label="Reason"
              size="sm"
              radius="sm"
              variant="bordered"
              selectedKeys={[reason]}
              onSelectionChange={(k) =>
                setReason((Array.from(k)[0] as Reason) || 'not_affected')
              }
            >
              {REASONS.map((r) => (
                <SelectItem key={r}>{r.replace(/_/g, ' ')}</SelectItem>
              ))}
            </Select>

            {reason === 'not_affected' && (
              <Select
                aria-label="VEX justification"
                label="VEX justification (CISA)"
                size="sm"
                radius="sm"
                variant="bordered"
                selectedKeys={[vex]}
                onSelectionChange={(k) =>
                  setVex((Array.from(k)[0] as string) || vex)
                }
              >
                {VEX_JUSTIFICATIONS.map((v) => (
                  <SelectItem key={v}>{v.replace(/_/g, ' ')}</SelectItem>
                ))}
              </Select>
            )}

            <Textarea
              label="Justification (free text)"
              size="sm"
              radius="sm"
              variant="bordered"
              minRows={2}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
            />
            <Input
              type="date"
              label="Expires (optional)"
              size="sm"
              radius="sm"
              variant="bordered"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />

            {error ? (
              <p
                className="fd-mono text-xs"
                style={{ color: 'var(--fd-crit)' }}
              >
                {error}
              </p>
            ) : null}

            <Button
              color="primary"
              radius="sm"
              isLoading={pending}
              onPress={submit}
            >
              Create suppression
            </Button>
          </div>
        </Panel>

        {/* List */}
        <Panel className="p-0 overflow-hidden h-fit">
          <div className="grid grid-cols-[0.9fr_0.9fr_1.3fr_0.9fr_80px] gap-3 px-4 py-3 border-b-2 border-[var(--fd-hairline)]">
            <SortHeader
              sortKey="scopeType"
              activeKey={ssort.key}
              dir={ssort.dir}
              onSort={onSsort}
            >
              Scope
            </SortHeader>
            <SortHeader
              sortKey="reason"
              activeKey={ssort.key}
              dir={ssort.dir}
              onSort={onSsort}
            >
              Reason
            </SortHeader>
            <SortHeader
              sortKey="target"
              activeKey={ssort.key}
              dir={ssort.dir}
              onSort={onSsort}
            >
              Target
            </SortHeader>
            <SortHeader
              sortKey="expiresAt"
              activeKey={ssort.key}
              dir={ssort.dir}
              onSort={onSsort}
            >
              Expires
            </SortHeader>
            <span />
          </div>
          {sortedItems.length === 0 ? (
            <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
              No suppressions yet.
            </div>
          ) : (
            sortedItems.map((s) => {
              const expired = isExpired(s);
              return (
                <div
                  key={s.id}
                  className="grid grid-cols-[0.9fr_0.9fr_1.3fr_0.9fr_80px] gap-3 px-4 py-2.5 items-center border-t border-[var(--fd-divider)]"
                  style={expired ? { opacity: 0.5 } : undefined}
                >
                  <span>
                    <Tag
                      color={
                        s.scopeType === 'global_vex'
                          ? 'var(--fd-haz-ink)'
                          : 'var(--fd-ink)'
                      }
                      tinted={s.scopeType === 'global_vex'}
                      dot={false}
                      caps={false}
                      style={
                        s.scopeType === 'global_vex'
                          ? { backgroundColor: 'var(--fd-haz)' }
                          : undefined
                      }
                    >
                      {s.scopeType === 'global_vex'
                        ? 'VEX'
                        : s.scopeType.replace(/_/g, ' ')}
                    </Tag>
                  </span>
                  <span className="fd-mono text-xs">
                    {s.reason.replace(/_/g, ' ')}
                  </span>
                  <span
                    className="fd-mono text-[11px] text-[var(--fd-muted)] truncate"
                    title={targetSummary(s.targetRef)}
                  >
                    {targetSummary(s.targetRef)}
                  </span>
                  <span
                    className="fd-mono text-[11px] text-[var(--fd-muted)]"
                    suppressHydrationWarning
                  >
                    {s.expiresAt ? formatMadridDateTime(s.expiresAt) : 'never'}
                  </span>
                  <span className="text-right">
                    <Button
                      size="sm"
                      variant="bordered"
                      radius="sm"
                      isDisabled={pending}
                      onPress={() => revoke(s.id)}
                    >
                      Revoke
                    </Button>
                  </span>
                </div>
              );
            })
          )}
        </Panel>
      </div>
    </div>
  );
}
