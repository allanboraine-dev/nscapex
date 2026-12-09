"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { School, UniversityDegree, UserRole } from "@/types/database";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<UserRole>("learner");
  const [schoolId, setSchoolId] = useState("");
  const [degreeId, setDegreeId] = useState("");
  const [schools, setSchools] = useState<School[]>([]);
  const [degrees, setDegrees] = useState<UniversityDegree[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("schools")
      .select("id, name, province")
      .order("name")
      .then(({ data }) => {
        if (data) setSchools(data as School[]);
      });
    supabase
      .from("university_degrees")
      .select("id, university_code, degree_name")
      .order("university_code")
      .then(({ data }) => {
        if (data) setDegrees(data as UniversityDegree[]);
      });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();

    try {
      if (mode === "magic") {
        const { error: magicErr } = await supabase.auth.signInWithOtp({
          email,
          options: {
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (magicErr) throw magicErr;
        setMessage("Magic link sent! Check your email inbox to sign in.");
      } else if (mode === "signin") {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInErr) throw signInErr;
        router.push("/dashboard");
        router.refresh();
      } else {
        const { error: signUpErr } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              role,
              school_id: schoolId || null,
              target_degree_id: degreeId || null,
            },
          },
        });
        if (signUpErr) throw signUpErr;
        setMessage(
          "Account provisioned! Check your email to confirm, or sign in directly if email confirmation is disabled."
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md apex-card rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </Link>
          <span className="inline-flex items-center gap-1 text-xs text-blue-400 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Supabase Auth
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === "signin"
              ? "Sign in to NSC Apex"
              : mode === "signup"
                ? "Create Matric OS Account"
                : "Passwordless Magic Link"}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Boraine Tech (Pty) Ltd • Multi-Tenant Grade 12 Platform
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-900 border border-slate-800">
          {(["signin", "signup", "magic"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setMode(tab);
                setError(null);
                setMessage(null);
              }}
              className={`py-1.5 rounded-lg text-xs font-semibold transition ${
                mode === tab
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {tab === "signin"
                ? "Sign In"
                : tab === "signup"
                  ? "Sign Up"
                  : "Magic Link"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Thabo Mokoena"
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Account Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
                >
                  <option value="learner">Grade 12 Learner</option>
                  <option value="parent">Parent / Guardian</option>
                  <option value="csi_sponsor">CSI Corporate Sponsor</option>
                </select>
              </div>

              {role === "learner" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      South African High School
                    </label>
                    <select
                      value={schoolId}
                      onChange={(e) => setSchoolId(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Select your school (optional)</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.province})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Target University Degree
                    </label>
                    <select
                      value={degreeId}
                      onChange={(e) => setDegreeId(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
                    >
                      <option value="">Select target degree (optional)</option>
                      {degrees.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.university_code} — {d.degree_name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="learner@school.co.za"
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
            />
          </div>

          {mode !== "magic" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
              />
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {error}
            </div>
          )}

          {message && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            {mode === "magic" ? (
              <Mail className="w-4 h-4" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading
              ? "Processing..."
              : mode === "signin"
                ? "Sign In"
                : mode === "signup"
                  ? "Create Account"
                  : "Send Magic Link"}
          </button>
        </form>
      </div>
    </div>
  );
}
