import { backendClient } from '@/lib/backend/client';
import { forwardQuery, proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the dashboard open-finding rollup. */
export async function GET(request: NextRequest) {
  return proxyJson(
    await backendClient.GET('/dashboard/summary', {
      params: { query: forwardQuery(request) as never },
    }),
  );
}
