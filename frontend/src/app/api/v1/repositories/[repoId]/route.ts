import { backendClient } from '@/lib/backend/client';
import { proxyJson } from '@/lib/backend/proxy';
import { NextRequest } from 'next/server';

/** Proxies a repository's metadata (the backend exposes it as a filtered list). */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ repoId: string }> },
) {
  const { repoId } = await params;
  return proxyJson(
    await backendClient.GET('/repositories/metadata', {
      params: { query: { hardRepositoryIdEq: repoId } },
    }),
  );
}
