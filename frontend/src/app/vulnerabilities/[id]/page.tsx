import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import { notFound } from 'next/navigation';
import VulnerabilityClient from './vulnerability-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

type SearchParams = Record<string, string | string[] | undefined>;

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const cursorRaw = sp.cursor;
  const cursor = Array.isArray(cursorRaw) ? cursorRaw[0] : cursorRaw;

  const { data: vData, error: vError } = await backendClient.GET(
    '/vulnerabilities/{id}',
    { params: { path: { id } } },
  );
  if (vError) throw new BackendClientError(vError);
  if (!vData) notFound();

  const { data: fData, error: fError } = await backendClient.GET(
    '/vulnerabilities/{id}/findings',
    {
      params: {
        path: { id },
        query: { cursor, includeTotal: true, limit: 25 } as never,
      },
    },
  );
  if (fError) throw new BackendClientError(fError);

  return (
    <VulnerabilityClient
      findings={fData?.data ?? []}
      findingsMeta={fData?.meta}
      vulnerability={vData}
    />
  );
}
