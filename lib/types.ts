export interface PingLog {
  id: string;
  timestamp: string;
  status: number;
  latencyMs: number;
  success: boolean;
  endpoint: string;
  message: string;
  headersSummary?: Record<string, string>;
  isPausedDetected?: boolean;
}

export interface SupabaseProject {
  id: string;
  name: string;
  supabaseUrl: string;
  projectRef: string;
  anonKey?: string;
  endpoint: string; // e.g. '/auth/v1/health' | '/rest/v1/'
  intervalHours: number; // default 24 (1 day)
  createdAt: string;
  lastPingAt: string | null;
  lastStatus: number | null;
  lastLatencyMs: number | null;
  lastSuccess: boolean | null;
  lastMessage: string | null;
  nextPingDue: string;
  active: boolean;
  pingCount: number;
  history: PingLog[];
}

export interface PingResult {
  status: number;
  latencyMs: number;
  success: boolean;
  endpoint: string;
  message: string;
  headersSummary?: Record<string, string>;
  isPausedDetected?: boolean;
  timestamp: string;
}

export interface ProjectStats {
  totalProjects: number;
  activeProjects: number;
  safeProjects: number;
  atRiskProjects: number;
  totalPings: number;
  averageLatencyMs: number;
}
