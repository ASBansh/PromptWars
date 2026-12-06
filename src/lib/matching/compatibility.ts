import type {
  CompatibilityDimension,
  CompatibilityResult,
  UserPreferences,
} from "@/types";
import {
  formatAccommodationType,
  formatBudgetRange,
  formatCleanliness,
  formatFoodPreference,
  formatGuestPreference,
  formatSleepSchedule,
  formatSmoking,
  formatSocialLifestyle,
  formatWorkRoutine,
} from "@/lib/utils/format";

export const COMPATIBILITY_DISCLAIMER =
  "Estimated lifestyle compatibility indicator based on your stated preferences — not a guarantee of successful cohabitation.";

const WEIGHTS = {
  budget: 0.25,
  location: 0.2,
  lifestyle: 0.25,
  cleanliness_routine: 0.15,
  accommodation: 0.15,
} as const;

const NEUTRAL_MISSING_SCORE = 55;

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function averageWithMissingBaseline(subScores: number[], totalFields: number): number {
  if (subScores.length === 0) return NEUTRAL_MISSING_SCORE;
  const missingCount = Math.max(0, totalFields - subScores.length);
  const sum =
    subScores.reduce((acc, v) => acc + v, 0) + missingCount * NEUTRAL_MISSING_SCORE;
  return clampScore(sum / totalFields);
}

function getEffectiveRange(prefs: UserPreferences): [number, number] | null {
  const min = prefs.budgetMinInr !== null && prefs.budgetMinInr > 0 ? prefs.budgetMinInr : null;
  const max = prefs.budgetMaxInr !== null && prefs.budgetMaxInr > 0 ? prefs.budgetMaxInr : null;
  if (min !== null && max !== null) return [Math.min(min, max), Math.max(min, max)];
  if (max !== null) return [Math.round(max * 0.7), max];
  if (min !== null) return [min, Math.round(min * 1.35)];
  return null;
}

function scoreBudget(
  a: UserPreferences,
  b: UserPreferences,
  shared: string[],
  diffs: string[],
  missing: string[]
): { score: number; knownFields: number; totalFields: number; summary: string } {
  const rangeA = getEffectiveRange(a);
  const rangeB = getEffectiveRange(b);

  if (!rangeA || !rangeB) {
    missing.push("Monthly budget range");
    return {
      score: NEUTRAL_MISSING_SCORE,
      knownFields: rangeA || rangeB ? 1 : 0,
      totalFields: 2,
      summary: "Budget data is incomplete for one or both profiles.",
    };
  }

  const [aMin, aMax] = rangeA;
  const [bMin, bMax] = rangeB;
  const overlapStart = Math.max(aMin, bMin);
  const overlapEnd = Math.min(aMax, bMax);

  if (overlapEnd >= overlapStart) {
    const unionSpan = Math.max(1, Math.max(aMax, bMax) - Math.min(aMin, bMin));
    const overlapSpan = overlapEnd - overlapStart;
    const ratio = overlapSpan / unionSpan;
    const score = clampScore(78 + ratio * 22);
    shared.push(`Overlapping budget (${formatBudgetRange(overlapStart, overlapEnd)})`);
    return {
      score,
      knownFields: 2,
      totalFields: 2,
      summary: `Strong budget overlap around ${formatBudgetRange(overlapStart, overlapEnd)}.`,
    };
  }

  const gap = overlapStart - overlapEnd;
  const avgMid = ((aMin + aMax) / 2 + (bMin + bMax) / 2) / 2;
  const gapRatio = gap / Math.max(1, avgMid);
  const score = clampScore(Math.max(15, 72 - gapRatio * 90));

  diffs.push(
    `Budget gap: ${formatBudgetRange(a.budgetMinInr, a.budgetMaxInr)} vs ${formatBudgetRange(b.budgetMinInr, b.budgetMaxInr)}`
  );

  return {
    score,
    knownFields: 2,
    totalFields: 2,
    summary: `Budgets differ by roughly ₹${gap.toLocaleString("en-IN")}/month.`,
  };
}

