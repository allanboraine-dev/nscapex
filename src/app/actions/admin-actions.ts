"use server";

import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const createQuestionSchema = z.object({
  subject: z.string().min(2),
  paper_number: z.union([z.literal(1), z.literal(2)]),
  topic: z.string().min(2),
  year: z.number().int().min(2015).max(2026),
  session: z.enum(["November", "May/June", "Exemplar"]),
  question_number: z.string().min(1),
  question_markdown: z.string().min(5),
  max_marks: z.number().int().positive(),
  high_yield_weight: z.number().int().min(1).max(10),
  rubric_steps: z.array(
    z.object({
      code: z.enum(["[M]", "[CA]", "[A]"]),
      description: z.string().min(2),
      marks: z.number().int().positive(),
    })
  ),
});

export async function adminCreateQuestion(
  rawInput: z.infer<typeof createQuestionSchema>
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const parsed = createQuestionSchema.safeParse(rawInput);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid question data." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: "Authentication required." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return { ok: false, error: "Forbidden: Boraine Tech Admin role required." };
  }

  const { data, error } = await supabase
    .from("dbe_questions")
    .insert(parsed.data)
    .select("id")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true, id: data.id };
}
