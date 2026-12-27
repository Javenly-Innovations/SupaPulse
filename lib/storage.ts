import fs from 'fs';
import path from 'path';
import { SupabaseProject, PingLog, PingResult, ProjectStats } from './types';
import { executeSupabasePing, normalizeSupabaseUrl } from './supabase-pinger';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'projects.json');

// In-memory fallback if file system write is blocked
let memoryProjects: SupabaseProject[] = [
  {
    id: 'demo-supabase-ref',
    name: 'Sample Production DB',
    supabaseUrl: 'https://lsgvw3e66ycqszfc3t4yzz.supabase.co',
    projectRef: 'lsgvw3e66ycqszfc3t4yzz',
    endpoint: '/auth/v1/health',
    intervalHours: 24,
    createdAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
    lastPingAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
    lastStatus: 200,
    lastLatencyMs: 142,
    lastSuccess: true,
    lastMessage: 'Active & healthy (HTTP 200 OK). Ping registered successfully with 142ms latency.',
    nextPingDue: new Date(Date.now() + 20 * 3600 * 1000).toISOString(),
    active: true,
    pingCount: 14,
    history: [
      {
        id: 'log-1',
        timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
        status: 200,
        latencyMs: 142,
        success: true,
        endpoint: '/auth/v1/health',
        message: 'Active & healthy (HTTP 200 OK). Ping registered successfully with 142ms latency.',
      },
      {
        id: 'log-2',
        timestamp: new Date(Date.now() - 28 * 3600 * 1000).toISOString(),
        status: 200,
        latencyMs: 168,
        success: true,
        endpoint: '/auth/v1/health',
        message: 'Active & healthy (HTTP 200 OK).',
      },
      {
        id: 'log-3',
        timestamp: new Date(Date.now() - 52 * 3600 * 1000).toISOString(),
        status: 200,
        latencyMs: 155,
        success: true,
        endpoint: '/auth/v1/health',
        message: 'Active & healthy (HTTP 200 OK).',
      },
    ],
  },
];

function ensureDataFile(): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(memoryProjects, null, 2), 'utf-8');
    }
  } catch {
    // If filesystem not accessible, in-memory array will be used
  }
}

export function readProjects(): SupabaseProject[] {
  try {
    ensureDataFile();
    if (fs.existsSync(DATA_FILE)) {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      const data = JSON.parse(content) as SupabaseProject[];
      memoryProjects = data;
      return data;
    }
  } catch (err) {
    console.error('Error reading projects.json, falling back to memory store:', err);
  }
  return memoryProjects;
}

