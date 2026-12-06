"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Flag,
  MapPin,
  MessageSquare,
  Send,
  SlidersHorizontal,
  UserPlus,
  X,
} from "lucide-react";
import { CompatibilityBreakdown } from "@/components/flatmates/compatibility-breakdown";
import { useRoomie } from "@/components/providers/roomie-provider";
import { ReportBlockModal } from "@/components/safety/report-block-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/states";
import {
  INDIAN_CITIES,
  SMOKING_OPTIONS,
  SOCIAL_LIFESTYLE_OPTIONS,
} from "@/config/constants";
import { DEMO_CURRENT_USER_PREFERENCES } from "@/lib/demo-data";
import { calculateCompatibility } from "@/lib/matching/compatibility";
import {
  formatBudgetRange,
  formatCleanliness,
  formatFoodPreference,
  formatGuestPreference,
  formatSleepSchedule,
  formatSmoking,
  formatSocialLifestyle,
  formatWorkRoutine,
  getInitials,
} from "@/lib/utils/format";
import { connectionRequestSchema } from "@/lib/validations/schemas";
import type { CompatibilityResult, FlatmateCandidate } from "@/types";

export default function FlatmatesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <LoadingState label="Loading flatmates..." />
        </div>
      }
    >
      <FlatmatesContent />
    </Suspense>
  );
}

