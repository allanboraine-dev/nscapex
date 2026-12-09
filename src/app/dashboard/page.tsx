import { AppShell } from "@/components/layout/AppShell";
import { ApsTwinClient } from "@/components/dashboard/ApsTwinClient";
import { DEMO_DEGREES, DEMO_QUESTIONS } from "@/lib/demo-data";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  DbeQuestion,
  NscSubjectMark,
  UniversityDegree,
} from "@/types/database";

export const dynamic = "force-dynamic";

const DEFAULT_SUBJECTS: NscSubjectMark[] = [
  { name: "Mathematics", mark: 68, isCompulsory: true },
  { name: "Physical Sciences", mark: 64, isCompulsory: false },
  { name: "English Home Language", mark: 74, isCompulsory: true },
  { name: "Afrikaans First Additional", mark: 66, isCompulsory: true },
  { name: "Life Orientation", mark: 82, isCompulsory: true },
  { name: "Life Sciences", mark: 71, isCompulsory: false },
  { name: "Accounting", mark: 69, isCompulsory: false },
];

export default async function DashboardPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: degreesData }, { data: questionsData }] = await Promise.all([
    supabase.from("university_degrees").select("*").order("min_aps", { ascending: false }),
    supabase
      .from("dbe_questions")
      .select("*")
      .order("high_yield_weight", { ascending: false })
      .limit(3),
  ]);

  let subjects = DEFAULT_SUBJECTS;
  let targetDegreeId: string | null = null;
  let parentLinkCode: string | null = null;
  let streakDays = 0;
  let arenaXp = 0;

  if (user) {
    const [{ data: profile }, { data: apsProfile }] = await Promise.all([
      supabase
        .from("profiles")
        .select("target_degree_id, parent_link_code, streak_days, arena_xp")
        .eq("id", user.id)
        .single(),
      supabase
        .from("learner_aps_profiles")
        .select("subjects")
        .eq("learner_id", user.id)
        .single(),
    ]);

    if (profile) {
      targetDegreeId = profile.target_degree_id;
      parentLinkCode = profile.parent_link_code;
      streakDays = profile.streak_days;
      arenaXp = profile.arena_xp;
    }
    if (apsProfile?.subjects && Array.isArray(apsProfile.subjects)) {
      subjects = apsProfile.subjects as NscSubjectMark[];
    }
  }

  const degrees =
    degreesData && degreesData.length > 0
      ? (degreesData as UniversityDegree[])
      : DEMO_DEGREES;
  const topQuestions =
    questionsData && questionsData.length > 0
      ? (questionsData as DbeQuestion[])
      : DEMO_QUESTIONS.slice(0, 3);

  return (
    <AppShell>
      <ApsTwinClient
        initialSubjects={subjects}
        degrees={degrees}
        initialDegreeId={targetDegreeId}
        topQuestions={topQuestions}
        isAuthenticated={Boolean(user)}
        parentLinkCode={parentLinkCode}
        streakDays={streakDays}
        arenaXp={arenaXp}
      />
    </AppShell>
  );
}
