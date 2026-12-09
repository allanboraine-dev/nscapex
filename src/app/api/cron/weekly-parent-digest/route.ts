import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/env";
import { logger } from "@/lib/logger";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const startedAt = Date.now();
  const env = getServerEnv();
  const authHeader = req.headers.get("authorization");

  if (env.CRON_SECRET && authHeader !== `Bearer ${env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const admin = createAdminSupabaseClient();
    const { data: parents, error } = await admin
      .from("profiles")
      .select("id, full_name, linked_learner_id")
      .eq("role", "parent")
      .not("linked_learner_id", "is", null);

    if (error) {
      throw new Error(error.message);
    }

    logger.info({
      event: "weekly_parent_digest_cron_completed",
      duration_ms: Date.now() - startedAt,
      metadata: { parentCount: parents?.length ?? 0 },
    });

    return NextResponse.json({
      ok: true,
      processed_parents: parents?.length ?? 0,
      duration_ms: Date.now() - startedAt,
    });
  } catch (err) {
    logger.error({
      event: "weekly_parent_digest_cron_failed",
      duration_ms: Date.now() - startedAt,
      error: err instanceof Error ? err.message : "Unknown cron error",
    });
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}
