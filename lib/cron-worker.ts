import { pingAllDueProjects } from './storage';

declare global {
  var __supapulse_interval_started: boolean | undefined;
}

/**
 * Initializes the background keep-alive loop.
 * Runs every 10 minutes to verify if any Supabase project has reached its 24h ping schedule.
 */
export function ensureCronWorkerRunning(): void {
  if (typeof window !== 'undefined') return;
  if (global.__supapulse_interval_started) return;

  global.__supapulse_interval_started = true;
  console.log('[SupaPulse] Background Keep-Alive interval registered (checking every 10 minutes)');

  // Run initial check after 5 seconds to catch any overdue projects
  setTimeout(async () => {
    try {
      const outcome = await pingAllDueProjects();
      if (outcome.results.length > 0) {
        console.log(`[SupaPulse] Boot cron pinged ${outcome.results.length} due Supabase database(s).`);
      }
    } catch (err) {
      console.error('[SupaPulse] Boot cron check failed:', err);
    }
  }, 5000);

  // Repeat every 10 minutes (600,000ms)
  setInterval(async () => {
    try {
      const outcome = await pingAllDueProjects();
      if (outcome.results.length > 0) {
        console.log(`[SupaPulse] Periodic keep-alive pinged ${outcome.results.length} Supabase database(s).`);
      }
    } catch (err) {
      console.error('[SupaPulse] Periodic keep-alive error:', err);
    }
  }, 10 * 60 * 1000);
}