function FlatmatesContent() {
  const searchParams = useSearchParams();
  const highlightId = searchParams.get("highlight");

  const {
    flatmates,
    profile,
    preferences,
    connections,
    isLoading,
    isAuthenticated,
    isDemoMode,
    enterDemoMode,
    sendConnectionRequest,
  } = useRoomie();

  const activeUserPrefs = preferences ?? DEMO_CURRENT_USER_PREFERENCES;

  const [cityFilter, setCityFilter] = useState("");
  const [maxBudgetFilter, setMaxBudgetFilter] = useState("");
  const [occupationFilter, setOccupationFilter] = useState("");
  const [smokingFilter, setSmokingFilter] = useState("");
  const [socialFilter, setSocialFilter] = useState("");

  const [manualSelectedId, setManualSelectedId] = useState<string | null>(highlightId);
  const [dismissedHighlight, setDismissedHighlight] = useState(false);

  const selectedItem = useMemo<{
    candidate: FlatmateCandidate;
    compatibility: CompatibilityResult;
  } | null>(() => {
    const targetId = manualSelectedId ?? (!dismissedHighlight ? highlightId : null);
    if (!targetId) return null;
    const found = flatmates.find((f) => f.profile.id === targetId);
    if (!found) return null;
    return {
      candidate: found,
      compatibility: calculateCompatibility(activeUserPrefs, found.preferences),
    };
  }, [manualSelectedId, dismissedHighlight, highlightId, flatmates, activeUserPrefs]);

  const scoredAndFiltered = useMemo(() => {
    const budgetCap = maxBudgetFilter ? Number(maxBudgetFilter) : null;
    return flatmates
      .filter((c) => {
        if (cityFilter && c.profile.preferredCity !== cityFilter) return false;
        if (budgetCap && !Number.isNaN(budgetCap)) {
          if (c.preferences.budgetMinInr && c.preferences.budgetMinInr > budgetCap) return false;
        }
        if (occupationFilter.trim()) {
          const q = occupationFilter.trim().toLowerCase();
          const occMatch = c.profile.occupation.toLowerCase().includes(q);
          const orgMatch =
            c.profile.showWorkplace !== false &&
            (c.profile.companyOrUniversity ?? "").toLowerCase().includes(q);
          if (!occMatch && !orgMatch) return false;
        }
        if (smokingFilter && c.preferences.smokingPreference !== smokingFilter) return false;
        if (socialFilter && c.preferences.socialLifestyle !== socialFilter) return false;
        return true;
      })
      .map((candidate) => ({
        candidate,
        compatibility: calculateCompatibility(activeUserPrefs, candidate.preferences),
      }))
      .sort((a, b) => b.compatibility.score - a.compatibility.score);
  }, [
    flatmates,
    cityFilter,
    maxBudgetFilter,
    occupationFilter,
    smokingFilter,
    socialFilter,
    activeUserPrefs,
  ]);

  const closeModal = () => {
    setManualSelectedId(null);
    setDismissedHighlight(true);
  };

  const resetFilters = () => {
    setCityFilter("");
    setMaxBudgetFilter("");
    setOccupationFilter("");
    setSmokingFilter("");
    setSocialFilter("");
  };

  const getConnectionWith = (candidateId: string) => {
    const selfId = profile?.id;
    return connections.find(
      (c) =>
        c.status !== "rejected" &&
        ((selfId ? c.senderId === selfId && c.receiverId === candidateId : c.receiverId === candidateId) ||
          (selfId ? c.receiverId === selfId && c.senderId === candidateId : c.senderId === candidateId))
    );
  };

  const selectedConn = selectedItem
    ? getConnectionWith(selectedItem.candidate.profile.id)
    : undefined;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {isDemoMode && <DemoModeBanner contextLabel="Flatmate Discovery (Demo Mode)" />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
            Find Your Flatmate
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
            Compatible flatmates across Indian cities
          </h1>
          <p className="mt-1 text-sm text-[#4A5562]">
            Compatibility percentages are calculated deterministically from budget, location,
            cleanliness, and daily habits—never protected attributes.
          </p>
        </div>
        <span className="text-xs font-medium text-[#6E7885]">
          Showing {scoredAndFiltered.length} of {flatmates.length} profiles
        </span>
      </div>

      {/* Filters */}
      <Card>
        <CardContent>
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter Flatmates
            </span>
            {(cityFilter || maxBudgetFilter || occupationFilter || smokingFilter || socialFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#1B5E42] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <FieldLabel htmlFor="fm-city">City</FieldLabel>
              <Select
                id="fm-city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              >
                <option value="">All cities</option>
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="fm-budget">Max monthly budget (₹)</FieldLabel>
              <Input
                id="fm-budget"
                type="number"
                step={1000}
                min={0}
                placeholder="e.g. 18000"
                value={maxBudgetFilter}
                onChange={(e) => setMaxBudgetFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="fm-occ">Occupation</FieldLabel>
              <Input
                id="fm-occ"
                placeholder="Engineer, student..."
                value={occupationFilter}
                onChange={(e) => setOccupationFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="fm-smoke">Smoking</FieldLabel>
              <Select
                id="fm-smoke"
                value={smokingFilter}
                onChange={(e) => setSmokingFilter(e.target.value)}
              >
                <option value="">Any stance</option>
                {SMOKING_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="fm-social">Social style</FieldLabel>
              <Select
                id="fm-social"
                value={socialFilter}
                onChange={(e) => setSocialFilter(e.target.value)}
              >
                <option value="">Any style</option>
                {SOCIAL_LIFESTYLE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results Grid */}
      {isLoading ? (
        <LoadingState label="Scoring flatmate compatibility..." />
      ) : scoredAndFiltered.length === 0 ? (
        <EmptyState
          title="No flatmate profiles match those filters"
          description="Try broadening your budget ceiling or clearing one of the lifestyle filters."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {scoredAndFiltered.map(({ candidate, compatibility }) => {
            const existingConn = getConnectionWith(candidate.profile.id);

            return (
              <Card key={candidate.profile.id} className="flex flex-col justify-between">
                <CardContent className="flex flex-1 flex-col space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#1B5E42] text-sm font-semibold text-white">
                        {candidate.profile.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={candidate.profile.avatarUrl}
                            alt={candidate.profile.fullName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(candidate.profile.fullName)
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h2 className="text-base font-semibold text-[#141C24]">
                            {candidate.profile.fullName}
                          </h2>
                          {candidate.profile.isDemo && (
                            <Badge variant="warning">Demo</Badge>
                          )}
                        </div>
                        <p className="text-xs text-[#4A5562]">{candidate.profile.occupation}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-mono text-xl font-semibold text-[#1B5E42]">
                        {compatibility.score}%
                      </span>
                      <p className="text-[10px] uppercase tracking-wide text-[#6E7885]">
                        Est. Fit
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] px-3 py-2 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#141C24]">
                      <MapPin className="h-3.5 w-3.5 text-[#1B5E42]" />
                      {candidate.preferences.preferredLocality || candidate.profile.preferredCity},{" "}
                      {candidate.profile.preferredCity}
                    </span>
                    <span className="font-mono font-semibold text-[#141C24]">
                      {formatBudgetRange(
                        candidate.preferences.budgetMinInr,
                        candidate.preferences.budgetMaxInr
                      )}
                    </span>
                  </div>

                  <p className="line-clamp-2 text-xs leading-relaxed text-[#4A5562]">
                    {candidate.profile.bio || "No short bio added yet."}
                  </p>

                  {/* Lifestyle Highlights */}
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.lifestyleHighlights.length > 0
                      ? candidate.lifestyleHighlights.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="neutral">
                            {tag}
                          </Badge>
                        ))
                      : [
                          formatCleanliness(candidate.preferences.cleanliness),
                          formatSmoking(candidate.preferences.smokingPreference),
                        ].map((tag) => (
                          <Badge key={tag} variant="neutral">
                            {tag}
                          </Badge>
                        ))}
                  </div>

                  {/* Shared vs Differences */}
                  <div className="space-y-1.5 border-t border-[#E6E1D8] pt-3 text-xs">
                    {compatibility.sharedPreferences.slice(0, 2).map((s) => (
                      <p key={s} className="flex items-start gap-1.5 text-[#1B5E42]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{s}</span>
                      </p>
                    ))}
                    {compatibility.potentialDifferences.slice(0, 1).map((d) => (
                      <p key={d} className="flex items-start gap-1.5 text-[#9A5B13]">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{d}</span>
                      </p>
                    ))}
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <Button
                      type="button"
                      variant={existingConn ? "subtle" : "primary"}
                      size="sm"
                      className="flex-1"
                      onClick={() => setManualSelectedId(candidate.profile.id)}
                    >
                      {existingConn?.status === "accepted" ? (
                        <>
                          <MessageSquare className="h-3.5 w-3.5" />
                          Connected • View
                        </>
                      ) : existingConn?.status === "pending" ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Request Pending
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-3.5 w-3.5" />
                          View & Connect
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Detailed Profile & Compatibility Modal */}
      {selectedItem && (
        <FlatmateDetailModal
          key={selectedItem.candidate.profile.id}
          selectedItem={selectedItem}
          existingConn={selectedConn}
          isAuthenticated={isAuthenticated}
          isDemoMode={isDemoMode}
          enterDemoMode={enterDemoMode}
          sendConnectionRequest={sendConnectionRequest}
          onClose={closeModal}
        />
      )}
    </div>
  );
}

function FlatmateDetailModal({
  selectedItem,
  existingConn,
  isAuthenticated,
  isDemoMode,
  enterDemoMode,
  sendConnectionRequest,
  onClose,
}: {
  selectedItem: {
    candidate: FlatmateCandidate;
    compatibility: CompatibilityResult;
  };
  existingConn: ReturnType<typeof useRoomie>["connections"][number] | undefined;
  isAuthenticated: boolean;
  isDemoMode: boolean;
  enterDemoMode: () => void;
  sendConnectionRequest: ReturnType<typeof useRoomie>["sendConnectionRequest"];
  onClose: () => void;
}) {
  const [connectMsg, setConnectMsg] = useState(
    `Hi ${selectedItem.candidate.profile.fullName.split(" ")[0]}, we look aligned on ${
      selectedItem.candidate.profile.preferredCity
    } and living habits. Would you like to connect?`
  );
  const [connectError, setConnectError] = useState<string | null>(null);
  const [connectSuccess, setConnectSuccess] = useState<string | null>(null);
  const [safetyOpen, setSafetyOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !safetyOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [safetyOpen, onClose]);

  const handleSendConnection = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnectError(null);
    setConnectSuccess(null);

    if (!isAuthenticated) {
      if (isDemoMode) {
        enterDemoMode();
      } else {
        setConnectError("Please log in to send a connection request.");
        return;
      }
    }

    const parsed = connectionRequestSchema.safeParse({
      receiverId: selectedItem.candidate.profile.id,
      message: connectMsg,
    });
    if (!parsed.success) {
      setConnectError(parsed.error.issues[0]?.message ?? "Check your message.");
      return;
    }

    const res = await sendConnectionRequest({
      receiverId: selectedItem.candidate.profile.id,
      receiverName: selectedItem.candidate.profile.fullName,
      receiverOccupation: selectedItem.candidate.profile.occupation,
      receiverCity: selectedItem.candidate.profile.preferredCity,
      message: parsed.data.message,
      compatibilityScore: selectedItem.compatibility.score,
    });

    if (!res.ok) {
      setConnectError(res.error ?? "Unable to send request.");
      return;
    }

    setConnectSuccess("Introduction sent! Track replies in Connections.");
    setConnectMsg("");
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#141C24]/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label={selectedItem.candidate.profile.fullName}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6E1D8] bg-white p-6 shadow-xl">
          <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] pb-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-[#1B5E42] text-sm font-semibold text-white">
                {selectedItem.candidate.profile.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedItem.candidate.profile.avatarUrl}
                    alt={selectedItem.candidate.profile.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(selectedItem.candidate.profile.fullName)
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-semibold text-[#141C24]">
                    {selectedItem.candidate.profile.fullName}
                  </h2>
                  {selectedItem.candidate.profile.isDemo && (
                    <Badge variant="warning">Demo Profile</Badge>
                  )}
                  {selectedItem.candidate.profile.ageConfirmed18Plus && (
                    <Badge variant="neutral">18+ Confirmed</Badge>
                  )}
                </div>
                <p className="text-sm text-[#4A5562]">
                  {selectedItem.candidate.profile.occupation}
                  {selectedItem.candidate.profile.showWorkplace !== false &&
                  selectedItem.candidate.profile.companyOrUniversity
                    ? ` • ${selectedItem.candidate.profile.companyOrUniversity}`
                    : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSafetyOpen(true)}
                aria-label="Report or block user"
                title="Report or block"
                className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#FEF3F2] hover:text-[#B42318] cursor-pointer"
              >
                <Flag className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#F3EFE9] hover:text-[#141C24] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-6">
            <p className="text-sm leading-relaxed text-[#4A5562]">
              {selectedItem.candidate.profile.bio}
            </p>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-4 text-xs sm:grid-cols-3">
              <div>
                <span className="text-[#6E7885]">Cleanliness</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatCleanliness(selectedItem.candidate.preferences.cleanliness)}
                </p>
              </div>
              <div>
                <span className="text-[#6E7885]">Sleep</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatSleepSchedule(selectedItem.candidate.preferences.sleepSchedule)}
                </p>
              </div>
              <div>
                <span className="text-[#6E7885]">Food</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatFoodPreference(selectedItem.candidate.preferences.foodPreference)}
                </p>
              </div>
              <div>
                <span className="text-[#6E7885]">Social</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatSocialLifestyle(selectedItem.candidate.preferences.socialLifestyle)}
                </p>
              </div>
              <div>
                <span className="text-[#6E7885]">Routine</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatWorkRoutine(selectedItem.candidate.preferences.workRoutine)}
                </p>
              </div>
              <div>
                <span className="text-[#6E7885]">Guests</span>
                <p className="mt-0.5 font-medium text-[#141C24]">
                  {formatGuestPreference(selectedItem.candidate.preferences.guestPreference)}
                </p>
              </div>
            </div>

            <CompatibilityBreakdown result={selectedItem.compatibility} />

            {existingConn?.status === "accepted" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E1D8] pt-4">
                <p className="text-xs font-medium text-[#1B5E42]">
                  You are connected with {selectedItem.candidate.profile.fullName}.
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={onClose}>
                    Close
                  </Button>
                  <Link href={`/messages?connectionId=${existingConn.id}`} onClick={onClose}>
                    <Button>
                      <MessageSquare className="h-4 w-4" />
                      Open Chat
                    </Button>
                  </Link>
                </div>
              </div>
            ) : existingConn?.status === "pending" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E1D8] pt-4">
                <p className="text-xs text-[#4A5562]">
                  A connection request is already pending with{" "}
                  <strong className="text-[#141C24]">
                    {selectedItem.candidate.profile.fullName}
                  </strong>
                  .
                </p>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" onClick={onClose}>
                    Close
                  </Button>
                  <Link href="/matches" onClick={onClose}>
                    <Button variant="secondary">Manage in Connections</Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSendConnection}
                className="space-y-3 border-t border-[#E6E1D8] pt-4"
              >
                <FieldLabel htmlFor="connect-intro">Send an introduction</FieldLabel>
                {connectError && <ErrorBanner message={connectError} />}
                {connectSuccess && (
                  <div className="rounded-lg border border-[#C4DFD1] bg-[#EAF3EE] p-3 text-xs font-medium text-[#1B5E42]">
                    {connectSuccess}
                  </div>
                )}
                <Textarea
                  id="connect-intro"
                  value={connectMsg}
                  onChange={(e) => setConnectMsg(e.target.value)}
                  placeholder="Share your move-in timeline and why you'd be a good flatmate fit..."
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="secondary" onClick={onClose}>
                    Close
                  </Button>
                  <Button type="submit">
                    <Send className="h-4 w-4" />
                    Send Connection Request
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <ReportBlockModal
        isOpen={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        targetLabel={selectedItem.candidate.profile.fullName}
        reportedUserId={selectedItem.candidate.profile.id}
        onBlocked={onClose}
      />
    </>
  );
}
