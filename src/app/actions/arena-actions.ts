"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const arenaMatchSchema = z.object({
  client_event_id: z.string().min(8),
  subject: z.string().min(1),
  score: z.number().int().min(0),
  total_questions: z.number().int().positive(),
  duration_seconds: z.number().int().min(0),
});

export async function submitArenaMatch(
  rawInput: z.infer<typeof arenaMatchSchema>
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; error: string }> {
  const parsed = arenaMatchSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid Arena match payload." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data, error } = await supabase.rpc("submit_arena_match_result", {
    p_client_event_id: parsed.data.client_event_id,
    p_subject: parsed.data.subject,
    p_score: parsed.data.score,
    p_total_questions: parsed.data.total_questions,
    p_duration_seconds: parsed.data.duration_seconds,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, data: (data as Record<string, unknown>) ?? {} };
}
