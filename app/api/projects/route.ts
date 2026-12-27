import { NextRequest, NextResponse } from 'next/server';
import { readProjects, createOrUpdateProject, computeStats, pingProject } from '@/lib/storage';
import { ensureCronWorkerRunning } from '@/lib/cron-worker';

export async function GET() {
  ensureCronWorkerRunning();
  try {
    const projects = readProjects();
    const stats = computeStats(projects);
    return NextResponse.json({
      success: true,
      projects,
      stats,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to fetch projects';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, supabaseUrl, anonKey, endpoint, intervalHours, pingImmediately } = body;

    if (!supabaseUrl || typeof supabaseUrl !== 'string') {
      return NextResponse.json(
        { success: false, error: 'A valid Supabase URL or project reference is required.' },
        { status: 400 }
      );
    }

    const project = createOrUpdateProject({
      name: name || '',
      supabaseUrl,
      anonKey,
      endpoint,
      intervalHours: Number(intervalHours) || 24,
      active: true,
    });

    let pingResult = null;
    if (pingImmediately) {
      try {
        const pingResponse = await pingProject(project.id);
        pingResult = pingResponse.pingResult;
      } catch (pingErr) {
        console.error('Initial ping error:', pingErr);
      }
    }

    const updatedProjects = readProjects();
    const updatedStats = computeStats(updatedProjects);
    const updatedProject = updatedProjects.find((p) => p.id === project.id) || project;

    return NextResponse.json({
      success: true,
      project: updatedProject,
      pingResult,
      stats: updatedStats,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to save project';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
