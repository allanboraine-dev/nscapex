"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Swords,
  WifiOff,
} from "lucide-react";
import { calculateUniversityAps } from "@/lib/aps-engine";
import type { NscSubjectMark, UniversityDegree } from "@/types/database";

const SAMPLE_DEGREES: UniversityDegree[] = [
  {
    id: "wits-cs",
    university_code: "WITS",
    university_name: "University of the Witwatersrand",
    degree_name: "BSc Computer Science",
    faculty: "Science",
    min_aps: 42,
    exclude_life_orientation: true,
    requires_nbt: false,
    subject_requirements: { Mathematics: 70, "English Home Language": 60 },
  },
  {
    id: "uct-med",
    university_code: "UCT",
    university_name: "University of Cape Town",
    degree_name: "MBChB Medicine",
    faculty: "Health Sciences",
    min_aps: 45,
    exclude_life_orientation: true,
    requires_nbt: true,
    subject_requirements: {
      Mathematics: 70,
      "Physical Sciences": 70,
      "Life Sciences": 70,
    },
  },
  {
    id: "spu-ds",
    university_code: "SPU",
    university_name: "Sol Plaatje University",
    degree_name: "BSc Data Science & Analytics",
    faculty: "Natural & Applied Sciences",
    min_aps: 30,
    exclude_life_orientation: true,
    requires_nbt: false,
    subject_requirements: { Mathematics: 60, "English Home Language": 55 },
  },
];

const INITIAL_SUBJECTS: NscSubjectMark[] = [
  { name: "Mathematics", mark: 74, isCompulsory: true },
  { name: "Physical Sciences", mark: 70, isCompulsory: false },
  { name: "English Home Language", mark: 76, isCompulsory: true },
  { name: "Afrikaans First Additional", mark: 68, isCompulsory: true },
  { name: "Life Orientation", mark: 84, isCompulsory: true },
  { name: "Life Sciences", mark: 72, isCompulsory: false },
  { name: "Accounting", mark: 71, isCompulsory: false },
];

