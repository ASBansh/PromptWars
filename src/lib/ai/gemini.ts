import { assistantSearchFiltersSchema } from "@/lib/validations/schemas";
import { GoogleGenAI, Type } from "@google/genai";
import { CITY_LOCALITIES, INDIAN_CITIES, type IndianCity } from "@/config/constants";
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

const CITY_ALIASES: Array<[string, IndianCity]> = [
  ["bangalore", "Bengaluru"],
  ["bengaluru", "Bengaluru"],
  ["blr", "Bengaluru"],
  ["mumbai", "Mumbai"],
  ["bombay", "Mumbai"],
  ["pune", "Pune"],
  ["delhi ncr", "Delhi NCR"],
  ["delhi", "Delhi NCR"],
  ["gurgaon", "Delhi NCR"],
  ["gurugram", "Delhi NCR"],
  ["noida", "Delhi NCR"],
  ["hyderabad", "Hyderabad"],
  ["hyd", "Hyderabad"],
  ["kolkata", "Kolkata"],
  ["calcutta", "Kolkata"],
  ["chennai", "Chennai"],
  ["madras", "Chennai"],
];

function parseBudgetNumber(raw: string, hasK: boolean): number | undefined {
  const num = parseFloat(raw.replace(/,/g, ""));
  if (Number.isNaN(num)) return undefined;
  const val = hasK ? Math.round(num * 1000) : Math.round(num);
  if (val < 2000 || val > 250000) return undefined;
  return val;
}

/**
 * Deterministic natural-language parser used both as a fallback when GEMINI_API_KEY
 * is not configured and as a sanity guard for extracted filters.
 */
