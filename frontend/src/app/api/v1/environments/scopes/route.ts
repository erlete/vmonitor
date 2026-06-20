import { backendClient } from '@/lib/backend/client';
import { forwardQuery, proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the cursor-paginated scope list. */
export async function GET(request: NextRequest) {
  return proxyJson(
    await backendClient.GET('/environments/scopes', {
      params: { query: forwardQuery(request) as never },
    }),
  );
}
