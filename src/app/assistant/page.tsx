"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Info, Loader2, Send, Sparkles } from "lucide-react";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailModal } from "@/components/properties/property-detail-modal";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner } from "@/components/ui/states";
import { formatBudgetRange, formatFurnishing, formatInr, getInitials } from "@/lib/utils/format";
import type { AssistantRecommendationResponse, Property } from "@/types";

const EXAMPLE_QUERIES = [
  "I'm a student moving to Kolkata. My monthly budget is ₹8,000. I prefer a quiet, furnished room and would like to move next month.",
  "Software engineer looking in Bengaluru Indiranagar under ₹19,000 for a private room with vegetarian flatmates.",
  "Looking for a semi-furnished room in Hyderabad Gachibowli under ₹15,000.",
];

export default function AssistantPage() {
  const {
    properties,
    flatmates,
    preferences,
    savedPropertyIds,
    toggleSaveProperty,
    isDemoMode,
  } = useRoomie();

  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AssistantRecommendationResponse | null>(null);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const runSearch = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (trimmed.length < 4) {
      setError("Please describe your city, budget, or room preference (at least 4 characters).");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          clientProperties: isDemoMode ? properties : undefined,
          clientFlatmates: isDemoMode ? flatmates : undefined,
          clientPreferences: isDemoMode ? preferences : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to process your request.");
      } else {
        setResult(data as AssistantRecommendationResponse);
      }
    } catch {
      setError("Network error while querying the Roomie assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(prompt);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {isDemoMode && <DemoModeBanner contextLabel="AI Assistant (Demo Dataset)" />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
            <Sparkles className="h-3.5 w-3.5" />
            Roomie Search Assistant
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
            Describe your ideal room and flatmate in plain English
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#4A5562]">
            Extracts city, INR budget, furnishing, and lifestyle preferences to search only actual
            in-app listings and profiles—never invented results.
          </p>
        </div>

        <Link href="/properties">
          <Button variant="secondary" size="sm">
            Use Standard Filters
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>

      {/* Query Input Card */}
      <Card>
        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. I'm a student moving to Kolkata. My monthly budget is ₹8,000..."
              aria-label="Describe your accommodation requirements"
              className="flex-1"
            />
            <Button type="submit" disabled={loading} className="shrink-0">
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Find Matches
            </Button>
          </form>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[#6E7885]">Try an example query:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => {
                    setPrompt(example);
                    runSearch(example);
                  }}
                  className="rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] px-3 py-1.5 text-left text-xs text-[#4A5562] transition-colors hover:border-[#1B5E42] hover:bg-[#EAF3EE]/60 hover:text-[#141C24] cursor-pointer"
                >
                  &ldquo;{example}&rdquo;
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {error && <ErrorBanner message={error} />}

      {result && (
        <div className="space-y-6">
          {result.setupMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F4DFC1] bg-[#FEF6EB] p-4 text-xs text-[#7A460D]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B13]" />
              <div>
                <p className="font-semibold">
                  {result.mode === "fallback"
                    ? "Gemini API Not Configured — Deterministic Filter Search Active"
                    : "Assistant Notice"}
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {result.setupMessage} To enable Gemini-powered natural language extraction, set{" "}
                  <code className="rounded bg-white/80 px-1 py-0.5 font-mono">GEMINI_API_KEY</code>{" "}
                  in <code className="rounded bg-white/80 px-1 py-0.5 font-mono">.env.local</code>.
                </p>
              </div>
            </div>
          )}

          {/* Extracted Filters Summary */}
          <Card>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
                  Extracted Search Criteria
                </span>
                <Badge variant={result.mode === "gemini" ? "accent" : "neutral"}>
                  {result.mode === "gemini" ? "Gemini Extraction" : "Deterministic Filter Mode"}
                </Badge>
              </div>

              <p className="text-sm text-[#141C24]">{result.assistantSummary}</p>

              <div className="flex flex-wrap gap-2">
                {result.extractedFilters.city && (
                  <Badge variant="accent">City: {result.extractedFilters.city}</Badge>
                )}
                {result.extractedFilters.locality && (
                  <Badge variant="accent">Locality: {result.extractedFilters.locality}</Badge>
                )}
                {result.extractedFilters.maxBudgetInr && (
                  <Badge variant="accent">
                    Max Rent: {formatInr(result.extractedFilters.maxBudgetInr)}/mo
                  </Badge>
                )}
                {result.extractedFilters.furnishing && (
                  <Badge variant="accent">
                    {formatFurnishing(result.extractedFilters.furnishing)}
                  </Badge>
                )}
                {result.extractedFilters.occupationKeyword && (
                  <Badge variant="neutral">
                    Profile: {result.extractedFilters.occupationKeyword}
                  </Badge>
                )}
                {result.extractedFilters.lifestyleKeywords?.map((kw) => (
                  <Badge key={kw} variant="neutral">
                    {kw}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Matched Properties */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#141C24]">
              Matching Homes ({result.matchedProperties.length})
            </h2>
            {result.matchedProperties.length === 0 ? (
              <EmptyState
                title="No matching listings in current dataset"
                description="No properties in Roomie matched all of your criteria without inventing unverified results. Try broadening your filters on Explore Homes."
                actionLabel="Browse all homes"
                actionHref="/properties"
              />
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {result.matchedProperties.map(({ property, matchReasons }) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    isSaved={savedPropertyIds.includes(property.id)}
                    onToggleSave={toggleSaveProperty}
                    onSelect={setSelectedProperty}
                    matchReasons={matchReasons}
                  />
                ))}
              </div>
            )}
          </section>

          {/* Matched Flatmates */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#141C24]">
              Compatible Flatmate Profiles ({result.matchedFlatmates.length})
            </h2>
            {result.matchedFlatmates.length === 0 ? (
              <EmptyState
                title="No matching flatmate profiles for this query"
                description="Browse all flatmate profiles to inspect compatibility across other localities or budgets."
                actionLabel="Explore flatmates"
                actionHref="/flatmates"
              />
            ) : (
              <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {result.matchedFlatmates.map(({ candidate, compatibility, matchReasons }) => (
                  <Card key={candidate.profile.id}>
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B5E42] text-xs font-semibold text-white">
                            {getInitials(candidate.profile.fullName)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#141C24]">
                              {candidate.profile.fullName}
                            </p>
                            <p className="text-xs text-[#4A5562]">
                              {candidate.profile.occupation}
                            </p>
                          </div>
                        </div>
                        <Badge variant="accent" className="font-mono">
                          {compatibility.score}% fit
                        </Badge>
                      </div>

                      <p className="text-xs text-[#4A5562]">
                        {candidate.preferences.preferredLocality || candidate.profile.preferredCity}
                        , {candidate.profile.preferredCity} •{" "}
                        <span className="font-mono text-[#141C24]">
                          {formatBudgetRange(
                            candidate.preferences.budgetMinInr,
                            candidate.preferences.budgetMaxInr
                          )}
                        </span>
                      </p>

                      <div className="space-y-1 rounded-lg border border-[#C4DFD1] bg-[#EAF3EE]/50 p-2.5">
                        {matchReasons.map((reason) => (
                          <p
                            key={reason}
                            className="flex items-start gap-1.5 text-xs text-[#1B5E42]"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{reason}</span>
                          </p>
                        ))}
                      </div>

                      <Link
                        href={`/flatmates?highlight=${candidate.profile.id}`}
                        className="inline-block text-xs font-semibold text-[#1B5E42] hover:underline"
                      >
                        Inspect full compatibility →
                      </Link>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </div>
  );
}
