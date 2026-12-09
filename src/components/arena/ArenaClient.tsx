"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  HardDriveDownload,
  RefreshCw,
  Swords,
  Trash2,
  Trophy,
} from "lucide-react";
import { submitArenaMatch } from "@/app/actions/arena-actions";
import {
  deleteExamPack,
  enqueueOutboxEvent,
  listExamPacks,
  listOutboxEvents,
  saveExamPack,
  syncOutbox,
  type OfflineExamPack,
} from "@/lib/offline-store";
import type { DbeQuestion, School } from "@/types/database";

interface ArenaClientProps {
  questions: DbeQuestion[];
  schools: School[];
}

export function ArenaClient({ questions, schools }: ArenaClientProps) {
  const [packs, setPacks] = useState<OfflineExamPack[]>([]);
  const [pendingSync, setPendingSync] = useState(0);
  const [syncing, setSyncing] = useState(false);

  // Blitz Duel State
  const [duelActive, setDuelActive] = useState(false);
  const [duelQuestions, setDuelQuestions] = useState<DbeQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [duelResult, setDuelResult] = useState<string | null>(null);

  const refreshOfflineState = useCallback(async () => {
    try {
      const [loadedPacks, outbox] = await Promise.all([
        listExamPacks(),
        listOutboxEvents(),
      ]);
      setPacks(loadedPacks);
      setPendingSync(outbox.length);
    } catch {
      // IndexedDB unavailable in SSR
    }
  }, []);

  const handleSyncNow = useCallback(async () => {
    setSyncing(true);
    try {
      await syncOutbox(async (event) => {
        const res = await submitArenaMatch({
          client_event_id: event.client_event_id,
          ...event.payload,
        });
        return { ok: res.ok };
      });
      await refreshOfflineState();
    } finally {
      setSyncing(false);
    }
  }, [refreshOfflineState]);

  useEffect(() => {
    refreshOfflineState();
    const onOnline = () => {
      handleSyncNow();
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refreshOfflineState, handleSyncNow]);

  const subjects = Array.from(new Set(questions.map((q) => q.subject)));

  const startBlitz = () => {
    const pool = questions.slice(0, 5);
    setDuelQuestions(pool);
    setCurrentIdx(0);
    setScore(0);
    setDuelResult(null);
    setDuelActive(true);
  };

  const answerQuestion = async (gotItRight: boolean) => {
    const nextScore = gotItRight ? score + 1 : score;
    setScore(nextScore);

    if (currentIdx + 1 < duelQuestions.length) {
      setCurrentIdx((i) => i + 1);
      return;
    }

    setDuelActive(false);
    const clientEventId = crypto.randomUUID();
    const payload = {
      subject: duelQuestions[0]?.subject ?? "Mathematics",
      score: nextScore,
      total_questions: duelQuestions.length,
      duration_seconds: 90,
    };

    if (navigator.onLine) {
      const res = await submitArenaMatch({
        client_event_id: clientEventId,
        ...payload,
      });
      if (res.ok) {
        setDuelResult(
          `Blitz Complete! Scored ${nextScore}/${duelQuestions.length} (+${Math.max(
            10,
            nextScore * 25
          )} XP synced to School Leaderboard).`
        );
        return;
      }
    }

    await enqueueOutboxEvent({
      client_event_id: clientEventId,
      type: "arena_match",
      payload,
      createdAt: new Date().toISOString(),
    });
    await refreshOfflineState();
    setDuelResult(
      `Offline Blitz Saved! Scored ${nextScore}/${duelQuestions.length}. Queued in Outbox for auto-sync.`
    );
  };

  const handleDownloadPack = async (subject: string) => {
    const subjQuestions = questions.filter((q) => q.subject === subject);
    await saveExamPack(subject, subjQuestions);
    await refreshOfflineState();
  };

  const handleDeletePack = async (subject: string) => {
    await deleteExamPack(subject);
    await refreshOfflineState();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Swords className="w-6 h-6 text-emerald-400" />
            District Blitz Arena & Offline Vault
          </h1>
          <p className="text-sm apex-muted">
            5-Question DBE Duels • Provincial School Leaderboard • Load-Shedding IndexedDB Packs
          </p>
        </div>

        <button
          type="button"
          onClick={handleSyncNow}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg apex-card text-xs font-semibold hover:border-blue-500 transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
          Outbox Pending: {pendingSync}
        </button>
      </div>

      {/* Arena Blitz + Leaderboard */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 apex-card rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-base">5-Question DBE Blitz</h2>

          {!duelActive ? (
            <div className="space-y-4">
              <p className="text-sm apex-muted">
                Test your speed on authentic DBE past-paper steps. Every completed
                duel awards XP to your profile and your South African high school.
              </p>
              {duelResult && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 font-medium">
                  {duelResult}
                </div>
              )}
              <button
                type="button"
                onClick={startBlitz}
                disabled={questions.length === 0}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition"
              >
                Start District Blitz ({Math.min(5, questions.length)} Questions)
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="text-blue-400 font-semibold">
                  Question {currentIdx + 1} of {duelQuestions.length}
                </span>
                <span className="font-mono font-bold">Score: {score}</span>
              </div>
              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-sm">
                <p className="text-xs apex-muted mb-1">
                  {duelQuestions[currentIdx]?.subject} •{" "}
                  {duelQuestions[currentIdx]?.topic}
                </p>
                <p>{duelQuestions[currentIdx]?.question_markdown}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => answerQuestion(true)}
                  className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  Solved Correctly (+25 XP)
                </button>
                <button
                  type="button"
                  onClick={() => answerQuestion(false)}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold"
                >
                  Need Review (+0 XP)
                </button>
              </div>
            </div>
          )}
        </div>

        {/* District School Leaderboard */}
        <div className="lg:col-span-6 apex-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-bold text-base">District School Leaderboard</h2>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {schools.map((school, idx) => (
              <div
                key={school.id}
                className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-slate-800 flex items-center justify-center font-bold text-slate-300">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{school.name}</p>
                    <p className="apex-muted truncate">
                      {school.district}, {school.province}
                    </p>
                  </div>
                </div>
                <span className="font-mono font-bold text-emerald-400 shrink-0">
                  {school.arena_points.toLocaleString()} pts
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Offline Vault */}
      <div id="vault" className="apex-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HardDriveDownload className="w-5 h-5 text-blue-500" />
          <h2 className="font-bold text-base">
            Offline Exam Vault (IndexedDB)
          </h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((subj) => {
            const downloaded = packs.find((p) => p.subject === subj);
            return (
              <div
                key={subj}
                className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-sm">{subj}</p>
                  <p className="text-xs apex-muted">
                    {downloaded
                      ? `Cached (${(downloaded.sizeBytes / 1024).toFixed(1)} KB)`
                      : "Available for offline"}
                  </p>
                </div>
                {downloaded ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <button
                      type="button"
                      onClick={() => handleDeletePack(subj)}
                      aria-label={`Remove ${subj} pack`}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleDownloadPack(subj)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                  >
                    Download
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
