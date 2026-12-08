import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const geminiGenerateContent = vi.hoisted(() => vi.fn());

vi.mock("@google/genai", () => ({
  Type: {
    OBJECT: "object",
    STRING: "string",
    INTEGER: "integer",
    ARRAY: "array",
  },
  GoogleGenAI: class {
    constructor(options: { apiKey: string }) {
      void options;
    }
    models = {
      generateContent: geminiGenerateContent,
    };
  },
}));

import {
  extractFiltersDeterministically,
  matchInAppData,
  runRoomieAssistant,
} from "@/lib/ai/gemini";
import {
  DEMO_CURRENT_USER_PREFERENCES,
  DEMO_FLATMATES,
  DEMO_PROPERTIES,
} from "@/lib/demo-data";

describe("Roomie AI Assistant deterministic extraction & grounding", () => {
  beforeEach(() => {
    geminiGenerateContent.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("extracts Kolkata, ₹8,000 budget, furnished, quiet, and student from prompt", () => {
    const prompt =
      "I'm a student moving to Kolkata. My monthly budget is ₹8,000. I prefer a quiet, furnished room and would like to move next month.";
    const filters = extractFiltersDeterministically(prompt);

    expect(filters.city).toBe("Kolkata");
    expect(filters.maxBudgetInr).toBe(8000);
    expect(filters.furnishing).toBe("fully_furnished");
    expect(filters.occupationKeyword).toBe("student");
    expect(filters.lifestyleKeywords).toContain("quiet");
    expect(filters.moveInTiming).toBe("next month");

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

  it("correctly distinguishes semi-furnished and unfurnished from fully furnished", () => {
    const semi = extractFiltersDeterministically(
      "Looking for a semi-furnished room in Gachibowli under 15k"
    );
    expect(semi.furnishing).toBe("semi_furnished");
    expect(semi.locality).toBe("Gachibowli");
    expect(semi.city).toBe("Hyderabad");
    expect(semi.maxBudgetInr).toBe(15000);

    const unfurnished = extractFiltersDeterministically(
      "Need an unfurnished flat in Pune between 10k and 16k"
    );
    expect(unfurnished.furnishing).toBe("unfurnished");
    expect(unfurnished.minBudgetInr).toBe(10000);
    expect(unfurnished.maxBudgetInr).toBe(16000);
  });

  it("does not misclassify non-veg as vegetarian", () => {
    const nonVeg = extractFiltersDeterministically(
      "Looking for a non-veg friendly flatmate in Bangalore Indiranagar"
    );
    expect(nonVeg.city).toBe("Bengaluru");
    expect(nonVeg.locality).toBe("Indiranagar");
    expect(nonVeg.lifestyleKeywords).toContain("non_vegetarian");
    expect(nonVeg.lifestyleKeywords).not.toContain("vegetarian");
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

  it("excludes paused or filled listings from assistant recommendations", () => {
    const pausedProps = DEMO_PROPERTIES.map((p) =>
      p.id === "demo-prop-1" ? { ...p, status: "paused" as const } : p
    );
    const filters = extractFiltersDeterministically("Private room in Indiranagar under 20k");
    const { matchedProperties } = matchInAppData(
      filters,
      pausedProps,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );
    expect(matchedProperties.some((m) => m.property.id === "demo-prop-1")).toBe(false);
  });

  it("falls back to deterministic extraction when Gemini returns malformed JSON", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    geminiGenerateContent.mockResolvedValue({ text: "{ definitely-not-json" });

    const result = await runRoomieAssistant(
      "Looking for a private room in Pune under 15k",
      DEMO_PROPERTIES,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );

    expect(result.mode).toBe("gemini");
    expect(result.extractedFilters.city).toBe("Pune");
    expect(result.extractedFilters.maxBudgetInr).toBe(15000);
    expect(result.extractedFilters.accommodationType).toBe("private_room");
  });

  it("falls back to deterministic extraction when Gemini returns invalid schema data", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    geminiGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        furnishing: "luxury_furnished",
        maxBudgetInr: -500,
      }),
    });

    const result = await runRoomieAssistant(
      "Need an unfurnished flat in Chennai under 18k",
      DEMO_PROPERTIES,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );

    expect(result.mode).toBe("gemini");
    expect(result.extractedFilters.city).toBe("Chennai");
    expect(result.extractedFilters.maxBudgetInr).toBe(18000);
    expect(result.extractedFilters.furnishing).toBe("unfurnished");
  });

  it("falls back to deterministic extraction when the Gemini API throws", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-key");
    geminiGenerateContent.mockRejectedValue(new Error("Gemini unavailable"));

    const result = await runRoomieAssistant(
      "Student room in Kolkata with vegetarian flatmates",
      DEMO_PROPERTIES,
      DEMO_FLATMATES,
      DEMO_CURRENT_USER_PREFERENCES
    );

    expect(result.mode).toBe("fallback");
    expect(result.setupMessage).toContain("Gemini API request could not be completed");
    expect(result.extractedFilters.city).toBe("Kolkata");
    expect(result.extractedFilters.occupationKeyword).toBe("student");
    expect(result.extractedFilters.lifestyleKeywords).toContain("vegetarian");
  });
});
