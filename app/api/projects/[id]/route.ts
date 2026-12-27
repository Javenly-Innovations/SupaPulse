import { NextRequest, NextResponse } from 'next/server';
import { getProjectById, removeProject, createOrUpdateProject, computeStats, readProjects } from '@/lib/storage';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = getProjectById(id);

  if (!project) {
    return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
  }

  return NextResponse.json({ success: true, project });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const project = getProjectById(id);

  if (!project) {
    return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
  }

  try {
    const body = await request.json();
    const updated = createOrUpdateProject({
      id,
      name: body.name !== undefined ? body.name : project.name,
      supabaseUrl: body.supabaseUrl !== undefined ? body.supabaseUrl : project.supabaseUrl,
      anonKey: body.anonKey !== undefined ? body.anonKey : project.anonKey,
      endpoint: body.endpoint !== undefined ? body.endpoint : project.endpoint,
      intervalHours: body.intervalHours !== undefined ? Number(body.intervalHours) : project.intervalHours,
      active: body.active !== undefined ? Boolean(body.active) : project.active,
    });

    const allProjects = readProjects();
    const stats = computeStats(allProjects);

    return NextResponse.json({ success: true, project: updated, stats });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update project';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const removed = removeProject(id);

  if (!removed) {
    return NextResponse.json({ success: false, error: 'Project not found' }, { status: 404 });
  }

  const allProjects = readProjects();
  const stats = computeStats(allProjects);

  return NextResponse.json({ success: true, stats });
}