function scoreLocation(
  a: UserPreferences,
  b: UserPreferences,
  shared: string[],
  diffs: string[],
  missing: string[]
): { score: number; knownFields: number; totalFields: number; summary: string } {
  const cityA = a.preferredCity?.trim().toLowerCase();
  const cityB = b.preferredCity?.trim().toLowerCase();
  const locA = a.preferredLocality?.trim().toLowerCase();
  const locB = b.preferredLocality?.trim().toLowerCase();

  let knownFields = 0;
  if (cityA && cityB) knownFields += 1;
  if (locA && locB) knownFields += 1;

  if (!cityA || !cityB) {
    missing.push("Preferred city");
    return {
      score: NEUTRAL_MISSING_SCORE,
      knownFields,
      totalFields: 2,
      summary: "City preference missing for one profile.",
    };
  }

  if (cityA !== cityB) {
    diffs.push(`Different target cities (${a.preferredCity} vs ${b.preferredCity})`);
    return {
      score: 15,
      knownFields,
      totalFields: 2,
      summary: `Looking in different cities (${a.preferredCity} vs ${b.preferredCity}).`,
    };
  }

  if (locA && locB) {
    if (locA === locB || locA.includes(locB) || locB.includes(locA)) {
      shared.push(`Same preferred locality: ${a.preferredLocality} (${a.preferredCity})`);
      return {
        score: 100,
        knownFields: 2,
        totalFields: 2,
        summary: `Both targeting ${a.preferredLocality}, ${a.preferredCity}.`,
      };
    }
    shared.push(`Same city: ${a.preferredCity}`);
    diffs.push(
      `Different localities in ${a.preferredCity} (${a.preferredLocality} vs ${b.preferredLocality})`
    );
    return {
      score: 74,
      knownFields: 2,
      totalFields: 2,
      summary: `Same city (${a.preferredCity}), adjacent/different localities.`,
    };
  }

  shared.push(`Same city: ${a.preferredCity}`);
  if (!locA || !locB) missing.push("Preferred locality");
  return {
    score: 82,
    knownFields,
    totalFields: 2,
    summary: `Both looking in ${a.preferredCity}; locality is flexible.`,
  };
}

