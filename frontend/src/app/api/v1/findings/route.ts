import { parseFindingsQuery } from '@/app/findings/query';
import { backendClient } from '@/lib/backend/client';
import { proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the cursor-paginated findings list (infinite-scroll load-more). */
export async function GET(request: NextRequest) {
  const { query } = parseFindingsQuery(request.nextUrl.searchParams);
  return proxyJson(
    await backendClient.GET('/findings', {
      params: { query: query as never },
    }),
  );
}
