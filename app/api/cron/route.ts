import { NextRequest, NextResponse } from 'next/server';
import { pingAllDueProjects, readProjects, pingProject } from '@/lib/storage';
import { ensureCronWorkerRunning } from '@/lib/cron-worker';

export async function GET(req: NextRequest) {
  ensureCronWorkerRunning();
  return handleCron(req);
}

export async function POST(req: NextRequest) {
  return handleCron(req);
}

async function handleCron(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const forceAll = searchParams.get('all') === 'true' || searchParams.get('force') === 'true';

    let pingResults;

    if (forceAll) {
      const list = readProjects();
      const activeProjects = list.filter((p) => p.active);
      const results = [];

      for (const proj of activeProjects) {
        try {
          const res = await pingProject(proj.id);
          results.push({ id: proj.id, name: proj.name, result: res.pingResult });
        } catch (err: unknown) {
          const errMsg = err instanceof Error ? err.message : 'Unknown error';
          results.push({
            id: proj.id,
            name: proj.name,
            result: {
              status: 0,
              latencyMs: 0,
              success: false,
              endpoint: proj.endpoint,
              message: `Ping failed: ${errMsg}`,
              timestamp: new Date().toISOString(),
            },
          });
        }
      }

      pingResults = {
        totalProjects: list.length,
        dueCount: activeProjects.length,
        results,
      };
    } else {
      pingResults = await pingAllDueProjects();
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: `Automated Supabase Keep-Alive Cron executed. Evaluated ${pingResults.totalProjects} projects; pinged ${pingResults.results.length} databases.`,
      data: pingResults,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Cron execution failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
