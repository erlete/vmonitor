import { backendClient } from '@/lib/backend/client';
import { proxyJson } from '@/lib/backend/proxy';

export const dynamic = 'force-dynamic';

export async function GET() {
  return proxyJson(await backendClient.GET('/status', {}));
}
