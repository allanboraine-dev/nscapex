import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  try {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from("schools").select("id").limit(1);

    if (error) {
      return NextResponse.json(
        {
          status: "degraded",
          database: "unreachable",
          error: error.message,
          latency_ms: Date.now() - startedAt,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        status: "healthy",
        service: "nsc-apex",
        owner: "Boraine Tech (Pty) Ltd",
        database: "connected",
        latency_ms: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        status: "unhealthy",
        error: err instanceof Error ? err.message : "Unknown error",
        latency_ms: Date.now() - startedAt,
      },
      { status: 500 }
    );
  }
}
