import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import { RepositoryLong } from '@/types/backend';
import { notFound } from 'next/navigation';
import RepositoryClient from './repository-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const id = (await params).id;

  const [core, metadata] = (await Promise.all([
    backendClient.GET('/repositories', {
      params: { query: { hardIdEq: id, limit: 1 } as never },
    }),
    backendClient.GET('/repositories/metadata', {
      params: { query: { hardRepositoryIdEq: id } as never },
    }),
  ])) as [
    { data?: { data?: RepositoryLong[] }; error?: unknown },
    { data?: { data?: { payload?: unknown }[] }; error?: unknown },
  ];

  if (core.error) throw new BackendClientError(core.error);
  if (metadata.error) throw new BackendClientError(metadata.error);

  const repo = core.data?.data?.[0];
  if (!repo) notFound();

  const metaPayload = metadata.data?.data?.[0]?.payload ?? {};

  return (
    <RepositoryClient
      repository={
        { ...repo, metadata: metaPayload } as unknown as RepositoryLong
      }
    />
  );
}
