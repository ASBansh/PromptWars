import { GoogleGenAI, Type } from "@google/genai";
import { INDIAN_CITIES } from "@/config/constants";
import { calculateCompatibility } from "@/lib/matching/compatibility";
import { getGeminiModelName, isGeminiConfigured } from "@/lib/supabase/config";
import { formatFurnishing, formatInr } from "@/lib/utils/format";
import type {
  AssistantRecommendationResponse,
  AssistantSearchFilters,
  FlatmateCandidate,
  Property,
  UserPreferences,
} from "@/types";

/**
 * Deterministic natural-language parser used both as a fallback when GEMINI_API_KEY
 * is not configured and as a sanity guard for extracted filters.
 */
export function extractFiltersDeterministically(prompt: string): AssistantSearchFilters {
  const text = prompt.toLowerCase();
  const filters: AssistantSearchFilters = {
    lifestyleKeywords: [],
    intent: "both",
  };

  for (const city of INDIAN_CITIES) {
    if (text.includes(city.toLowerCase())) {
      filters.city = city;
      break;
    }
  }
  if (!filters.city) {
    if (text.includes("bangalore")) filters.city = "Bengaluru";
    else if (text.includes("delhi") || text.includes("gurgaon") || text.includes("gurugram") || text.includes("noida")) {
      filters.city = "Delhi NCR";
    }
  }

  // Extract INR budget mentions like "8,000", "8000", "18k", "15k"
  const kMatch = text.match(/(\d{1,2}(?:\.\d)?)\s*k\b/);
  const numMatch = text.match(/(?:rs\.?|inr|₹|budget\s*(?:is|of)?\s*)?\b(\d{1,3}(?:,\d{3})+|\d{4,5})\b/);
  if (kMatch) {
    filters.maxBudgetInr = Math.round(parseFloat(kMatch[1]) * 1000);
  } else if (numMatch) {
    const parsed = parseInt(numMatch[1].replace(/,/g, ""), 10);
    if (parsed >= 2000 && parsed <= 250000) {
      filters.maxBudgetInr = parsed;
    }
  }

  if (text.includes("fully furnished") || text.includes("furnished")) {
    filters.furnishing = "fully_furnished";
  } else if (text.includes("semi furnished") || text.includes("semi-furnished")) {
    filters.furnishing = "semi_furnished";
  } else if (text.includes("unfurnished")) {
    filters.furnishing = "unfurnished";
  }

  if (text.includes("student") || text.includes("college") || text.includes("university")) {
    filters.occupationKeyword = "student";
    filters.lifestyleKeywords?.push("student");
  }
  if (text.includes("quiet") || text.includes("peaceful") || text.includes("calm")) {
    filters.lifestyleKeywords?.push("quiet");
  }
  if (text.includes("vegetarian") || text.includes("veg")) {
    filters.lifestyleKeywords?.push("vegetarian");
  }
  if (text.includes("non-smoker") || text.includes("smoke-free") || text.includes("no smoking")) {
    filters.lifestyleKeywords?.push("non_smoker");
  }
  if (text.includes("next month")) {
    filters.moveInTiming = "next month";
  }
  if (text.includes("room") || text.includes("flat") || text.includes("property")) {
    filters.intent = text.includes("flatmate") ? "both" : "both";
  }

  return filters;
}

