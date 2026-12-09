import type { NscSubjectMark, UniversityDegree } from "@/types/database";

export function markToNscLevel(mark: number): number {
  if (mark >= 80) return 7;
  if (mark >= 70) return 6;
  if (mark >= 60) return 5;
  if (mark >= 50) return 4;
  if (mark >= 40) return 3;
  if (mark >= 30) return 2;
  return 1;
}

export interface ApsCalculationResult {
  totalAps: number;
  maxPossibleAps: number;
  meetsAps: boolean;
  apsGap: number;
  subjectGaps: Array<{
    subject: string;
    current: number;
    required: number;
    deficit: number;
  }>;
  admissionProbability: number;
  excludedLifeOrientation: boolean;
}

export function calculateUniversityAps(
  subjects: NscSubjectMark[],
  degree: UniversityDegree | null
): ApsCalculationResult {
  const excludeLO = degree ? degree.exclude_life_orientation : true;

  const eligibleSubjects = subjects.filter((s) =>
    excludeLO ? s.name.toLowerCase() !== "life orientation" : true
  );

  // Best 6 eligible subjects for standard SA university APS (or 7 if LO included)
  const sortedLevels = eligibleSubjects
    .map((s) => markToNscLevel(s.mark))
    .sort((a, b) => b - a)
    .slice(0, excludeLO ? 6 : 7);

  const totalAps = sortedLevels.reduce((sum, lvl) => sum + lvl, 0);
  const maxPossibleAps = excludeLO ? 42 : 49;

  const minAps = degree ? degree.min_aps : 30;
  const apsGap = Math.max(0, minAps - totalAps);
  const meetsAps = totalAps >= minAps;

  const subjectGaps: ApsCalculationResult["subjectGaps"] = [];
  if (degree?.subject_requirements) {
    for (const [reqSubject, reqMark] of Object.entries(
      degree.subject_requirements
    )) {
      const found = subjects.find(
        (s) => s.name.toLowerCase() === reqSubject.toLowerCase()
      );
      const current = found ? found.mark : 0;
      if (current < reqMark) {
        subjectGaps.push({
          subject: reqSubject,
          current,
          required: reqMark,
          deficit: reqMark - current,
        });
      }
    }
  }

  // Compute realistic admission probability %
  let probability = 85;
  if (!meetsAps) {
    probability -= apsGap * 12;
  } else {
    probability += Math.min(12, (totalAps - minAps) * 3);
  }

  for (const gap of subjectGaps) {
    probability -= gap.deficit * 1.5;
  }

  if (degree?.requires_nbt) {
    probability -= 4;
  }

  const admissionProbability = Math.max(5, Math.min(99, Math.round(probability)));

  return {
    totalAps,
    maxPossibleAps,
    meetsAps,
    apsGap,
    subjectGaps,
    admissionProbability,
    excludedLifeOrientation: excludeLO,
  };
}
