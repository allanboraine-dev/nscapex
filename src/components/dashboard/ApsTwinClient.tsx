"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  GraduationCap,
  Save,
  TrendingUp,
} from "lucide-react";
import { saveLearnerApsProfile } from "@/app/actions/aps-actions";
import { calculateUniversityAps, markToNscLevel } from "@/lib/aps-engine";
import type {
  DbeQuestion,
  NscSubjectMark,
  UniversityDegree,
} from "@/types/database";

interface ApsTwinClientProps {
  initialSubjects: NscSubjectMark[];
  degrees: UniversityDegree[];
  initialDegreeId: string | null;
  topQuestions: DbeQuestion[];
  isAuthenticated: boolean;
  parentLinkCode: string | null;
  streakDays: number;
  arenaXp: number;
}

export function ApsTwinClient({
  initialSubjects,
  degrees,
  initialDegreeId,
  topQuestions,
  isAuthenticated,
  parentLinkCode,
  streakDays,
  arenaXp,
}: ApsTwinClientProps) {
  const [subjects, setSubjects] = useState<NscSubjectMark[]>(initialSubjects);
  const [selectedDegreeId, setSelectedDegreeId] = useState<string>(
    initialDegreeId ?? degrees[0]?.id ?? ""
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const selectedDegree = useMemo(
    () => degrees.find((d) => d.id === selectedDegreeId) ?? degrees[0] ?? null,
    [degrees, selectedDegreeId]
  );

  const aps = useMemo(
    () => calculateUniversityAps(subjects, selectedDegree),
    [subjects, selectedDegree]
  );

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (aps.admissionProbability / 100) * circumference;

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    const res = await saveLearnerApsProfile({
      subjects,
      targetDegreeId: selectedDegree?.id ?? null,
    });
    setSaving(false);
    if (res.ok) {
      setSaveMessage(`Saved! APS ${res.computedAps} (${res.probability}% match)`);
    } else {
      setSaveMessage(res.error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            APS Digital Twin
          </h1>
          <p className="text-sm apex-muted">
            Real-time South African University Admission Probability & High-Yield DBE Priorities
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="apex-card px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs">
            <Flame className="w-4 h-4 text-amber-400" />
            <span className="font-semibold">{streakDays}d Streak</span>
            <span className="text-slate-600">|</span>
            <span className="text-blue-400 font-semibold">{arenaXp} XP</span>
          </div>
          {parentLinkCode && (
            <div className="apex-card px-3 py-1.5 rounded-lg text-xs">
              Parent Code:{" "}
              <span className="font-mono font-bold text-emerald-400">
                {parentLinkCode}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Top Telemetry Row */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Radial Admission Probability Gauge */}
        <div className="lg:col-span-5 apex-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-blue-500" />
              <h2 className="font-bold text-base">Admission Probability</h2>
            </div>
            {selectedDegree?.requires_nbt && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-[11px] font-semibold">
                NBT Required
              </span>
            )}
          </div>

          <div className="flex items-center gap-6 py-2">
            <div className="relative w-32 h-32 shrink-0">
              <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="10"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={
                    aps.admissionProbability >= 75
                      ? "#10b981"
                      : aps.admissionProbability >= 50
                        ? "#f59e0b"
                        : "#ef4444"
                  }
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold">
                  {aps.admissionProbability}%
                </span>
                <span className="text-[10px] apex-muted uppercase">Match</span>
              </div>
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <div>
                <p className="text-xs apex-muted">Computed APS</p>
                <p className="text-2xl font-extrabold">
                  {aps.totalAps}{" "}
                  <span className="text-xs font-normal apex-muted">
                    / {aps.maxPossibleAps}
                  </span>
                </p>
              </div>
              <p className="text-xs apex-muted">
                {aps.excludedLifeOrientation
                  ? "Life Orientation excluded per university rules."
                  : "Life Orientation included."}
              </p>
              {aps.meetsAps ? (
                <p className="inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Meets Min APS ({selectedDegree?.min_aps ?? 30})
                </p>
              ) : (
                <p className="inline-flex items-center gap-1 text-xs text-amber-400 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {aps.apsGap} APS points below target
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium apex-muted mb-1">
              Target SA University Degree
            </label>
            <select
              value={selectedDegreeId}
              onChange={(e) => setSelectedDegreeId(e.target.value)}
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              {degrees.map((deg) => (
                <option key={deg.id} value={deg.id}>
                  {deg.university_code} — {deg.degree_name} (Min {deg.min_aps})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* 7 NSC Subjects Editor */}
        <div className="lg:col-span-7 apex-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-base">7 NSC Subject Marks</h2>
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold transition"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? "Saving..." : "Save Twin"}
              </button>
            )}
          </div>

          {saveMessage && (
            <p className="text-xs text-emerald-400 font-medium">{saveMessage}</p>
          )}

          <div className="space-y-2.5">
            {subjects.map((subj, idx) => {
              const level = markToNscLevel(subj.mark);
              return (
                <div
                  key={subj.name}
                  className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{subj.name}</p>
                    <p className="text-[11px] apex-muted">
                      NSC Level {level} {subj.isCompulsory ? "• Compulsory" : "• Elective"}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={subj.mark}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setSubjects((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, mark: val } : item
                          )
                        );
                      }}
                      className="w-24 sm:w-32 accent-blue-600"
                    />
                    <span className="w-12 text-right font-mono text-sm font-bold">
                      {subj.mark}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Top 3 High-Yield DBE Topics */}
      <div className="apex-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h2 className="font-bold text-base">
            Top 3 High-Yield DBE Paper 1 & 2 Topic Priorities
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          {topQuestions.slice(0, 3).map((q) => (
            <div
              key={q.id}
              className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-blue-400">
                  {q.subject} • P{q.paper_number}
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-semibold">
                  Yield {q.high_yield_weight}/10
                </span>
              </div>
              <p className="font-semibold text-sm">{q.topic}</p>
              <p className="text-xs apex-muted">
                {q.year} {q.session} • {q.question_number} ({q.max_marks} marks)
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
