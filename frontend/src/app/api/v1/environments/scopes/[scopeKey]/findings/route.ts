import { backendClient } from '@/lib/backend/client';
import { forwardQuery, proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies the open findings of a scope (param is the scope id). */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ scopeKey: string }> },
) {
  const { scopeKey } = await params;
  return proxyJson(
    await backendClient.GET('/environments/scopes/{id}/findings', {
      params: { path: { id: scopeKey }, query: forwardQuery(request) as never },
    }),
  );
}
