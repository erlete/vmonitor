import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import SuppressionsClient from './suppressions-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type SearchParams = Record<string, string | string[] | undefined>;
function first(v?: string | string[]): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;

  const { data, error } = await backendClient.GET('/suppressions', {
    params: {
      query: {
        includeTotal: true,
        limit: 100,
        sort: ['createdAt:desc'],
      } as never,
    },
  });
  if (error) throw new BackendClientError(error);

  return (
    <SuppressionsClient
      items={data?.data ?? []}
      total={data?.meta?.total ?? null}
      prefill={{
        clusterId: first(sp.clusterId),
        findingId: first(sp.findingId),
        label: first(sp.label),
        scope: first(sp.scope),
      }}
    />
  );
}
