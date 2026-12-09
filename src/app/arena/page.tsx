import { AppShell } from "@/components/layout/AppShell";
import { ArenaClient } from "@/components/arena/ArenaClient";
import { DEMO_QUESTIONS, DEMO_SCHOOLS } from "@/lib/demo-data";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { DbeQuestion, School } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function ArenaPage() {
  const supabase = await createServerSupabaseClient();
  const [{ data: questions }, { data: schools }] = await Promise.all([
    supabase.from("dbe_questions").select("*"),
    supabase
      .from("schools")
      .select("*")
      .order("arena_points", { ascending: false })
      .limit(10),
  ]);

  const resolvedQuestions =
    questions && questions.length > 0
      ? (questions as DbeQuestion[])
      : DEMO_QUESTIONS;
  const resolvedSchools =
    schools && schools.length > 0 ? (schools as School[]) : DEMO_SCHOOLS;

  return (
    <AppShell>
      <ArenaClient
        questions={resolvedQuestions}
        schools={resolvedSchools}
      />
    </AppShell>
  );
}
