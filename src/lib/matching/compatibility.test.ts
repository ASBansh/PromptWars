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
  });
});
