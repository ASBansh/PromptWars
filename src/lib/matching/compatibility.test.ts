import { describe, expect, it } from "vitest";
import {
  COMPATIBILITY_DISCLAIMER,
  calculateCompatibility,
} from "@/lib/matching/compatibility";
import type { UserPreferences } from "@/types";

const basePrefs: UserPreferences = {
  userId: "user-a",
  budgetMinInr: 12000,
  budgetMaxInr: 18000,
  preferredCity: "Bengaluru",
  preferredLocality: "Indiranagar",
  moveInDate: "2027-01-01",
  accommodationType: "private_room",
  cleanliness: "structured",
  sleepSchedule: "balanced",
  foodPreference: "vegetarian",
  socialLifestyle: "balanced",
  smokingPreference: "non_smoker",
  workRoutine: "office_hybrid",
  guestPreference: "occasional",
};

describe("calculateCompatibility", () => {
  it("returns 100 and high confidence for identical complete preferences", () => {
    const result = calculateCompatibility(basePrefs, { ...basePrefs, userId: "user-b" });

    expect(result.score).toBe(100);
    expect(result.confidence).toBe("high");
    expect(result.disclaimer).toBe(COMPATIBILITY_DISCLAIMER);
    expect(result.potentialDifferences).toHaveLength(0);
    expect(result.sharedPreferences.length).toBeGreaterThanOrEqual(5);
  });

  it("is strictly deterministic across repeated invocations", () => {
    const other: UserPreferences = {
      ...basePrefs,
      userId: "user-b",
      budgetMinInr: 15000,
      budgetMaxInr: 22000,
      preferredLocality: "Koramangala",
      sleepSchedule: "early_bird",
    };

    const first = calculateCompatibility(basePrefs, other);
    const second = calculateCompatibility(basePrefs, other);
    expect(first).toEqual(second);
  });

  it("highlights budget gaps, city mismatches, and smoking mismatches as potential differences", () => {
    const mismatched: UserPreferences = {
      userId: "user-c",
      budgetMinInr: 28000,
      budgetMaxInr: 35000,
      preferredCity: "Mumbai",
      preferredLocality: "Bandra West",
      moveInDate: "2027-05-01",
      accommodationType: "shared_room",
      cleanliness: "relaxed",
      sleepSchedule: "night_owl",
      foodPreference: "non_vegetarian",
      socialLifestyle: "social",
      smokingPreference: "smoker_ok",
      workRoutine: "remote_wfh",
      guestPreference: "frequent_ok",
    };

    const result = calculateCompatibility(basePrefs, mismatched);

    expect(result.score).toBeLessThan(45);
    expect(result.potentialDifferences.some((d) => d.includes("Different target cities"))).toBe(
      true
    );
    expect(result.potentialDifferences.some((d) => d.includes("Smoking preference mismatch"))).toBe(
      true
    );
    expect(result.potentialDifferences.some((d) => d.includes("Budget gap"))).toBe(true);
  });

  it("handles missing optional preferences gracefully with low confidence", () => {
    const sparse: UserPreferences = {
      userId: "user-sparse",
      budgetMinInr: null,
      budgetMaxInr: null,
      preferredCity: "Bengaluru",
      preferredLocality: "",
      moveInDate: null,
      accommodationType: null,
      cleanliness: null,
      sleepSchedule: null,
      foodPreference: null,
      socialLifestyle: null,
      smokingPreference: null,
      workRoutine: null,
      guestPreference: null,
    };

    const result = calculateCompatibility(basePrefs, sparse);
    expect(result.score).toBeGreaterThanOrEqual(40);
    expect(result.score).toBeLessThanOrEqual(80);
    expect(result.confidence).toBe("low");
    expect(result.missingFactors.length).toBeGreaterThan(3);
  });

  it("maintains exact dimension weight sum of 1.0", () => {
    const result = calculateCompatibility(basePrefs, { ...basePrefs, userId: "user-b" });
    const totalWeight = result.dimensions.reduce((sum, d) => sum + d.weight, 0);
    expect(totalWeight).toBeCloseTo(1.0, 5);
    expect(result.summary.length).toBeGreaterThan(15);
  });

  it("prevents sparse profiles with 1 matching lifestyle field from outscoring well-matched complete profiles", () => {
    const oneFieldOnly: UserPreferences = {
      ...basePrefs,
      userId: "user-one-field",
      cleanliness: null,
      sleepSchedule: null,
      foodPreference: null,
      socialLifestyle: null,
      guestPreference: null,
      workRoutine: null,
      smokingPreference: "non_smoker",
    };

    const fourOfFiveMatch: UserPreferences = {
      ...basePrefs,
      userId: "user-complete",
      guestPreference: "rarely", // 1 minor difference out of 5 lifestyle fields
    };

    const sparseRes = calculateCompatibility(basePrefs, oneFieldOnly);
    const completeRes = calculateCompatibility(basePrefs, fourOfFiveMatch);

    expect(completeRes.score).toBeGreaterThan(sparseRes.score);
    expect(sparseRes.confidence).toBe("medium");
    expect(completeRes.confidence).toBe("high");
  });

  it("is symmetric across preference order for final score", () => {
    const other: UserPreferences = {
      ...basePrefs,
      userId: "user-other",
      budgetMinInr: 14000,
      budgetMaxInr: 22000,
      preferredLocality: "Koramangala",
      foodPreference: "flexible",
    };

    const ab = calculateCompatibility(basePrefs, other);
    const ba = calculateCompatibility(other, basePrefs);
    expect(ab.score).toBe(ba.score);
  });

  it("handles reversed budget boundaries consistently", () => {
    const reversed = {
      ...basePrefs,
      userId: "user-reversed",
      budgetMinInr: 18000,
      budgetMaxInr: 12000,
    };
    const normalized = {
      ...basePrefs,
      userId: "user-normalized",
      budgetMinInr: 12000,
      budgetMaxInr: 18000,
    };

    expect(calculateCompatibility(basePrefs, reversed).score).toBe(
      calculateCompatibility(basePrefs, normalized).score
    );
  });

  it("derives effective ranges for max-only and min-only budgets", () => {
    const maxOnly: UserPreferences = {
      ...basePrefs,
      userId: "user-max-only",
      budgetMinInr: null,
      budgetMaxInr: 18000,
    };
    const minOnly: UserPreferences = {
      ...basePrefs,
      userId: "user-min-only",
      budgetMinInr: 12000,
      budgetMaxInr: null,
    };

    const maxResult = calculateCompatibility(basePrefs, maxOnly);
    const minResult = calculateCompatibility(basePrefs, minOnly);

    expect(maxResult.dimensions.find((d) => d.key === "budget")?.knownFields).toBe(2);
    expect(minResult.dimensions.find((d) => d.key === "budget")?.knownFields).toBe(2);
    expect(maxResult.score).toBeGreaterThanOrEqual(40);
    expect(minResult.score).toBeGreaterThanOrEqual(40);
  });

  it("treats an invalid move-in date as missing accommodation data", () => {
    const invalidDate: UserPreferences = {
      ...basePrefs,
      userId: "user-invalid-date",
      moveInDate: "not-a-date",
    };

    const result = calculateCompatibility(basePrefs, invalidDate);
    const accommodation = result.dimensions.find((d) => d.key === "accommodation");

    expect(accommodation?.knownFields).toBe(1);
    expect(result.missingFactors).toContain("Move-in date");
  });
});
