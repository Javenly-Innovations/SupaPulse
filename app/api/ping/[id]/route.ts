import { NextRequest, NextResponse } from 'next/server';
import { pingProject, computeStats, readProjects } from '@/lib/storage';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const { project, pingResult } = await pingProject(id);
    const allProjects = readProjects();
    const stats = computeStats(allProjects);

    return NextResponse.json({
      success: true,
      project,
      pingResult,
      stats,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Ping operation failed';
    return NextResponse.json(
      { success: false, error: message },
      { status: 400 }
    );
  }
}
