import { backendClient } from '@/lib/backend/client';
import { BackendClientError } from '@/lib/backend/error';
import GithubAppsClient from './github-apps-client';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export default async function Page() {
  const { data, error } = await backendClient.GET('/github-apps');
  if (error) throw new BackendClientError(error);

  return <GithubAppsClient items={data ?? []} />;
}
