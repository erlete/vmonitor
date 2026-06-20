import { NextRequest, NextResponse } from 'next/server';

// Backend doesn't have refs endpoint yet - return mock data
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ repoId: string }> },
) {
  const { repoId } = await params;

  try {
    // Mock data for now - backend needs to implement this endpoint
    // Once backend has /repositories/:id/refs, use backendClient
    // Backend expects full ref format: refs/heads/branch-name
    const mockRefs = [
      { name: 'refs/heads/main', sha: 'abc123' },
      { name: 'refs/heads/develop', sha: 'def456' },
      { name: 'refs/heads/staging', sha: 'ghi789' },
    ];

    return NextResponse.json({
      data: mockRefs,
      meta: { total: mockRefs.length, page: 1, limit: 100 },
    });
  } catch (err) {
    console.error('Error fetching repository refs:', err);
    return NextResponse.json(
      { error: 'Internal server error', details: String(err) },
      { status: 500 },
    );
  }
}
