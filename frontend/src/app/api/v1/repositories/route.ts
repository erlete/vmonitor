import { parseRepositoriesQuery } from '@/app/repositories/query';
import { backendClient } from '@/lib/backend/client';
import { proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the cursor-paginated repositories list (infinite-scroll load-more). */
export async function GET(request: NextRequest) {
  const { query } = parseRepositoriesQuery(request.nextUrl.searchParams);
  return proxyJson(
    await backendClient.GET('/repositories', {
      params: { query: query as never },
    }),
  );
}