function scoreLifestyle(
  a: UserPreferences,
  b: UserPreferences,
  shared: string[],
  diffs: string[],
  missing: string[]
): { score: number; knownFields: number; totalFields: number; summary: string } {
  const subScores: number[] = [];
  let known = 0;
  const totalFields = 5;

  // 1. Sleep schedule
  if (a.sleepSchedule && b.sleepSchedule) {
    known += 1;
    if (a.sleepSchedule === b.sleepSchedule) {
      subScores.push(100);
      shared.push(`Matching sleep rhythm (${formatSleepSchedule(a.sleepSchedule)})`);
    } else if (a.sleepSchedule === "balanced" || b.sleepSchedule === "balanced") {
      subScores.push(72);
    } else {
      subScores.push(35);
      diffs.push(
        `Opposite sleep schedules (${formatSleepSchedule(a.sleepSchedule)} vs ${formatSleepSchedule(b.sleepSchedule)})`
      );
    }
  } else {
    missing.push("Sleep schedule");
  }

  // 2. Food preference
  if (a.foodPreference && b.foodPreference) {
    known += 1;
    if (a.foodPreference === b.foodPreference) {
      subScores.push(100);
      shared.push(`Aligned kitchen/food preference (${formatFoodPreference(a.foodPreference)})`);
    } else if (a.foodPreference === "flexible" || b.foodPreference === "flexible") {
      subScores.push(85);
      shared.push("Flexible kitchen compatibility");
    } else if (
      (a.foodPreference === "vegetarian" && b.foodPreference === "non_vegetarian") ||
      (a.foodPreference === "non_vegetarian" && b.foodPreference === "vegetarian")
    ) {
      subScores.push(45);
      diffs.push("Different food habits (Vegetarian vs Non-vegetarian kitchen)");
    } else {
      subScores.push(70);
    }
  } else {
    missing.push("Food preference");
  }

  // 3. Social lifestyle
  if (a.socialLifestyle && b.socialLifestyle) {
    known += 1;
    if (a.socialLifestyle === b.socialLifestyle) {
      subScores.push(100);
      shared.push(`Similar social energy (${formatSocialLifestyle(a.socialLifestyle)})`);
    } else if (a.socialLifestyle === "balanced" || b.socialLifestyle === "balanced") {
      subScores.push(75);
    } else {
      subScores.push(40);
      diffs.push(
        `Different social styles (${formatSocialLifestyle(a.socialLifestyle)} vs ${formatSocialLifestyle(b.socialLifestyle)})`
      );
    }
  } else {
    missing.push("Social lifestyle");
  }

  // 4. Smoking preference
  if (a.smokingPreference && b.smokingPreference) {
    known += 1;
    if (a.smokingPreference === b.smokingPreference) {
      subScores.push(100);
      shared.push(`Aligned smoking stance (${formatSmoking(a.smokingPreference)})`);
    } else if (
      (a.smokingPreference === "non_smoker" && b.smokingPreference === "smoker_ok") ||
      (a.smokingPreference === "smoker_ok" && b.smokingPreference === "non_smoker")
    ) {
      subScores.push(20);
      diffs.push("Smoking preference mismatch (smoke-free vs smoking allowed)");
    } else {
      subScores.push(65);
    }
  } else {
    missing.push("Smoking preference");
  }

  // 5. Guest preference
  if (a.guestPreference && b.guestPreference) {
    known += 1;
    if (a.guestPreference === b.guestPreference) {
      subScores.push(100);
      shared.push(`Aligned guest policy (${formatGuestPreference(a.guestPreference)})`);
    } else if (a.guestPreference === "occasional" || b.guestPreference === "occasional") {
      subScores.push(74);
    } else {
      subScores.push(42);
      diffs.push(
        `Guest expectations differ (${formatGuestPreference(a.guestPreference)} vs ${formatGuestPreference(b.guestPreference)})`
      );
    }
  } else {
    missing.push("Guest preference");
  }

  if (subScores.length === 0) {
    return {
      score: NEUTRAL_MISSING_SCORE,
      knownFields: 0,
      totalFields,
      summary: "Lifestyle preferences have not been filled in yet.",
    };
  }

  return {
    score: averageWithMissingBaseline(subScores, totalFields),
    knownFields: known,
    totalFields,
    summary: `Evaluated across ${known} of ${totalFields} daily lifestyle habits.`,
  };
}

function scoreCleanlinessAndRoutine(
  a: UserPreferences,
  b: UserPreferences,
  shared: string[],
  diffs: string[],
  missing: string[]
): { score: number; knownFields: number; totalFields: number; summary: string } {
  const subScores: number[] = [];
  let known = 0;
  const totalFields = 2;

  if (a.cleanliness && b.cleanliness) {
    known += 1;
    if (a.cleanliness === b.cleanliness) {
      subScores.push(100);
      shared.push(`Matching cleanliness standard (${formatCleanliness(a.cleanliness)})`);
    } else if (a.cleanliness === "moderate" || b.cleanliness === "moderate") {
      subScores.push(70);
    } else {
      subScores.push(30);
      diffs.push(
        `Cleanliness gap (${formatCleanliness(a.cleanliness)} vs ${formatCleanliness(b.cleanliness)})`
      );
    }
  } else {
    missing.push("Cleanliness preference");
  }

  if (a.workRoutine && b.workRoutine) {
    known += 1;
    if (a.workRoutine === b.workRoutine) {
      subScores.push(100);
      shared.push(`Similar daily schedule (${formatWorkRoutine(a.workRoutine)})`);
    } else if (
      (a.workRoutine === "remote_wfh" && b.workRoutine === "shift_flexible") ||
      (a.workRoutine === "shift_flexible" && b.workRoutine === "remote_wfh")
    ) {
      subScores.push(58);
      diffs.push("Daytime WFH vs shift-hour routine may require quiet coordination");
    } else {
      subScores.push(78);
    }
  } else {
    missing.push("Work/study routine");
  }

  if (subScores.length === 0) {
    return {
      score: NEUTRAL_MISSING_SCORE,
      knownFields: 0,
      totalFields,
      summary: "Cleanliness and routine details are incomplete.",
    };
  }

  return {
    score: averageWithMissingBaseline(subScores, totalFields),
    knownFields: known,
    totalFields,
    summary: `Based on ${known} of ${totalFields} cleanliness & routine markers.`,
  };
}

