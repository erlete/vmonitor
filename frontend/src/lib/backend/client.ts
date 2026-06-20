import 'server-only';
import createClient from 'openapi-fetch';
import type { paths } from './openapi';

// Use localhost for development, docker service name for production
const baseUrl =
  process.env.BACKEND_INTERNAL_BASE_URL ??
  (process.env.NODE_ENV === 'production'
    ? 'http://backend:3000'
    : 'http://localhost:3050');

export const backendClient = createClient<paths>({ baseUrl });
