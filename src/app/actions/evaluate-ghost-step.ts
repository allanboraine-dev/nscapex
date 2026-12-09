"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";
import { getServerEnv } from "@/env";
import { logger } from "@/lib/logger";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GhostEvaluationResult, RubricStep } from "@/types/database";

const evaluateInputSchema = z.object({
  questionId: z.string().uuid(),
  questionMarkdown: z.string().min(1),
  rubricSteps: z.array(
    z.object({
      code: z.enum(["[M]", "[CA]", "[A]"]),
      description: z.string(),
      marks: z.number().int().positive(),
    })
  ),
  maxMarks: z.number().int().positive(),
  stepText: z.string().max(4000).optional().default(""),
  scanStoragePath: z.string().max(500).optional(),
  scanBase64DataUrl: z.string().optional(),
  language: z
    .enum(["English", "Afrikaans", "isiZulu", "Setswana", "isiXhosa"])
    .default("English"),
});

export type EvaluateGhostStepInput = z.infer<typeof evaluateInputSchema>;

export async function evaluateGhostStep(
  rawInput: EvaluateGhostStepInput
): Promise<
  | { ok: true; data: GhostEvaluationResult; remainingToday: number | null }
  | { ok: false; error: string }
> {
  const startedAt = Date.now();

  const parsed = evaluateInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: `Invalid evaluation payload: ${parsed.error.issues[0]?.message ?? "Unknown error"}`,
    };
  }

  const input = parsed.data;
  if (!input.stepText.trim() && !input.scanBase64DataUrl) {
    return {
      ok: false,
      error: "Please enter a working step or capture a handwritten scan.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      error: "Authentication required to use the Exam-Room Ghost.",
    };
  }

  // Fetch subscription tier for rate limiting
  const { data: profile } = await supabase
    .from("profiles")
    .select("subscription_tier")
    .eq("id", user.id)
    .single();

  const tier = profile?.subscription_tier ?? "free";
  let remainingToday: number | null = null;

  if (tier === "free") {
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const { count, error: countError } = await supabase
      .from("ghost_evaluations")
      .select("id", { count: "exact", head: true })
      .eq("learner_id", user.id)
      .gte("created_at", startOfDay.toISOString());

    if (countError) {
      logger.error({
        event: "ghost_rate_limit_check_failed",
        userId: user.id,
        error: countError.message,
      });
      return { ok: false, error: "Could not verify daily evaluation quota." };
    }

    const used = count ?? 0;
    if (used >= 5) {
      return {
        ok: false,
        error:
          "Daily Free Tier limit reached (5/5 Ghost evaluations). Upgrade to Pro or link a CSI seat for unlimited marking.",
      };
    }
    remainingToday = Math.max(0, 5 - used - 1);
  }

  const env = getServerEnv();
  let result: GhostEvaluationResult;

  if (!env.GEMINI_API_KEY) {
    result = runDeterministicFallback(
      input.stepText,
      input.rubricSteps,
      input.maxMarks,
      input.language,
      Date.now() - startedAt
    );
  } else {
    try {
      const genAI = new GoogleGenerativeAI(env.GEMINI_API_KEY);
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        generationConfig: {
          responseMimeType: "application/json",
        },
      });

      const systemPrompt = `You are the NSC Apex Exam-Room Ghost, a senior South African DBE Grade 12 Chief Marker.
Evaluate the learner's working against the official DBE marking rubric.
Respond ONLY with valid JSON matching this exact schema:
{
  "verdict": "correct" | "partial" | "incorrect",
  "dbe_code": "[M]" | "[CA]" | "[A]",
  "marks_awarded": number,
  "max_marks": number,
  "line_analysis": [
    { "step": string, "status": "valid" | "error" | "missing", "code": "[M]" | "[CA]" | "[A]", "note": string }
  ],
  "socratic_hint": string,
  "spoken_feedback": string
}
All explanations, socratic_hint, and spoken_feedback MUST be written in ${input.language}.`;

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [
        {
          text: `${systemPrompt}

QUESTION:
${input.questionMarkdown}

OFFICIAL DBE RUBRIC (${input.maxMarks} marks):
${JSON.stringify(input.rubricSteps)}

LEARNER WORKING TEXT:
${input.stepText || "(See attached handwritten scan)"}`,
        },
      ];

      if (input.scanBase64DataUrl) {
        const base64Match = input.scanBase64DataUrl.match(
          /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
        );
        if (base64Match) {
          parts.push({
            inlineData: {
              mimeType: base64Match[1],
              data: base64Match[2],
            },
          });
        }
      }

      const response = await model.generateContent(parts);
      const rawText = response.response.text();
      const parsedJson = JSON.parse(rawText) as Omit<
        GhostEvaluationResult,
        "engine" | "duration_ms"
      >;

      result = {
        ...parsedJson,
        max_marks: input.maxMarks,
        marks_awarded: Math.min(
          input.maxMarks,
          Math.max(0, Math.round(parsedJson.marks_awarded ?? 0))
        ),
        engine: "gemini-multimodal",
        duration_ms: Date.now() - startedAt,
      };
    } catch (err) {
      logger.error({
        event: "ghost_gemini_error_fallback",
        userId: user.id,
        duration_ms: Date.now() - startedAt,
        error: err instanceof Error ? err.message : "Unknown Gemini error",
      });
      result = runDeterministicFallback(
        input.stepText,
        input.rubricSteps,
        input.maxMarks,
        input.language,
        Date.now() - startedAt
      );
    }
  }

  // Persist evaluation for rate-limiting and parent/teacher telemetry
  await supabase.from("ghost_evaluations").insert({
    learner_id: user.id,
    question_id: input.questionId,
    scan_storage_path: input.scanStoragePath ?? null,
    step_text: input.stepText,
    language: input.language,
    verdict: result.verdict,
    marks_awarded: result.marks_awarded,
    max_marks: result.max_marks,
    evaluation_json: result,
    duration_ms: result.duration_ms,
  });

  logger.info({
    event: "ghost_evaluation_completed",
    userId: user.id,
    duration_ms: result.duration_ms,
    metadata: {
      engine: result.engine,
      verdict: result.verdict,
      marks_awarded: result.marks_awarded,
      max_marks: result.max_marks,
      language: input.language,
    },
  });

  return { ok: true, data: result, remainingToday };
}