async function extractFiltersWithGemini(prompt: string): Promise<AssistantSearchFilters> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return extractFiltersDeterministically(prompt);
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = getGeminiModelName();

  const response = await ai.models.generateContent({
    model,
    contents: `Extract structured accommodation and flatmate search filters from this user request in India.
Only return values directly supported by the text. Do not invent properties or user details.
User query: "${prompt}"`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          city: { type: Type.STRING, nullable: true },
          locality: { type: Type.STRING, nullable: true },
          maxBudgetInr: { type: Type.INTEGER, nullable: true },
          minBudgetInr: { type: Type.INTEGER, nullable: true },
          furnishing: {
            type: Type.STRING,
            enum: ["fully_furnished", "semi_furnished", "unfurnished"],
            nullable: true,
          },
          accommodationType: {
            type: Type.STRING,
            enum: ["private_room", "shared_room", "entire_flat_buddy_up", "studio_pg"],
            nullable: true,
          },
          lifestyleKeywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          occupationKeyword: { type: Type.STRING, nullable: true },
          moveInTiming: { type: Type.STRING, nullable: true },
          intent: {
            type: Type.STRING,
            enum: ["properties", "flatmates", "both"],
          },
        },
      },
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    return extractFiltersDeterministically(prompt);
  }

  const parsed = JSON.parse(rawText) as AssistantSearchFilters;
  return {
    ...extractFiltersDeterministically(prompt),
    ...Object.fromEntries(
      Object.entries(parsed).filter(([, value]) => value !== null && value !== undefined && value !== "")
    ),
  };
}

export function matchInAppData(
  filters: AssistantSearchFilters,
  properties: Property[],
  flatmates: FlatmateCandidate[],
  currentUserPrefs: UserPreferences
): {
  matchedProperties: AssistantRecommendationResponse["matchedProperties"];
  matchedFlatmates: AssistantRecommendationResponse["matchedFlatmates"];
} {
  const matchedProperties = properties
    .filter((prop) => {
      if (filters.city && prop.city.toLowerCase() !== filters.city.toLowerCase()) {
        return false;
      }
      if (
        filters.locality &&
        !prop.locality.toLowerCase().includes(filters.locality.toLowerCase())
      ) {
        return false;
      }
      if (filters.maxBudgetInr && prop.monthlyRentInr > filters.maxBudgetInr * 1.1) {
        return false;
      }
      if (filters.minBudgetInr && prop.monthlyRentInr < filters.minBudgetInr * 0.9) {
        return false;
      }
      if (filters.furnishing && prop.furnishing !== filters.furnishing) {
        return false;
      }
      if (
        filters.accommodationType &&
        prop.accommodationType !== filters.accommodationType
      ) {
        return false;
      }
      return true;
    })
    .map((property) => {
      const reasons: string[] = [];
      if (filters.city && property.city.toLowerCase() === filters.city.toLowerCase()) {
        reasons.push(`Located in ${property.locality}, ${property.city}`);
      }
      if (filters.maxBudgetInr) {
        if (property.monthlyRentInr <= filters.maxBudgetInr) {
          reasons.push(`Within your ${formatInr(filters.maxBudgetInr)}/mo budget (${formatInr(property.monthlyRentInr)}/mo)`);
        } else {
          reasons.push(`Slightly above target at ${formatInr(property.monthlyRentInr)}/mo (within 10% flexibility)`);
        }
      }
      if (filters.furnishing && property.furnishing === filters.furnishing) {
        reasons.push(`Matches ${formatFurnishing(property.furnishing).toLowerCase()} preference`);
      }
      if (
        filters.lifestyleKeywords?.includes("quiet") &&
        (property.description.toLowerCase().includes("quiet") ||
          property.houseRules.some((r) => r.toLowerCase().includes("quiet")))
      ) {
        reasons.push("Includes quiet-hours / calm living notes");
      }
      if (reasons.length === 0) {
        reasons.push(`${property.city} listing • ${formatInr(property.monthlyRentInr)}/mo`);
      }
      return { property, matchReasons: reasons };
    });

  // Build effective comparison preferences from the user's query + stored preferences
  const queryPrefs: UserPreferences = {
    ...currentUserPrefs,
    preferredCity: filters.city || currentUserPrefs.preferredCity,
    preferredLocality: filters.locality || "",
    budgetMaxInr: filters.maxBudgetInr || currentUserPrefs.budgetMaxInr,
    budgetMinInr: filters.minBudgetInr || (filters.maxBudgetInr ? Math.round(filters.maxBudgetInr * 0.65) : currentUserPrefs.budgetMinInr),
    socialLifestyle: filters.lifestyleKeywords?.includes("quiet")
      ? "quiet"
      : currentUserPrefs.socialLifestyle,
    workRoutine: filters.occupationKeyword === "student" ? "student" : currentUserPrefs.workRoutine,
  };

  const matchedFlatmates = flatmates
    .filter((candidate) => {
      if (
        filters.city &&
        candidate.profile.preferredCity.toLowerCase() !== filters.city.toLowerCase()
      ) {
        return false;
      }
      if (
        filters.maxBudgetInr &&
        candidate.preferences.budgetMinInr &&
        candidate.preferences.budgetMinInr > filters.maxBudgetInr * 1.15
      ) {
        return false;
      }
      return true;
    })
    .map((candidate) => {
      const compatibility = calculateCompatibility(queryPrefs, candidate.preferences);
      const reasons: string[] = [];
      if (filters.city && candidate.profile.preferredCity.toLowerCase() === filters.city.toLowerCase()) {
        reasons.push(`Looking in ${candidate.preferences.preferredLocality || candidate.profile.preferredCity}`);
      }
      if (
        filters.occupationKeyword &&
        candidate.profile.occupation.toLowerCase().includes(filters.occupationKeyword.toLowerCase())
      ) {
        reasons.push(`Matching background: ${candidate.profile.occupation}`);
      }
      if (compatibility.sharedPreferences.length > 0) {
        reasons.push(compatibility.sharedPreferences[0]);
      }
      if (reasons.length === 0) {
        reasons.push(`Estimated compatibility ${compatibility.score}% based on stored preferences`);
      }
      return { candidate, compatibility, matchReasons: reasons };
    })
    .sort((a, b) => b.compatibility.score - a.compatibility.score);

  return { matchedProperties, matchedFlatmates };
}

