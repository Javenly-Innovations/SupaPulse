import { NextRequest, NextResponse } from 'next/server';
import { executeSupabasePing, normalizeSupabaseUrl } from '@/lib/supabase-pinger';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { supabaseUrl, endpoint, anonKey } = body;

    if (!supabaseUrl) {
      return NextResponse.json(
        { success: false, error: 'Supabase URL is required' },
        { status: 400 }
      );
    }

    const { normalizedUrl, projectRef, error } = normalizeSupabaseUrl(supabaseUrl);
    if (error || !normalizedUrl) {
      return NextResponse.json(
        { success: false, error: error || 'Invalid URL' },
        { status: 400 }
      );
    }

    const result = await executeSupabasePing(normalizedUrl, {
      endpoint: endpoint || '/auth/v1/health',
      anonKey: anonKey || undefined,
      timeoutMs: 12000,
    });

    return NextResponse.json({
      success: true,
      normalizedUrl,
      projectRef,
      result,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Probe failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
