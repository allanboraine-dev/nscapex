import { redirect } from "next/navigation";
import { ShieldCheck, Building2 } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function SponsorPortalPage() {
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

  if (!profile || (profile.role !== "csi_sponsor" && profile.role !== "admin")) {
    return (
      <AppShell>
        <div className="apex-card rounded-2xl p-8 text-center space-y-2">
          <h1 className="text-xl font-bold">CSI Sponsor Portal Restricted</h1>
          <p className="text-sm apex-muted">
            This portal is restricted to verified CSI Corporate Sponsors and Boraine Tech Admins.
          </p>
        </div>
      </AppShell>
    );
  }

  const { data: cohorts } = await supabase
    .from("csi_cohorts")
    .select("id, cohort_name, funded_seats, data_bounty_zar, schools(name, province, arena_points)");

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            CSI Sponsor Impact Console
          </h1>
          <p className="text-sm apex-muted">
            Aggregated Cohort Telemetry • Zero Learner PII • ZAR Data-Bounty Pools
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">Active Cohorts</p>
            <p className="text-2xl font-extrabold mt-1">{cohorts?.length ?? 0}</p>
          </div>
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">Total Funded Seats</p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">
              {cohorts?.reduce((sum, c) => sum + (c.funded_seats ?? 0), 0) ?? 0}
            </p>
          </div>
          <div className="apex-card rounded-2xl p-5">
            <p className="text-xs apex-muted">Data Bounty Pool (ZAR)</p>
            <p className="text-2xl font-extrabold text-blue-400 mt-1">
              R{cohorts?.reduce((sum, c) => sum + Number(c.data_bounty_zar ?? 0), 0).toLocaleString() ?? 0}
            </p>
          </div>
        </div>

        <div className="apex-card rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-500" />
            <h2 className="font-bold text-base">Sponsored School Cohorts</h2>
          </div>
          {!cohorts || cohorts.length === 0 ? (
            <p className="text-sm apex-muted">
              No CSI cohorts assigned yet. Contact Boraine Tech Enterprise Ops to provision Quintile 1–3 seats.
            </p>
          ) : (
            <div className="space-y-2">
              {cohorts.map((c) => (
                <div
                  key={c.id}
                  className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold">{c.cohort_name}</span>
                  <span className="text-emerald-400 font-mono">
                    {c.funded_seats} seats • R{c.data_bounty_zar}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