function scoreAccommodation(
  a: UserPreferences,
  b: UserPreferences,
  shared: string[],
  diffs: string[],
  missing: string[]
): { score: number; knownFields: number; totalFields: number; summary: string } {
  const subScores: number[] = [];
  let known = 0;
  const totalFields = 2;

  if (a.accommodationType && b.accommodationType) {
    known += 1;
    if (a.accommodationType === b.accommodationType) {
      subScores.push(100);
      shared.push(`Same room setup (${formatAccommodationType(a.accommodationType)})`);
    } else if (
      (a.accommodationType === "private_room" && b.accommodationType === "entire_flat_buddy_up") ||
      (a.accommodationType === "entire_flat_buddy_up" && b.accommodationType === "private_room")
    ) {
      subScores.push(82);
    } else {
      subScores.push(48);
      diffs.push(
        `Different room formats (${formatAccommodationType(a.accommodationType)} vs ${formatAccommodationType(b.accommodationType)})`
      );
    }
  } else {
    missing.push("Accommodation type");
  }

  if (a.moveInDate && b.moveInDate) {
    const dateA = new Date(a.moveInDate).getTime();
    const dateB = new Date(b.moveInDate).getTime();
    if (!Number.isNaN(dateA) && !Number.isNaN(dateB)) {
      known += 1;
      const diffDays = Math.abs(dateA - dateB) / (1000 * 60 * 60 * 24);
      if (diffDays <= 14) {
        subScores.push(100);
        shared.push("Aligned move-in timeline (within 2 weeks)");
      } else if (diffDays <= 35) {
        subScores.push(78);
      } else if (diffDays <= 60) {
        subScores.push(55);
      } else {
        subScores.push(30);
        diffs.push("Move-in timelines are over 2 months apart");
      }
    } else {
      missing.push("Move-in date");
    }
  } else {
    missing.push("Move-in date");
  }

  if (subScores.length === 0) {
    return {
      score: NEUTRAL_MISSING_SCORE,
      knownFields: 0,
      totalFields,
      summary: "Accommodation format and move-in dates are flexible or unset.",
    };
  }

  return {
    score: averageWithMissingBaseline(subScores, totalFields),
    knownFields: known,
    totalFields,
    summary: `Assessed across ${known} of ${totalFields} housing requirement fields.`,
  };
}

function buildCompatibilitySummary(
  score: number,
  confidence: CompatibilityResult["confidence"],
  shared: string[],
  diffs: string[]
): string {
  const lead =
    score >= 80
      ? "Strong lifestyle and budget alignment"
      : score >= 60
        ? "Moderate compatibility with room to align"
        : "Lower alignment on key housing preferences";

  const sharedPart =
    shared.length > 0 ? ` — highlights include ${shared.slice(0, 2).join(" and ").toLowerCase()}.` : ".";
  const diffPart =
    diffs.length > 0 ? ` Worth discussing: ${diffs[0]}.` : "";
  const confPart =
    confidence === "low"
      ? " Several optional preferences are still missing, so this estimate has low confidence."
      : "";

  return `${lead}${sharedPart}${diffPart}${confPart}`;
}

/**
 * Computes a deterministic, weighted lifestyle compatibility score (0–100)
 * using only stated housing and lifestyle preferences. Never uses protected attributes.
 */
