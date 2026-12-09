import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminConsolePage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") {
    return (
      <AppShell>
        <div className="apex-card rounded-2xl p-8 text-center space-y-2">
          <h1 className="text-xl font-bold">Admin Console Restricted</h1>
          <p className="text-sm apex-muted">
            Only Boraine Tech Curriculum & Operations Admins can access this console.
          </p>
        </div>
      </AppShell>
    );
  }

  const [{ count: questionCount }, { count: degreeCount }, { count: schoolCount }] =
    await Promise.all([
      supabase.from("dbe_questions").select("id", { count: "exact", head: true }),
      supabase.from("university_degrees").select("id", { count: "exact", head: true }),
      supabase.from("schools").select("id", { count: "exact", head: true }),
    ]);

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-500" />
            Boraine Tech Curriculum & Ops Console
          </h1>
          <p className="text-sm apex-muted">
            Manage DBE Past-Paper Questions, [M]/[CA]/[A] Rubrics, and SA University APS Rules
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">DBE Questions</p>
            <p className="text-2xl font-extrabold mt-1">{questionCount ?? 0}</p>
          </div>
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">University Degrees</p>
            <p className="text-2xl font-extrabold mt-1">{degreeCount ?? 0}</p>
          </div>
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">Registered Schools</p>
            <p className="text-2xl font-extrabold mt-1">{schoolCount ?? 0}</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