function runDeterministicFallback(
  stepText: string,
  rubricSteps: RubricStep[],
  maxMarks: number,
  language: string,
  durationMs: number
): GhostEvaluationResult {
  const normalized = stepText.toLowerCase();
  const matchedSteps = rubricSteps.filter((step) => {
    const keywords = step.description
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 3);
    return keywords.some((kw) => normalized.includes(kw));
  });

  const marksAwarded = Math.min(
    maxMarks,
    matchedSteps.reduce((sum, s) => sum + s.marks, 0)
  );

  const verdict: GhostEvaluationResult["verdict"] =
    marksAwarded >= maxMarks
      ? "correct"
      : marksAwarded > 0
        ? "partial"
        : "incorrect";

  const lineAnalysis = rubricSteps.map((step) => {
    const isMatched = matchedSteps.includes(step);
    return {
      step: step.description,
      status: isMatched ? ("valid" as const) : ("missing" as const),
      code: step.code,
      note: isMatched
        ? `Method/accuracy step detected (${step.marks} mark${step.marks > 1 ? "s" : ""}).`
        : `Missing required DBE rubric step: ${step.code}.`,
    };
  });

  const hintByLang: Record<string, string> = {
    English:
      "Check your formula substitution and ensure every [M] method step is explicitly written before simplifying.",
    Afrikaans:
      "Gaan jou formule-substitusie na en maak seker elke [M]-metodestap word duidelik neergeskryf.",
    isiZulu:
      "Hlola indlela ofake ngayo amanani efomuleni futhi uqinisekise ukuthi zonke izinyathelo ze-[M] zibhaliwe.",
    Setswana:
      "Tlhola ka fao o tsenyang dipalo mo fomoleng mme o netefatse gore dikgato tsotlhe tsa [M] di kwadilwe.",
    isiXhosa:
      "Jonga indlela ofake ngayo amanani kwifomula kwaye uqinisekise ukuba onke amanyathelo e-[M] abhaliwe.",
  };

  return {
    verdict,
    dbe_code: rubricSteps[0]?.code ?? "[M]",
    marks_awarded: marksAwarded,
    max_marks: maxMarks,
    line_analysis: lineAnalysis,
    socratic_hint: hintByLang[language] ?? hintByLang.English,
    spoken_feedback: `You scored ${marksAwarded} out of ${maxMarks} marks. ${hintByLang[language] ?? hintByLang.English}`,
    engine: "deterministic-fallback",
    duration_ms: durationMs,
  };
}