export function calculateCompatibility(
  currentUserPrefs: UserPreferences,
  candidatePrefs: UserPreferences
): CompatibilityResult {
  const sharedPreferences: string[] = [];
  const potentialDifferences: string[] = [];
  const missingFactors: string[] = [];

  const budget = scoreBudget(
    currentUserPrefs,
    candidatePrefs,
    sharedPreferences,
    potentialDifferences,
    missingFactors
  );
  const location = scoreLocation(
    currentUserPrefs,
    candidatePrefs,
    sharedPreferences,
    potentialDifferences,
    missingFactors
  );
  const lifestyle = scoreLifestyle(
    currentUserPrefs,
    candidatePrefs,
    sharedPreferences,
    potentialDifferences,
    missingFactors
  );
  const cleanliness = scoreCleanlinessAndRoutine(
    currentUserPrefs,
    candidatePrefs,
    sharedPreferences,
    potentialDifferences,
    missingFactors
  );
  const accommodation = scoreAccommodation(
    currentUserPrefs,
    candidatePrefs,
    sharedPreferences,
    potentialDifferences,
    missingFactors
  );

  const dimensions: CompatibilityDimension[] = [
    {
      key: "budget",
      label: "Budget Alignment",
      weight: WEIGHTS.budget,
      score: budget.score,
      weightedContribution: Number((budget.score * WEIGHTS.budget).toFixed(1)),
      knownFields: budget.knownFields,
      totalFields: budget.totalFields,
      summary: budget.summary,
    },
    {
      key: "location",
      label: "Location Match",
      weight: WEIGHTS.location,
      score: location.score,
      weightedContribution: Number((location.score * WEIGHTS.location).toFixed(1)),
      knownFields: location.knownFields,
      totalFields: location.totalFields,
      summary: location.summary,
    },
    {
      key: "lifestyle",
      label: "Lifestyle Habits",
      weight: WEIGHTS.lifestyle,
      score: lifestyle.score,
      weightedContribution: Number((lifestyle.score * WEIGHTS.lifestyle).toFixed(1)),
      knownFields: lifestyle.knownFields,
      totalFields: lifestyle.totalFields,
      summary: lifestyle.summary,
    },
    {
      key: "cleanliness_routine",
      label: "Cleanliness & Routine",
      weight: WEIGHTS.cleanliness_routine,
      score: cleanliness.score,
      weightedContribution: Number((cleanliness.score * WEIGHTS.cleanliness_routine).toFixed(1)),
      knownFields: cleanliness.knownFields,
      totalFields: cleanliness.totalFields,
      summary: cleanliness.summary,
    },
    {
      key: "accommodation",
      label: "Accommodation Fit",
      weight: WEIGHTS.accommodation,
      score: accommodation.score,
      weightedContribution: Number((accommodation.score * WEIGHTS.accommodation).toFixed(1)),
      knownFields: accommodation.knownFields,
      totalFields: accommodation.totalFields,
      summary: accommodation.summary,
    },
  ];

  const totalScore = clampScore(
    dimensions.reduce((sum, dim) => sum + dim.score * dim.weight, 0)
  );

  const totalKnown = dimensions.reduce((sum, d) => sum + d.knownFields, 0);
  const totalPossible = dimensions.reduce((sum, d) => sum + d.totalFields, 0);
  const coverage = totalKnown / Math.max(1, totalPossible);

  const confidence: CompatibilityResult["confidence"] =
    coverage >= 0.75 ? "high" : coverage >= 0.45 ? "medium" : "low";

  const uniqueShared = Array.from(new Set(sharedPreferences));
  const uniqueDiffs = Array.from(new Set(potentialDifferences));
  const uniqueMissing = Array.from(new Set(missingFactors));

  return {
    score: totalScore,
    confidence,
    disclaimer: COMPATIBILITY_DISCLAIMER,
    summary: buildCompatibilitySummary(totalScore, confidence, uniqueShared, uniqueDiffs),
    dimensions,
    sharedPreferences: uniqueShared,
    potentialDifferences: uniqueDiffs,
    missingFactors: uniqueMissing,
  };
}
