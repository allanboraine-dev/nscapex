"use server";

import { z } from "zod";
import { calculateUniversityAps } from "@/lib/aps-engine";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { NscSubjectMark, UniversityDegree } from "@/types/database";

const saveApsSchema = z.object({
  subjects: z
    .array(
      z.object({
        name: z.string().min(1),
        mark: z.number().min(0).max(100),
        isCompulsory: z.boolean(),
      })
    )
    .length(7),
  targetDegreeId: z.string().uuid().nullable(),
});

export async function saveLearnerApsProfile(rawInput: {
  subjects: NscSubjectMark[];
  targetDegreeId: string | null;
}): Promise<{ ok: true; computedAps: number; probability: number } | { ok: false; error: string }> {
  const parsed = saveApsSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: "Invalid APS subject payload." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  let degree: UniversityDegree | null = null;
  if (parsed.data.targetDegreeId) {
    const { data } = await supabase
      .from("university_degrees")
      .select("*")
      .eq("id", parsed.data.targetDegreeId)
      .single();
    degree = (data as UniversityDegree | null) ?? null;

    await supabase
      .from("profiles")
      .update({ target_degree_id: parsed.data.targetDegreeId })
      .eq("id", user.id);
  }

  const calc = calculateUniversityAps(parsed.data.subjects, degree);

  const { error } = await supabase
    .from("learner_aps_profiles")
    .upsert(
      {
        learner_id: user.id,
        subjects: parsed.data.subjects,
        computed_aps: calc.totalAps,
        admission_probability: calc.admissionProbability,
      },
      { onConflict: "learner_id" }
    );

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    computedAps: calc.totalAps,
    probability: calc.admissionProbability,
  };
}
