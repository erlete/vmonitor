'use client';

import { CautionRule, Panel, SectionLabel, Tag } from '@/components/foundry';
import { formatMadridDateTime } from '@/lib/date/helpers';
import { repositoryIgnoreChangeReasonToString } from '@/lib/repository';
import { RepositoryLong } from '@/types/backend';
import { Button } from '@heroui/react';
import { RiArrowLeftLine, RiExternalLinkLine } from '@remixicon/react';
import Link from 'next/link';

export default function RepositoryClient({
  repository,
}: {
  repository: RepositoryLong;
}) {
  const m = repository.metadata;

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="flex items-start justify-between gap-4 pt-2">
        <div className="flex gap-3 items-start min-w-0">
          <Button
            as={Link}
            href="/repositories"
            isIconOnly
            variant="bordered"
            radius="sm"
            aria-label="Back to repositories"
          >
            <RiArrowLeftLine className="w-4 h-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-3xl font-extrabold tracking-tight font-mono truncate">
              {repository.ghName}
            </h1>
            <p className="text-[var(--fd-muted)] text-sm mt-1">
              {m.description || 'No description'}
            </p>
          </div>
        </div>

        {m.html_url ? (
          <Button
            as={Link}
            href={m.html_url}
            target="_blank"
            variant="bordered"
            radius="sm"
            endContent={<RiExternalLinkLine className="w-4 h-4" />}
          >
            View on GitHub
          </Button>
        ) : null}
      </header>
      <CautionRule className="mt-3 mb-6" />

      <SectionLabel
        marker
        className="mb-2.5"
      >
        overview
      </SectionLabel>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
        <Panel className="p-4">
          <SectionLabel className="mb-1.5">Status</SectionLabel>
          <Tag color={repository.ignored ? 'var(--fd-none)' : 'var(--fd-low)'}>
            {repository.ignored
              ? `ignored · ${repositoryIgnoreChangeReasonToString(repository.ignoreReason)}`
              : 'active'}
          </Tag>
        </Panel>

        <Panel className="p-4">
          <SectionLabel className="mb-1.5">Visibility</SectionLabel>
          <Tag color={m.private ? 'var(--fd-low)' : 'var(--fd-high)'}>
            {m.private ? 'private' : 'public'}
          </Tag>
        </Panel>

        {[
          {
            label: 'Default branch',
            mono: true,
            value: m.default_branch ?? '-',
          },
          {
            label: 'Primary language',
            mono: false,
            value: m.language || 'Unspecified',
          },
          {
            label: 'Open issues',
            mono: true,
            value: (m.open_issues_count ?? 0).toLocaleString(),
          },
          {
            label: 'Size',
            mono: true,
            value: m.size != null ? `${(m.size / 1024).toFixed(2)} MB` : '-',
          },
          {
            label: 'Created',
            mono: true,
            value: formatMadridDateTime(m.created_at),
          },
          {
            label: 'Updated',
            mono: true,
            value: formatMadridDateTime(m.updated_at),
          },
          {
            label: 'Last commit',
            mono: true,
            value: formatMadridDateTime(m.pushed_at),
          },
        ].map((card) => (
          <Panel
            key={card.label}
            className="p-4"
          >
            <SectionLabel className="mb-1.5">{card.label}</SectionLabel>
            <div
              className={`font-semibold text-sm ${card.mono ? 'fd-mono' : ''}`}
            >
              {card.value}
            </div>
          </Panel>
        ))}
      </div>

      <SectionLabel
        marker
        className="mt-8 mb-2.5"
      >
        raw metadata
      </SectionLabel>
      <Panel
        elevated
        className="p-4"
      >
        <pre className="fd-mono text-xs leading-relaxed w-full max-h-96 overflow-auto whitespace-pre text-[var(--fd-muted)]">
          {JSON.stringify(m, null, 2)}
        </pre>
      </Panel>
    </div>
  );
}
