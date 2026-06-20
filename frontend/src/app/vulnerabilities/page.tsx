import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import { recordToSearchParams } from '@/lib/pagination/search-params';
import { parseVulnerabilitiesQuery } from './query';
import VulnerabilitiesClient from './vulnerabilities-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const { query, initial } = parseVulnerabilitiesQuery(
    recordToSearchParams(sp),
  );

  const { data, error } = await backendClient.GET('/vulnerabilities', {
    params: { query: query as never },
  });
  if (error) throw new BackendClientError(error);

  return (
    <VulnerabilitiesClient
      initial={initial}
      items={data?.data ?? []}
      meta={data?.meta}
    />
  );
}