export function extractFiltersDeterministically(prompt: string): AssistantSearchFilters {
  const text = prompt.toLowerCase();
  const keywords = new Set<string>();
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
    for (const [alias, canonical] of CITY_ALIASES) {
      if (new RegExp(`\\b${alias}\\b`, "i").test(text)) {
        filters.city = canonical;
        break;
      }
    }
  }

  // Extract known localities across Indian cities (and infer city when omitted)
  for (const city of INDIAN_CITIES) {
    for (const loc of CITY_LOCALITIES[city]) {
      const normalizedLoc = loc.toLowerCase().replace(/\s*\([^)]*\)/g, "").trim();
      if (text.includes(normalizedLoc)) {
        filters.locality = normalizedLoc
          .split(" ")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        if (!filters.city) filters.city = city;
        break;
      }
    }
    if (filters.locality) break;
  }

  // Extract INR budget range e.g. "12k to 18k", "between 10k and 16k", "12,000 - 18,000", or single max like "under 15k"
  const rangeKMatch = text.match(/(\d{1,2}(?:\.\d)?)\s*k\s*(?:-|to|and|–)\s*(\d{1,2}(?:\.\d)?)\s*k\b/);
  const rangeNumMatch = text.match(
    /(?:rs\.?|inr|₹)?\s*(\d{1,3}(?:,\d{3})+|\d{4,6})\s*(?:-|to|and|–)\s*(?:rs\.?|inr|₹)?\s*(\d{1,3}(?:,\d{3})+|\d{4,6})\b/
  );
  if (rangeKMatch) {
    const low = parseBudgetNumber(rangeKMatch[1], true);
    const high = parseBudgetNumber(rangeKMatch[2], true);
    if (low && high) {
      filters.minBudgetInr = Math.min(low, high);
      filters.maxBudgetInr = Math.max(low, high);
    }
  } else if (rangeNumMatch) {
    const low = parseBudgetNumber(rangeNumMatch[1], false);
    const high = parseBudgetNumber(rangeNumMatch[2], false);
    if (low && high) {
      filters.minBudgetInr = Math.min(low, high);
      filters.maxBudgetInr = Math.max(low, high);
    }
  } else {
    const kMatch = text.match(/(\d{1,2}(?:\.\d)?)\s*k\b/);
    const numMatch = text.match(
      /(?:rs\.?|inr|₹|budget\s*(?:is|of)?\s*|under\s*|below\s*|max\s*)?\b(\d{1,3}(?:,\d{3})+|\d{4,6})\b/
    );
    if (kMatch) {
      filters.maxBudgetInr = parseBudgetNumber(kMatch[1], true);
    } else if (numMatch) {
      filters.maxBudgetInr = parseBudgetNumber(numMatch[1], false);
    }
  }

  // Check unfurnished and semi-furnished BEFORE generic "furnished" substring!
  if (text.includes("unfurnished")) {
    filters.furnishing = "unfurnished";
  } else if (text.includes("semi furnished") || text.includes("semi-furnished")) {
    filters.furnishing = "semi_furnished";
  } else if (text.includes("fully furnished") || text.includes("furnished")) {
    filters.furnishing = "fully_furnished";
  }

  // Accommodation type
  if (text.includes("shared room") || text.includes("twin")) {
    filters.accommodationType = "shared_room";
  } else if (text.includes("buddy up") || text.includes("buddy-up") || text.includes("entire flat")) {
    filters.accommodationType = "entire_flat_buddy_up";
  } else if (text.includes("studio") || /\bpg\b/.test(text) || text.includes("co-living")) {
    filters.accommodationType = "studio_pg";
  } else if (text.includes("private room") || text.includes("single room")) {
    filters.accommodationType = "private_room";
  }

  if (text.includes("student") || text.includes("college") || text.includes("university")) {
    filters.occupationKeyword = "student";
    keywords.add("student");
  }
  if (text.includes("quiet") || text.includes("peaceful") || text.includes("calm")) {
    keywords.add("quiet");
  }
  if (/\bnon[- ]?veg(?:etarian)?\b/.test(text)) {
    keywords.add("non_vegetarian");
  } else if (/\bvegetarian\b|\bveg\b/.test(text)) {
    keywords.add("vegetarian");
  }
  if (text.includes("non-smoker") || text.includes("non smoker") || text.includes("smoke-free") || text.includes("no smoking")) {
    keywords.add("non_smoker");
  }
  if (text.includes("wfh") || text.includes("work from home") || text.includes("remote")) {
    keywords.add("remote_wfh");
  }
  if (text.includes("early bird")) {
    keywords.add("early_bird");
  } else if (text.includes("night owl")) {
    keywords.add("night_owl");
  }

  if (text.includes("immediately") || text.includes("immediate") || text.includes("asap")) {
    filters.moveInTiming = "immediate";
  } else if (text.includes("next month")) {
    filters.moveInTiming = "next month";
  } else if (text.includes("this month")) {
    filters.moveInTiming = "this month";
  }

  const wantsProperty = /\b(room|flat|apartment|home|bhk|studio|pg|listing)\b/.test(text);
  const wantsFlatmate = /\b(flatmate|roommate|buddy[- ]?up|co[- ]?living partner)\b/.test(text);
  if (wantsProperty && !wantsFlatmate) {
    filters.intent = "properties";
  } else if (wantsFlatmate && !wantsProperty) {
    filters.intent = "flatmates";
  } else {
    filters.intent = "both";
  }

  filters.lifestyleKeywords = Array.from(keywords);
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

    let parsedJson: unknown;

  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return extractFiltersDeterministically(prompt);
  }

  const normalized =
    parsedJson !== null &&
    typeof parsedJson === "object" &&
    !Array.isArray(parsedJson)
      ? Object.fromEntries(
          Object.entries(parsedJson).filter(([, value]) => value !== null)
        )
      : parsedJson;

  const validation = assistantSearchFiltersSchema.safeParse(normalized);

  if (!validation.success) {
    return extractFiltersDeterministically(prompt);
  }

  const parsed = validation.data;
  const fallback = extractFiltersDeterministically(prompt);
  return {
    ...fallback,
    ...Object.fromEntries(
      Object.entries(parsed).filter(([, value]) => value !== null && value !== undefined && value !== "")
    ),
    lifestyleKeywords: Array.from(
      new Set([...(fallback.lifestyleKeywords ?? []), ...(parsed.lifestyleKeywords ?? [])])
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
      if (prop.status !== "active") return false;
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
          reasons.push(
            `Within your ${formatInr(filters.maxBudgetInr)}/mo budget (${formatInr(property.monthlyRentInr)}/mo)`
          );
        } else {
          reasons.push(
            `Slightly above target at ${formatInr(property.monthlyRentInr)}/mo (within 10% flexibility)`
          );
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
      if (
        filters.lifestyleKeywords?.includes("vegetarian") &&
        property.houseRules.some((r) => r.toLowerCase().includes("vegetarian"))
      ) {
        reasons.push("Vegetarian-friendly kitchen policy noted");
      }
      if (
        filters.lifestyleKeywords?.includes("non_smoker") &&
        property.houseRules.some((r) => r.toLowerCase().includes("no smoking"))
      ) {
        reasons.push("Smoke-free indoor house rule");
      }
      if (reasons.length === 0) {
        reasons.push(`${property.city} listing • ${formatInr(property.monthlyRentInr)}/mo`);
      }
      return { property, matchReasons: reasons };
    });

  // Build effective comparison preferences from the user's query + stored preferences
  const kw = filters.lifestyleKeywords ?? [];
  const queryPrefs: UserPreferences = {
    ...currentUserPrefs,
    preferredCity: filters.city || currentUserPrefs.preferredCity,
    preferredLocality: filters.locality || currentUserPrefs.preferredLocality,
    budgetMaxInr: filters.maxBudgetInr || currentUserPrefs.budgetMaxInr,
    budgetMinInr:
      filters.minBudgetInr ||
      (filters.maxBudgetInr
        ? Math.round(filters.maxBudgetInr * 0.65)
        : currentUserPrefs.budgetMinInr),
    accommodationType: filters.accommodationType || currentUserPrefs.accommodationType,
    socialLifestyle: kw.includes("quiet") ? "quiet" : currentUserPrefs.socialLifestyle,
    foodPreference: kw.includes("vegetarian")
      ? "vegetarian"
      : kw.includes("non_vegetarian")
        ? "non_vegetarian"
        : currentUserPrefs.foodPreference,
    smokingPreference: kw.includes("non_smoker")
      ? "non_smoker"
      : currentUserPrefs.smokingPreference,
    sleepSchedule: kw.includes("early_bird")
      ? "early_bird"
      : kw.includes("night_owl")
        ? "night_owl"
        : currentUserPrefs.sleepSchedule,
    workRoutine:
      filters.occupationKeyword === "student"
        ? "student"
        : kw.includes("remote_wfh")
          ? "remote_wfh"
          : currentUserPrefs.workRoutine,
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
      if (
        kw.includes("non_smoker") &&
        candidate.preferences.smokingPreference === "smoker_ok"
      ) {
        return false;
      }
      return true;
    })
    .map((candidate) => {
      const compatibility = calculateCompatibility(queryPrefs, candidate.preferences);
      const reasons: string[] = [];
      if (
        filters.city &&
        candidate.profile.preferredCity.toLowerCase() === filters.city.toLowerCase()
      ) {
        reasons.push(
          `Looking in ${candidate.preferences.preferredLocality || candidate.profile.preferredCity}`
        );
      }
      if (
        filters.occupationKeyword &&
        candidate.profile.occupation
          .toLowerCase()
          .includes(filters.occupationKeyword.toLowerCase())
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
  if (filters.locality) summaryParts.push(`Locality: ${filters.locality}`);
  if (filters.minBudgetInr && filters.maxBudgetInr) {
    summaryParts.push(
      `Budget: ${formatInr(filters.minBudgetInr)}–${formatInr(filters.maxBudgetInr)}/mo`
    );
  } else if (filters.maxBudgetInr) {
    summaryParts.push(`Max budget: ${formatInr(filters.maxBudgetInr)}/mo`);
  }
  if (filters.furnishing) summaryParts.push(formatFurnishing(filters.furnishing));
  if (filters.occupationKeyword) summaryParts.push(`Profile: ${filters.occupationKeyword}`);
  if (filters.moveInTiming) summaryParts.push(`Move-in: ${filters.moveInTiming}`);

  const filterSummary =
    summaryParts.length > 0
      ? `Filters applied (${summaryParts.join(" • ")}).`
      : "Showing available in-app listings and flatmate profiles.";

  const assistantSummary =
    matchedProperties.length === 0 && matchedFlatmates.length === 0
      ? `${filterSummary} No exact matches exist in the current dataset — try broadening your budget or city filter on the Properties or Flatmates pages.`
      : `${filterSummary} Found ${matchedProperties.length} matching listing(s) and ${matchedFlatmates.length} compatible flatmate profile(s) from in-app records.`;

  return {
    mode,
    setupMessage,
    assistantSummary,
    extractedFilters: filters,
    matchedProperties,
    matchedFlatmates,
  };
}
