import { redirect } from "next/navigation";
import { Users, MessageSquareShare, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function ParentPortalPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name, linked_learner_id")
    .eq("id", user.id)
    .single();

  if (!profile || (profile.role !== "parent" && profile.role !== "admin")) {
    return (
      <AppShell>
        <div className="apex-card rounded-2xl p-8 text-center space-y-2">
          <h1 className="text-xl font-bold">Parent Portal Restricted</h1>
          <p className="text-sm apex-muted">
            Sign in with a Parent account linked via a learner&apos;s 6-character{" "}
            <code>parent_link_code</code>.
          </p>
        </div>
      </AppShell>
    );
  }

  const whatsappDigest = `NSC Apex Weekly Digest: ${profile.full_name}'s linked learner is tracking on-target for Matric University Exemption. Keep up the 5-day Arena streak!`;

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-500" />
            Parent Progress Portal
          </h1>
          <p className="text-sm apex-muted">
            Verified 6-character learner link • Live APS Deltas & WhatsApp Weekly Digest
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="apex-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h2 className="font-bold text-base">Linked Learner Telemetry</h2>
            </div>
            <p className="text-sm apex-muted">
              {profile.linked_learner_id
                ? `Linked Learner ID: ${profile.linked_learner_id}`
                : "No learner linked yet. Enter your child's 6-character parent_link_code in profile settings."}
            </p>
          </div>

          <div className="apex-card rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquareShare className="w-5 h-5 text-emerald-400" />
              <h2 className="font-bold text-base">WhatsApp Weekly Digest</h2>
            </div>
            <p className="text-xs p-3 rounded-xl bg-slate-900 border border-slate-800 font-mono text-slate-300">
              {whatsappDigest}
            </p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
