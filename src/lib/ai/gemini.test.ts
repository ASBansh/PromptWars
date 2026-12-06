import { describe, expect, it } from "vitest";
import { extractFiltersDeterministically, matchInAppData } from "@/lib/ai/gemini";
import {
  DEMO_CURRENT_USER_PREFERENCES,
  DEMO_FLATMATES,
  DEMO_PROPERTIES,
} from "@/lib/demo-data";

describe("Roomie AI Assistant deterministic extraction & grounding", () => {
  it("extracts Kolkata, ₹8,000 budget, furnished, quiet, and student from prompt", () => {
    const prompt =
      "I'm a student moving to Kolkata. My monthly budget is ₹8,000. I prefer a quiet, furnished room and would like to move next month.";
    const filters = extractFiltersDeterministically(prompt);

    expect(filters.city).toBe("Kolkata");
    expect(filters.maxBudgetInr).toBe(8000);
    expect(filters.furnishing).toBe("fully_furnished");
    expect(filters.occupationKeyword).toBe("student");
    expect(filters.lifestyleKeywords).toContain("quiet");

    const { matchedProperties, matchedFlatmates } = matchInAppData(
      filters,
      DEMO_PROPERTIES,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );

    expect(matchedProperties.length).toBeGreaterThanOrEqual(1);
    expect(matchedProperties[0].property.city).toBe("Kolkata");
    expect(matchedFlatmates.length).toBeGreaterThanOrEqual(1);
    expect(matchedFlatmates[0].candidate.profile.preferredCity).toBe("Kolkata");
  });

  it("returns empty results rather than inventing listings when budget is unrealistically low", () => {
    const filters = extractFiltersDeterministically(
      "Looking in Mumbai for a fully furnished room under ₹2,000"
    );
    const { matchedProperties } = matchInAppData(
      filters,
      DEMO_PROPERTIES,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );
    expect(matchedProperties).toHaveLength(0);
  });
});
