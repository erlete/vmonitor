import { backendClient } from '@/lib/backend/client';
import { forwardQuery, proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the evaluation timeline of a scope (param is the scope id). */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ scopeKey: string }> },
) {
  const { scopeKey } = await params;
  return proxyJson(
    await backendClient.GET('/environments/scopes/{id}/timeline', {
      params: { path: { id: scopeKey }, query: forwardQuery(request) as never },
    }),
  );
}
