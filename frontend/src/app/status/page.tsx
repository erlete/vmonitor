import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import StatusClient from './status-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function Page() {
  const { data, error } = await backendClient.GET('/status', {});
  if (error) throw new BackendClientError(error);
  return <StatusClient initial={data!} />;
}
