"use client";

import { useState } from "react";
import {
  Bot,
  Camera,
  CheckCircle2,
  Send,
  Volume2,
  XCircle,
  AlertCircle,
} from "lucide-react";
import { evaluateGhostStep } from "@/app/actions/evaluate-ghost-step";
import { ScanPreviewImage } from "@/components/ui/ScanPreviewImage";
import { compressHandwrittenScan } from "@/lib/image-compressor";
import { createClient } from "@/lib/supabase/client";
import type {
  DbeQuestion,
  GhostEvaluationResult,
  SupportedLanguage,
} from "@/types/database";

const LANGUAGES: SupportedLanguage[] = [
  "English",
  "Afrikaans",
  "isiZulu",
  "Setswana",
  "isiXhosa",
];

export function GhostClient({ questions }: { questions: DbeQuestion[] }) {
  const [selectedId, setSelectedId] = useState(questions[0]?.id ?? "");
  const [language, setLanguage] = useState<SupportedLanguage>("English");
  const [stepText, setStepText] = useState("");
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanStoragePath, setScanStoragePath] = useState<string | undefined>();
  const [compressionNote, setCompressionNote] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<GhostEvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeQuestion =
    questions.find((q) => q.id === selectedId) ?? questions[0];

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const compressed = await compressHandwrittenScan(file, 1024, 0.75);
      setScanPreviewUrl(compressed.base64DataUrl);
      setCompressionNote(
        `Compressed ${Math.round(compressed.originalBytes / 1024)}KB → ${Math.round(
          compressed.compressedBytes / 1024
        )}KB (-${compressed.savingsPercent}% data)`
      );

      // Upload to Supabase Storage bucket `handwritten-scans` if authenticated
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const path = `${user.id}/${Date.now()}.jpg`;
        const { error: uploadErr } = await supabase.storage
          .from("handwritten-scans")
          .upload(path, compressed.blob, { contentType: "image/jpeg" });
        if (!uploadErr) {
          setScanStoragePath(path);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to process camera scan."
      );
    }
  };

  const handleEvaluate = async () => {
    if (!activeQuestion) return;
    setEvaluating(true);
    setError(null);

    const res = await evaluateGhostStep({
      questionId: activeQuestion.id,
      questionMarkdown: activeQuestion.question_markdown,
      rubricSteps: activeQuestion.rubric_steps,
      maxMarks: activeQuestion.max_marks,
      stepText,
      scanStoragePath,
      scanBase64DataUrl: scanPreviewUrl ?? undefined,
      language,
    });

    setEvaluating(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setResult(res.data);
  };

  const speakFeedback = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Bot className="w-6 h-6 text-blue-500" />
            Exam-Room Ghost
          </h1>
          <p className="text-sm apex-muted">
            DBE Chief Marker AI • Line-by-line [M] / [CA] / [A] Step Evaluation
          </p>
        </div>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
          className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-semibold text-white"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              Feedback: {lang}
            </option>
          ))}
        </select>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left Pane: DBE Past-Paper Question */}
        <div className="lg:col-span-6 apex-card rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium apex-muted mb-1">
              Select DBE Past-Paper Question
            </label>
            <select
              value={selectedId}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setResult(null);
              }}
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-white"
            >
              {questions.map((q) => (
                <option key={q.id} value={q.id}>
                  {q.subject} P{q.paper_number} ({q.year}) — {q.question_number}: {q.topic}
                </option>
              ))}
            </select>
          </div>

          {activeQuestion && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-1 rounded-full bg-blue-500/15 text-blue-400 font-semibold">
                  {activeQuestion.year} {activeQuestion.session} •{" "}
                  {activeQuestion.question_number}
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  [{activeQuestion.max_marks} Marks]
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 text-sm leading-relaxed">
                {activeQuestion.question_markdown}
              </div>

              {activeQuestion.diagram_svg && (
                <div className="w-full aspect-video overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <div
                    className="w-full h-full"
                    dangerouslySetInnerHTML={{ __html: activeQuestion.diagram_svg }}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Pane: Camera Capture, Scratchpad & Rubric Breakdown */}
        <div className="lg:col-span-6 space-y-4">
          <div className="apex-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm">Handwritten Scan & Scratchpad</h2>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer transition">
                <Camera className="w-3.5 h-3.5 text-blue-400" />
                Capture Work
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleCapture}
                  className="hidden"
                />
              </label>
            </div>

            {compressionNote && (
              <p className="text-[11px] text-emerald-400 font-medium">
                {compressionNote}
              </p>
            )}

            <ScanPreviewImage
              src={scanPreviewUrl}
              alt="Handwritten working scan"
              aspectRatio="video"
            />

            <textarea
              rows={4}
              value={stepText}
              onChange={(e) => setStepText(e.target.value)}
              placeholder="Type your equation steps here (e.g. f'(x) = 3x^2 - 12x + 9 = 0)..."
              className="w-full rounded-xl bg-slate-900 border border-slate-700 p-3 text-sm font-mono text-white"
            />

            {error && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleEvaluate}
              disabled={evaluating}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
            >
              <Send className="w-4 h-4" />
              {evaluating ? "Marking with DBE Rubric..." : "Evaluate Step"}
            </button>
          </div>

          {result && (
            <div className="apex-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-extrabold">
                    {result.marks_awarded} / {result.max_marks} Marks
                  </span>
                  <span className="px-2 py-0.5 rounded text-xs font-mono bg-blue-500/15 text-blue-400">
                    {result.dbe_code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => speakFeedback(result.spoken_feedback)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                >
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                  Listen
                </button>
              </div>

              <div className="space-y-2">
                {result.line_analysis.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start gap-2.5 text-xs"
                  >
                    {line.status === "valid" ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    ) : line.status === "error" ? (
                      <XCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-semibold text-slate-200">
                        <span className="font-mono text-blue-400 mr-1.5">
                          {line.code}
                        </span>
                        {line.step}
                      </p>
                      <p className="apex-muted mt-0.5">{line.note}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-xs text-blue-200">
                <span className="font-bold">Socratic Hint ({language}): </span>
                {result.socratic_hint}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