export default function LandingPage() {
  const [subjects, setSubjects] = useState<NscSubjectMark[]>(INITIAL_SUBJECTS);
  const [selectedDegreeId, setSelectedDegreeId] = useState<string>("wits-cs");

  const selectedDegree = useMemo(
    () => SAMPLE_DEGREES.find((d) => d.id === selectedDegreeId) ?? SAMPLE_DEGREES[0],
    [selectedDegreeId]
  );

  const apsResult = useMemo(
    () => calculateUniversityAps(subjects, selectedDegree),
    [subjects, selectedDegree]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800/80 bg-slate-950/70 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm">
              NA
            </div>
            <div>
              <span className="font-bold text-base tracking-tight">NSC Apex</span>
              <span className="hidden sm:inline-block ml-2 text-xs text-slate-400">
                by Boraine Tech (Pty) Ltd
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/auth"
              className="text-sm font-medium text-slate-300 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
            >
              Launch OS
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              Grade 12 NSC / CAPS Exam Operating System
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Turn DBE Past Papers into{" "}
              <span className="text-blue-500">Guaranteed University Admission.</span>
            </h1>
            <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
              NSC Apex combines a real-time South African University APS Digital Twin,
              an Exam-Room Ghost AI that marks handwritten steps using official{" "}
              <code className="text-emerald-400">[M] [CA] [A]</code> rubrics, and
              load-shedding-proof Offline Exam Packs.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/auth"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
              >
                Start Free Matric Account
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/ghost"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-200 font-semibold text-sm transition"
              >
                <Bot className="w-4 h-4 text-blue-400" />
                Try Exam-Room Ghost
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800/80">
              <div>
                <p className="text-xl font-bold text-white">~1.2 MB</p>
                <p className="text-xs text-slate-400">Offline Subject Packs</p>
              </div>
              <div>
                <p className="text-xl font-bold text-emerald-400">5 Languages</p>
                <p className="text-xs text-slate-400">EN, AF, ZU, TN, XH</p>
              </div>
              <div>
                <p className="text-xl font-bold text-blue-400">Zero CLS</p>
                <p className="text-xs text-slate-400">Load-Shedding Ready</p>
              </div>
            </div>
          </div>

          {/* Interactive Live SA University APS Calculator */}
          <div className="lg:col-span-6 apex-card rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-blue-500" />
                <h2 className="font-bold text-base">
                  Live SA University APS Calculator
                </h2>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 font-semibold">
                {apsResult.admissionProbability}% Match
              </span>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Target Degree (Auto-applies LO Exclusion & NBT Rules)
              </label>
              <select
                value={selectedDegreeId}
                onChange={(e) => setSelectedDegreeId(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
              >
                {SAMPLE_DEGREES.map((deg) => (
                  <option key={deg.id} value={deg.id}>
                    {deg.university_code} — {deg.degree_name} (Min APS {deg.min_aps})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {subjects.slice(0, 6).map((subj, idx) => (
                <div
                  key={subj.name}
                  className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-2"
                >
                  <span className="text-xs font-medium truncate">{subj.name}</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={subj.mark}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                      setSubjects((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, mark: val } : item))
                      );
                    }}
                    className="w-16 rounded bg-slate-950 border border-slate-700 px-2 py-1 text-xs text-right font-mono text-white"
                  />
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400">Computed APS (LO Excluded)</p>
                <p className="text-2xl font-extrabold text-white">
                  {apsResult.totalAps}{" "}
                  <span className="text-sm font-normal text-slate-400">
                    / {apsResult.maxPossibleAps}
                  </span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">Required</p>
                <p
                  className={`text-lg font-bold ${
                    apsResult.meetsAps ? "text-emerald-400" : "text-amber-400"
                  }`}
                >
                  {selectedDegree.min_aps} APS
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-3 gap-6">
          <div className="apex-card rounded-2xl p-6 space-y-3">
            <Bot className="w-6 h-6 text-blue-500" />
            <h3 className="font-bold text-base">Exam-Room Ghost AI</h3>
            <p className="text-sm text-slate-400">
              Snap handwritten Maths or Physics steps. On-device compression cuts mobile
              data by ~80% before Gemini marks every [M], [CA], and [A] step.
            </p>
          </div>
          <div className="apex-card rounded-2xl p-6 space-y-3">
            <Swords className="w-6 h-6 text-emerald-400" />
            <h3 className="font-bold text-base">District Blitz Arena</h3>
            <p className="text-sm text-slate-400">
              Compete in 5-question timed DBE duels to earn XP and lift your high school
              up the Provincial & District Leaderboard.
            </p>
          </div>
          <div className="apex-card rounded-2xl p-6 space-y-3">
            <WifiOff className="w-6 h-6 text-amber-400" />
            <h3 className="font-bold text-base">Load-Shedding Offline Vault</h3>
            <p className="text-sm text-slate-400">
              Download lightweight ~1.2 MB subject packs into IndexedDB. Study 100%
              offline and auto-sync scores when signal returns.
            </p>
          </div>
        </section>

        {/* B2C vs CSI Pricing */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold">
              Built for Every South African Learner
            </h2>
            <p className="text-sm text-slate-400 mt-2">
              Transparent ZAR pricing for families and CSI corporate sponsors.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            <div className="apex-card rounded-2xl p-6 space-y-4">
              <p className="text-xs font-semibold uppercase text-slate-400">Free Tier</p>
              <p className="text-3xl font-extrabold">R0 <span className="text-sm font-normal text-slate-400">/month</span></p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Full APS Digital Twin</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> 5 Ghost AI markings / day</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Offline Exam Vault</li>
              </ul>
            </div>

            <div className="apex-card rounded-2xl p-6 space-y-4 border-blue-500/60 ring-1 ring-blue-500/30">
              <p className="text-xs font-semibold uppercase text-blue-400">Apex Pro (B2C)</p>
              <p className="text-3xl font-extrabold">R79 <span className="text-sm font-normal text-slate-400">/month</span></p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Unlimited Ghost AI Markings</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> 5-Language Voice Feedback</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> WhatsApp Parent Weekly Digest</li>
              </ul>
            </div>

            <div className="apex-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                <p className="text-xs font-semibold uppercase text-amber-400">CSI School Cohort</p>
              </div>
              <p className="text-3xl font-extrabold">R45 <span className="text-sm font-normal text-slate-400">/seat/mo</span></p>
              <ul className="space-y-2 text-sm text-slate-300">
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Sponsored Quintile 1–3 Seats</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Zero-PII Impact Telemetry</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> ZAR Mobile Data Bounties</li>
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Boraine Tech (Pty) Ltd. NSC Apex — The Matric Exam Operating System.
      </footer>
    </div>
  );
}