export function writeProjects(projects: SupabaseProject[]): void {
  memoryProjects = projects;
  try {
    ensureDataFile();
    fs.writeFileSync(DATA_FILE, JSON.stringify(projects, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing projects.json:', err);
  }
}

export function getProjectById(id: string): SupabaseProject | undefined {
  const list = readProjects();
  return list.find((p) => p.id === id);
}

export function createOrUpdateProject(payload: {
  id?: string;
  name: string;
  supabaseUrl: string;
  anonKey?: string;
  endpoint?: string;
  intervalHours?: number;
  active?: boolean;
}): SupabaseProject {
  const list = readProjects();
  const { normalizedUrl, projectRef, error } = normalizeSupabaseUrl(payload.supabaseUrl);

  if (error || !normalizedUrl) {
    throw new Error(error || 'Invalid Supabase URL');
  }

  const interval = payload.intervalHours && payload.intervalHours > 0 ? payload.intervalHours : 24;
  const endpoint = payload.endpoint || '/auth/v1/health';

  if (payload.id) {
    const existingIndex = list.findIndex((p) => p.id === payload.id);
    if (existingIndex >= 0) {
      const updated: SupabaseProject = {
        ...list[existingIndex],
        name: payload.name.trim() || `Supabase (${projectRef})`,
        supabaseUrl: normalizedUrl,
        projectRef,
        anonKey: payload.anonKey?.trim() || undefined,
        endpoint,
        intervalHours: interval,
        active: payload.active !== undefined ? payload.active : list[existingIndex].active,
      };
      list[existingIndex] = updated;
      writeProjects(list);
      return updated;
    }
  }

  // Create new project
  const newId = 'proj_' + Math.random().toString(36).substring(2, 10);
  const nextPing = new Date(Date.now() + interval * 3600 * 1000).toISOString();

  const newProject: SupabaseProject = {
    id: newId,
    name: payload.name.trim() || `Supabase (${projectRef})`,
    supabaseUrl: normalizedUrl,
    projectRef,
    anonKey: payload.anonKey?.trim() || undefined,
    endpoint,
    intervalHours: interval,
    createdAt: new Date().toISOString(),
    lastPingAt: null,
    lastStatus: null,
    lastLatencyMs: null,
    lastSuccess: null,
    lastMessage: 'Awaiting initial ping',
    nextPingDue: nextPing,
    active: true,
    pingCount: 0,
    history: [],
  };

  list.unshift(newProject);
  writeProjects(list);
  return newProject;
}

export function removeProject(id: string): boolean {
  const list = readProjects();
  const initialLength = list.length;
  const filtered = list.filter((p) => p.id !== id);
  if (filtered.length !== initialLength) {
    writeProjects(filtered);
    return true;
  }
  return false;
}

export async function pingProject(id: string): Promise<{ project: SupabaseProject; pingResult: PingResult }> {
  const list = readProjects();
  const projIndex = list.findIndex((p) => p.id === id);
  if (projIndex < 0) {
    throw new Error(`Project with ID ${id} not found`);
  }

  const proj = list[projIndex];
  const pingResult = await executeSupabasePing(proj.supabaseUrl, {
    endpoint: proj.endpoint,
    anonKey: proj.anonKey,
    timeoutMs: 10000,
  });

  const nextPingDate = new Date(Date.now() + proj.intervalHours * 3600 * 1000).toISOString();

  const newLog: PingLog = {
    id: 'log_' + Date.now().toString(36),
    timestamp: pingResult.timestamp,
    status: pingResult.status,
    latencyMs: pingResult.latencyMs,
    success: pingResult.success,
    endpoint: pingResult.endpoint,
    message: pingResult.message,
    headersSummary: pingResult.headersSummary,
    isPausedDetected: pingResult.isPausedDetected,
  };

  const updatedHistory = [newLog, ...(proj.history || [])].slice(0, 25); // retain last 25 logs

  const updatedProj: SupabaseProject = {
    ...proj,
    lastPingAt: pingResult.timestamp,
    lastStatus: pingResult.status,
    lastLatencyMs: pingResult.latencyMs,
    lastSuccess: pingResult.success,
    lastMessage: pingResult.message,
    nextPingDue: nextPingDate,
    pingCount: (proj.pingCount || 0) + 1,
    history: updatedHistory,
  };

  list[projIndex] = updatedProj;
  writeProjects(list);

  return { project: updatedProj, pingResult };
}

/**
 * Pings all projects whose nextPingDue is in the past or within the next 2 minutes.
 */
export async function pingAllDueProjects(): Promise<{
  totalProjects: number;
  dueCount: number;
  results: Array<{ id: string; name: string; result: PingResult }>;
}> {
  const list = readProjects();
  const now = Date.now();
  const dueProjects = list.filter((p) => {
    if (!p.active) return false;
    if (!p.lastPingAt) return true; // never pinged
    const dueDate = new Date(p.nextPingDue).getTime();
    return dueDate <= now + 120000; // within 2 minutes of due
  });

  const results: Array<{ id: string; name: string; result: PingResult }> = [];

  for (const proj of dueProjects) {
    try {
      const res = await pingProject(proj.id);
      results.push({ id: proj.id, name: proj.name, result: res.pingResult });
    } catch (err) {
      console.error(`Error auto-pinging project ${proj.id}:`, err);
    }
  }

  return {
    totalProjects: list.length,
    dueCount: dueProjects.length,
    results,
  };
}

export function computeStats(projects: SupabaseProject[]): ProjectStats {
  const activeProjects = projects.filter((p) => p.active).length;
  let totalPings = 0;
  let totalLatency = 0;
  let latencyCount = 0;
  let safeProjects = 0;
  let atRiskProjects = 0;

  const now = Date.now();
  const SEVEN_DAYS_MS = 7 * 24 * 3600 * 1000;
  const FIVE_DAYS_MS = 5 * 24 * 3600 * 1000;

  for (const p of projects) {
    totalPings += p.pingCount || 0;
    if (p.lastLatencyMs && p.lastLatencyMs > 0) {
      totalLatency += p.lastLatencyMs;
      latencyCount++;
    }

    if (!p.lastPingAt) {
      atRiskProjects++;
    } else {
      const timeSinceLast = now - new Date(p.lastPingAt).getTime();
      if (timeSinceLast >= FIVE_DAYS_MS) {
        atRiskProjects++;
      } else {
        safeProjects++;
      }
    }
  }

  return {
    totalProjects: projects.length,
    activeProjects,
    safeProjects,
    atRiskProjects,
    totalPings,
    averageLatencyMs: latencyCount > 0 ? Math.round(totalLatency / latencyCount) : 0,
  };
}
