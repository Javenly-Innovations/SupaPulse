import { PingResult } from './types';

/**
 * Normalizes user input into a canonical Supabase URL and extracts the project reference.
 */
export function normalizeSupabaseUrl(input: string): { normalizedUrl: string; projectRef: string; error?: string } {
  if (!input || !input.trim()) {
    return { normalizedUrl: '', projectRef: '', error: 'Please enter a Supabase URL or project reference.' };
  }

  let clean = input.trim().toLowerCase();

  // If user only provided project ref (e.g., 20 lowercase alphanumeric characters)
  if (/^[a-z0-9_-]{10,30}$/.test(clean)) {
    return {
      normalizedUrl: `https://${clean}.supabase.co`,
      projectRef: clean,
    };
  }

  // Ensure scheme
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = 'https://' + clean;
  }

  try {
    const urlObj = new URL(clean);
    // Remove trailing slash
    const normalizedUrl = `${urlObj.protocol}//${urlObj.host}`;

    // Extract project ref (e.g. "xyz123" from "xyz123.supabase.co")
    const match = urlObj.host.match(/^([a-z0-9_-]+)\.supabase\.co/);
    const projectRef = match ? match[1] : urlObj.hostname.split('.')[0] || 'custom';

    return { normalizedUrl, projectRef };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Invalid URL format';
    return { normalizedUrl: '', projectRef: '', error: `Invalid URL format: ${message}` };
  }
}

/**
 * Executes an actual HTTP ping to a Supabase project and measures exact roundtrip latency and status.
 */
export async function executeSupabasePing(
  supabaseUrl: string,
  options?: {
    endpoint?: string;
    anonKey?: string;
    timeoutMs?: number;
  }
): Promise<PingResult> {
  const endpoint = options?.endpoint || '/auth/v1/health';
  const timeoutMs = options?.timeoutMs || 10000;
  const anonKey = options?.anonKey?.trim();

  const targetUrl = `${supabaseUrl.replace(/\/+$/, '')}${endpoint.startsWith('/') ? endpoint : '/' + endpoint}`;
  const timestamp = new Date().toISOString();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    'User-Agent': 'SupaPulse-KeepAlive-Bot/1.0 (+https://supabase.com/docs/guides/platform/pausing)',
    'Accept': 'application/json, text/plain, */*',
  };

  if (anonKey) {
    headers['apikey'] = anonKey;
    headers['Authorization'] = `Bearer ${anonKey}`;
  }

  const startTime = performance.now();

  try {
    const response = await fetch(targetUrl, {
      method: 'GET',
      headers,
      signal: controller.signal,
      cache: 'no-store',
    });

    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    let bodyText = '';
    try {
      bodyText = await response.text();
    } catch {
      bodyText = '';
    }

    const headersSummary: Record<string, string> = {};
    const relevantHeaders = ['content-type', 'server', 'cf-ray', 'date', 'x-kong-proxy-latency'];
    relevantHeaders.forEach((h) => {
      const val = response.headers.get(h);
      if (val) headersSummary[h] = val;
    });

    const isPaused = 
      response.status === 503 || 
      bodyText.toLowerCase().includes('project is paused') ||
      bodyText.toLowerCase().includes('paused project') ||
      bodyText.toLowerCase().includes('database is unavailable');

    // Supabase project responses:
    // 200 - OK (GoTrue health check / Rest API with anon key)
    // 401 - Unauthorized on /rest/v1/ without anon key (still counts as activity on Kong & PostgREST proxy)
    // 503 - Paused
    const isSuccess = (response.status >= 200 && response.status < 400) || (!anonKey && response.status === 401);

    let message = '';
    if (isPaused) {
      message = 'Project detected as PAUSED by Supabase. You must restore it from the Supabase dashboard.';
    } else if (response.status === 200) {
      message = `Active & healthy (HTTP 200 OK). Ping registered successfully with ${latencyMs}ms latency.`;
    } else if (response.status === 401 && !anonKey) {
      message = `Supabase Gateway reached (HTTP 401 expected without anon key). Project traffic registered! Add an Anon Key for full database query verification.`;
    } else {
      message = `Supabase responded with HTTP ${response.status} (${response.statusText || 'Response received'}). Latency: ${latencyMs}ms.`;
    }

    return {
      status: response.status,
      latencyMs,
      success: isSuccess && !isPaused,
      endpoint,
      message,
      headersSummary,
      isPausedDetected: isPaused,
      timestamp,
    };
  } catch (error: unknown) {
    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    let errMsg = 'Network or connection error';
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errMsg = `Connection timed out after ${timeoutMs / 1000}s`;
      } else {
        errMsg = error.message;
      }
    }

    return {
      status: 0,
      latencyMs,
      success: false,
      endpoint,
      message: `Failed to ping: ${errMsg}`,
      isPausedDetected: false,
      timestamp,
    };
  }
}
