import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import { recordToSearchParams } from '@/lib/pagination/search-params';
import FindingsClient from './findings-client';
import { parseFindingsQuery } from './query';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { query, initial } = parseFindingsQuery(recordToSearchParams(sp));

  const { data, error } = await backendClient.GET('/findings', {
    params: { query: query as never },
  });
  if (error) throw new BackendClientError(error);

  return (
    <FindingsClient
      initial={initial}
      items={data?.data ?? []}
      meta={data?.meta}
    />
  );
}
