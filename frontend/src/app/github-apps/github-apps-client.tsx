'use client';

import { CautionRule, Panel, SectionLabel, Tag } from '@/components/foundry';
import { formatMadridDateTime } from '@/lib/date/helpers';
import { BackendDto } from '@/types/backend';
import { Button, Input, Switch, Textarea } from '@heroui/react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { createApp, deleteApp, updateApp, validateApp } from './actions';

type App = BackendDto['GithubAppDto'];

export default function GithubAppsClient({ items }: { items: App[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<null | string>(null);

  // Create form
  const [key, setKey] = useState('');
  const [appId, setAppId] = useState('');
  const [name, setName] = useState('');
  const [pem, setPem] = useState('');
  const [webhookSecret, setWebhookSecret] = useState('');

  // Per-row key/secret rotation (one open at a time)
  const [rotatingId, setRotatingId] = useState<null | string>(null);
  const [rotPem, setRotPem] = useState('');
  const [rotSecret, setRotSecret] = useState('');

  function resetCreate() {
    setKey('');
    setAppId('');
    setName('');
    setPem('');
    setWebhookSecret('');
  }

  function run(
    fn: () => Promise<{ error?: string; ok: boolean }>,
    after?: () => void,
  ) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? 'Action failed');
        return;
      }
      after?.();
      router.refresh();
    });
  }

  function create() {
    run(
      () =>
        createApp({
          appId: appId.trim(),
          key: key.trim(),
          name: name.trim(),
          privateKeyPem: pem,
          webhookSecret,
        }),
      resetCreate,
    );
  }

  function rotate(id: string) {
    const body: BackendDto['UpdateGithubAppDto'] = {};
    if (rotPem.trim()) body.privateKeyPem = rotPem;
    if (rotSecret.trim()) body.webhookSecret = rotSecret;
    if (!body.privateKeyPem && !body.webhookSecret) {
      setError('Provide a new private key and/or webhook secret to rotate');
      return;
    }
    run(
      () => updateApp(id, body),
      () => {
        setRotatingId(null);
        setRotPem('');
        setRotSecret('');
      },
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-5 pb-16">
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold tracking-tight">GitHub Apps</h1>
        <p className="text-[var(--fd-muted)] text-sm mt-1">
          App credentials are stored encrypted and applied live - no restart, no
          env, no PEM files. Private keys and webhook secrets are never shown
          back.
        </p>
      </header>
      <CautionRule className="mt-3 mb-6" />

      {error ? (
        <p
          className="fd-mono text-xs mb-4"
          style={{ color: 'var(--fd-crit)' }}
        >
          {error}
        </p>
      ) : null}

      <Panel className="p-4 mb-5">
        <SectionLabel
          marker
          className="mb-3"
        >
          new github app
        </SectionLabel>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            aria-label="Key (= GitHub App slug)"
            placeholder="Key (= GitHub App slug)"
            size="sm"
            radius="sm"
            variant="bordered"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <Input
            aria-label="App ID"
            placeholder="App ID"
            size="sm"
            radius="sm"
            variant="bordered"
            value={appId}
            onChange={(e) => setAppId(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
          <Input
            aria-label="Display name"
            placeholder="Display name"
            size="sm"
            radius="sm"
            variant="bordered"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            aria-label="Webhook secret"
            placeholder="Webhook secret"
            size="sm"
            radius="sm"
            variant="bordered"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
          />
        </div>
        <div className="mt-3">
          <Textarea
            aria-label="Private key (PEM)"
            placeholder="Private key (PEM)"
            size="sm"
            radius="sm"
            variant="bordered"
            minRows={4}
            value={pem}
            onChange={(e) => setPem(e.target.value)}
          />
        </div>
        <div className="flex justify-end mt-4">
          <Button
            color="primary"
            size="sm"
            radius="sm"
            isLoading={pending}
            onPress={create}
          >
            Add app
          </Button>
        </div>
      </Panel>

      <Panel className="p-0 overflow-hidden">
        <div className="grid grid-cols-[1.4fr_0.9fr_1fr_1fr_1.6fr] gap-3 px-4 py-3 fd-label border-b-2 border-[var(--fd-hairline)]">
          <span>App</span>
          <span>Status</span>
          <span>Fingerprint</span>
          <span>Last validated</span>
          <span className="text-right">Actions</span>
        </div>
        {items.length === 0 ? (
          <div className="px-4 py-10 text-center text-[var(--fd-muted)] text-sm">
            No GitHub apps configured yet.
          </div>
        ) : (
          items.map((app) => (
            <div
              key={app.id}
              className="border-t border-[var(--fd-divider)]"
            >
              <div className="grid grid-cols-[1.4fr_0.9fr_1fr_1fr_1.6fr] gap-3 px-4 py-2.5 items-center">
                <span className="min-w-0">
                  <span className="font-semibold text-sm truncate block">
                    {app.name}
                  </span>
                  <span className="block fd-mono text-[11px] text-[var(--fd-muted)] truncate">
                    {app.key} · {app.appId}
                  </span>
                </span>
                <span>
                  <Switch
                    size="sm"
                    isSelected={app.enabled}
                    isDisabled={pending}
                    onValueChange={() =>
                      run(() => updateApp(app.id, { enabled: !app.enabled }))
                    }
                  >
                    <span className="fd-label">
                      {app.enabled ? 'enabled' : 'disabled'}
                    </span>
                  </Switch>
                </span>
                <span className="fd-mono text-[11px] text-[var(--fd-muted)] truncate">
                  {app.fingerprint ?? '-'}
                </span>
                <span
                  className="fd-mono text-[11px] text-[var(--fd-muted)]"
                  suppressHydrationWarning
                >
                  {app.lastValidatedAt
                    ? formatMadridDateTime(app.lastValidatedAt)
                    : 'never'}
                </span>
                <span className="flex justify-end gap-1.5">
                  <Button
                    size="sm"
                    variant="bordered"
                    radius="sm"
                    isDisabled={pending}
                    onPress={() => run(() => validateApp(app.id))}
                  >
                    Validate
                  </Button>
                  <Button
                    size="sm"
                    variant="bordered"
                    radius="sm"
                    isDisabled={pending}
                    onPress={() => {
                      setError(null);
                      setRotatingId(rotatingId === app.id ? null : app.id);
                      setRotPem('');
                      setRotSecret('');
                    }}
                  >
                    Rotate
                  </Button>
                  <Button
                    size="sm"
                    variant="bordered"
                    radius="sm"
                    isDisabled={pending}
                    onPress={() => run(() => deleteApp(app.id))}
                  >
                    Delete
                  </Button>
                </span>
              </div>
              {rotatingId === app.id ? (
                <div className="px-4 pb-4 pt-1 grid grid-cols-1 md:grid-cols-[2fr_1fr_auto] gap-3 items-end bg-[color-mix(in_srgb,var(--fd-haz)_5%,transparent)]">
                  <Textarea
                    aria-label="New private key (PEM)"
                    placeholder="New private key (PEM)"
                    size="sm"
                    radius="sm"
                    variant="bordered"
                    minRows={3}
                    value={rotPem}
                    onChange={(e) => setRotPem(e.target.value)}
                  />
                  <Input
                    aria-label="New webhook secret"
                    placeholder="New webhook secret"
                    size="sm"
                    radius="sm"
                    variant="bordered"
                    value={rotSecret}
                    onChange={(e) => setRotSecret(e.target.value)}
                  />
                  <Button
                    color="primary"
                    size="sm"
                    radius="sm"
                    isLoading={pending}
                    onPress={() => rotate(app.id)}
                  >
                    Save rotation
                  </Button>
                </div>
              ) : null}
            </div>
          ))
        )}
      </Panel>
    </div>
  );
}