export async function runRoomieAssistant(
  prompt: string,
  properties: Property[],
  flatmates: FlatmateCandidate[],
  currentUserPrefs: UserPreferences
): Promise<AssistantRecommendationResponse> {
  const geminiEnabled = isGeminiConfigured();
  let filters: AssistantSearchFilters;
  let mode: "gemini" | "fallback" = geminiEnabled ? "gemini" : "fallback";
  let setupMessage: string | undefined;

  if (geminiEnabled) {
    try {
      filters = await extractFiltersWithGemini(prompt);
    } catch {
      mode = "fallback";
      setupMessage =
        "Gemini API request could not be completed. Showing deterministic filter-based results from in-app data instead.";
      filters = extractFiltersDeterministically(prompt);
    }
  } else {
    setupMessage =
      "Gemini API key (GEMINI_API_KEY) is not configured on the server. Using Roomie's built-in deterministic filter search across real in-app data.";
    filters = extractFiltersDeterministically(prompt);
  }

  const { matchedProperties, matchedFlatmates } = matchInAppData(
    filters,
    properties,
    flatmates,
    currentUserPrefs
  );

  const summaryParts: string[] = [];
  if (filters.city) summaryParts.push(`City: ${filters.city}`);
  if (filters.maxBudgetInr) summaryParts.push(`Max budget: ${formatInr(filters.maxBudgetInr)}/mo`);
  if (filters.furnishing) summaryParts.push(formatFurnishing(filters.furnishing));
  if (filters.occupationKeyword) summaryParts.push(`Profile: ${filters.occupationKeyword}`);

  const filterSummary =
    summaryParts.length > 0
      ? `Filters applied (${summaryParts.join(" • ")}).`
      : "Showing available in-app listings and flatmate profiles.";

  const assistantSummary =
    matchedProperties.length === 0 && matchedFlatmates.length === 0
      ? `${filterSummary} No exact matches exist in the current dataset — try broadening your budget or city filter on the Properties or Flatmates pages.`
      : `${filterSummary} Found ${matchedProperties.length} matching listing(s) and ${matchedFlatmates.length} compatible flatmate profile(s) from verified in-app records.`;

  return {
    mode,
    setupMessage,
    assistantSummary,
    extractedFilters: filters,
    matchedProperties,
    matchedFlatmates,
  };
}
