import { parseVulnerabilitiesQuery } from '@/app/vulnerabilities/query';
import { backendClient } from '@/lib/backend/client';
import { proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the cursor-paginated vulnerability (cluster) list (infinite-scroll). */
export async function GET(request: NextRequest) {
  const { query } = parseVulnerabilitiesQuery(request.nextUrl.searchParams);
  return proxyJson(
    await backendClient.GET('/vulnerabilities', {
      params: { query: query as never },
    }),
  );
}
