import { AppShell } from "@/components/layout/AppShell";
import { GhostClient } from "@/components/ghost/GhostClient";
import { DEMO_QUESTIONS } from "@/lib/demo-data";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { DbeQuestion } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function GhostPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("dbe_questions")
    .select("*")
    .order("subject")
    .order("paper_number");

  const questions =
    data && data.length > 0 ? (data as DbeQuestion[]) : DEMO_QUESTIONS;

  return (
    <AppShell>
      <GhostClient questions={questions} />
    </AppShell>
  );
}
