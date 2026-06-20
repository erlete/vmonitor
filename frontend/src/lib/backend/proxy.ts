import { NextResponse } from 'next/server';

/**
 * Maps an openapi-fetch result (`{ data, error, response }`) to a Next response,
 * preserving the backend status on error. Used by the `/api/v1/**` BFF routes.
 */
export function proxyJson(result: {
  data?: unknown;
  error?: unknown;
  response: Response;
}): NextResponse {
  if (result.error) {
    return NextResponse.json(
      { error: result.error },
      { status: result.response?.status || 500 },
    );
  }
  return NextResponse.json(result.data);
}

/**
 * Flattens a request's search params into a plain object for forwarding to the
 * backend cursor-pagination query (repeated keys collapse to the last value;
 * array filters are rare on these surfaces).
 */
export function forwardQuery(request: {
  nextUrl: { searchParams: URLSearchParams };
}): Record<string, string> {
  return Object.fromEntries(request.nextUrl.searchParams.entries());
}
