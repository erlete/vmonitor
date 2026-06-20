import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import { recordToSearchParams } from '@/lib/pagination/search-params';
import { BackendDto } from '@/types/backend';
import { parseRepositoriesQuery } from './query';
import RepositoriesClient from './repositories-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { query, initial } = parseRepositoriesQuery(recordToSearchParams(sp));

  const { data, error } = await backendClient.GET('/repositories', {
    params: { query: query as never },
  });
  if (error) throw new BackendClientError(error);

  const items = (data.data ?? []) as BackendDto['RepositoryDto'][];

  return (
    <RepositoriesClient
      repositories={items}
      meta={data.meta}
      initial={initial}
    />
  );
}
