"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Home,
  MessageSquare,
  MessageSquareHeart,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailModal } from "@/components/properties/property-detail-modal";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoModeBanner } from "@/components/ui/states";
import { INDIAN_CITIES, JOURNEY_MODES } from "@/config/constants";
import { calculateCompatibility } from "@/lib/matching/compatibility";
import { formatBudgetRange, getInitials } from "@/lib/utils/format";
import type { Property } from "@/types";

export default function DashboardPage() {
  const {
    profile,
    preferences,
    flatmates,
    properties,
    connections,
    messages,
    savedPropertyIds,
    toggleSaveProperty,
    isDemoMode,
  } = useRoomie();
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  const completionPercent = useMemo(() => {
    if (!profile || !preferences) return 0;
    const checks = [
      Boolean(profile.fullName),
      Boolean(profile.occupation),
      Boolean(profile.preferredCity),
      Boolean(profile.bio),
      Boolean(preferences.budgetMaxInr),
      Boolean(preferences.preferredLocality),
      Boolean(preferences.accommodationType),
      Boolean(preferences.cleanliness),
      Boolean(preferences.sleepSchedule),
      Boolean(preferences.foodPreference),
      Boolean(preferences.smokingPreference),
      Boolean(preferences.workRoutine),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [profile, preferences]);

  const rankedFlatmates = useMemo(() => {
    if (!preferences) return [];
    return flatmates
      .map((candidate) => ({
        candidate,
        compatibility: calculateCompatibility(preferences, candidate.preferences),
      }))
      .sort((a, b) => b.compatibility.score - a.compatibility.score)
      .slice(0, 3);
  }, [flatmates, preferences]);

  const recommendedProperties = useMemo(() => {
    const city = preferences?.preferredCity || profile?.preferredCity;
    const sorted = [...properties]
      .filter((p) => p.status === "active")
      .sort((a, b) => {
        const aMatch = a.city === city ? 1 : 0;
        const bMatch = b.city === city ? 1 : 0;
        return bMatch - aMatch;
      });
    return sorted.slice(0, 3);
  }, [properties, preferences, profile]);

  const unreadMessageCount = useMemo(() => {
    if (!profile) return 0;
    const acceptedIds = new Set(
      connections.filter((c) => c.status === "accepted").map((c) => c.id)
    );
    return messages.filter(
      (m) => acceptedIds.has(m.connectionId) && m.senderId !== profile.id && !m.readAt
    ).length;
  }, [connections, messages, profile]);

  const recentActivity = useMemo(() => {
    const items: Array<{ id: string; text: string; meta: string; href: string }> = [];
    for (const c of connections.slice(0, 3)) {
      const isIncoming = profile && c.receiverId === profile.id;
      items.push({
        id: c.id,
        text: isIncoming
          ? `Incoming request from ${c.senderName} (${c.status})`
          : `Sent request to ${c.receiverName} (${c.status})`,
        meta: c.propertyTitle ? `Re: ${c.propertyTitle}` : `${c.senderCity} • ${c.compatibilityScore ?? "—"}% fit`,
        href: "/matches",
      });
    }
    if (savedPropertyIds.length > 0) {
      items.push({
        id: "saved-summary",
        text: `${savedPropertyIds.length} saved home listing(s)`,
        meta: "Review in Explore Homes",
        href: "/properties?saved=1",
      });
    }
    const acceptedCount = connections.filter((c) => c.status === "accepted").length;
    if (acceptedCount > 0) {
      items.push({
        id: "messages-summary",
        text:
          unreadMessageCount > 0
            ? `${unreadMessageCount} unread message(s) in ${acceptedCount} active chat(s)`
            : `${acceptedCount} accepted connection chat(s) open`,
        meta: "Coordinate visits safely in Messages",
        href: "/messages",
      });
    }
    return items;
  }, [connections, profile, savedPropertyIds, unreadMessageCount]);

  return (
    <ProtectedGate
      title="Sign in to view your Roomie dashboard"
      description="Your personalized flatmate compatibility matches, saved properties, and connection updates live here."
    >
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {isDemoMode && <DemoModeBanner contextLabel="Dashboard (Demo Mode)" />}

        {/* Welcome & Profile Completion */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardContent className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{profile?.preferredCity || "India"}</Badge>
                  {isDemoMode && <Badge variant="warning">Sample Data</Badge>}
                </div>
                <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#141C24]">
                  Welcome back, {profile?.fullName?.split(" ")[0] || "Member"}
                </h1>
                <p className="mt-1 text-sm text-[#4A5562]">
                  {profile?.occupation ? `${profile.occupation} • ` : ""}
                  Target budget{" "}
                  <span className="font-mono font-medium text-[#141C24]">
                    {formatBudgetRange(
                      preferences?.budgetMinInr ?? null,
                      preferences?.budgetMaxInr ?? null
                    )}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link href="/messages">
                  <Button variant="secondary" size="sm">
                    <MessageSquare className="h-4 w-4 text-[#1B5E42]" />
                    Messages{unreadMessageCount > 0 ? ` (${unreadMessageCount})` : ""}
                  </Button>
                </Link>
                <Link href="/assistant">
                  <Button variant="secondary" size="sm">
                    <Sparkles className="h-4 w-4 text-[#1B5E42]" />
                    Ask AI Assistant
                  </Button>
                </Link>
                <Link href="/properties/create">
                  <Button size="sm">List a Room</Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                  Profile Completion
                </span>
                <span className="font-mono text-sm font-semibold text-[#1B5E42]">
                  {completionPercent}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3EFE9]">
                <div
                  className="h-full rounded-full bg-[#1B5E42] transition-all"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <p className="text-xs text-[#4A5562]">
                {completionPercent < 100
                  ? "Add remaining lifestyle preferences to raise compatibility confidence."
                  : "Your profile is complete for high-confidence matching."}
              </p>
              <Link
                href={completionPercent < 100 ? "/onboarding" : "/profile"}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B5E42] hover:underline"
              >
                {completionPercent < 100 ? "Finish onboarding" : "Update preferences"} →
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Three User Journeys Quick Navigation */}
        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#4A5562]">
            Quick Journeys
          </h2>
          <div className="mt-3 grid gap-4 md:grid-cols-3">
            {JOURNEY_MODES.map((journey, index) => {
              const icons = [Building2, Home, Users];
              const Icon = icons[index];
              const isSelected = profile?.journeyMode === journey.id;
              return (
                <Link key={journey.id} href={journey.href}>
                  <Card
                    className={`h-full transition-colors hover:border-[#1B5E42] ${
                      isSelected ? "border-[#C4DFD1] bg-[#EAF3EE]/40" : ""
                    }`}
                  >
                    <CardContent className="flex items-start gap-3.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#C4DFD1] bg-[#EAF3EE] text-[#1B5E42]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#141C24]">{journey.shortTitle}</h3>
                          {isSelected && <Badge variant="accent">Active Goal</Badge>}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#4A5562]">
                          {journey.description}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Recommended Flatmates */}
        <section>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#141C24]">
                Recommended Flatmates
              </h2>
              <p className="text-xs text-[#6E7885]">
                Ranked by deterministic lifestyle & budget compatibility
              </p>
            </div>
            <Link
              href="/flatmates"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B5E42] hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {rankedFlatmates.map(({ candidate, compatibility }) => (
              <Card key={candidate.profile.id} className="flex flex-col justify-between">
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
                        <p className="text-xs text-[#4A5562]">{candidate.profile.occupation}</p>
                      </div>
                    </div>
                    <Badge variant="accent" className="font-mono">
                      {compatibility.score}% fit
                    </Badge>
                  </div>

                  <p className="text-xs text-[#4A5562]">
                    {candidate.preferences.preferredLocality || candidate.profile.preferredCity},{" "}
                    {candidate.profile.preferredCity} •{" "}
                    <span className="font-mono text-[#141C24]">
                      {formatBudgetRange(
                        candidate.preferences.budgetMinInr,
                        candidate.preferences.budgetMaxInr
                      )}
                    </span>
                  </p>

                  <div className="flex flex-wrap gap-1.5">
                    {compatibility.sharedPreferences.slice(0, 2).map((item) => (
                      <Badge key={item} variant="neutral">
                        <CheckCircle2 className="h-3 w-3 text-[#1B5E42]" />
                        {item}
                      </Badge>
                    ))}
                  </div>

                  <Link
                    href={`/flatmates?highlight=${candidate.profile.id}`}
                    className="inline-block pt-1 text-xs font-semibold text-[#1B5E42] hover:underline"
                  >
                    Inspect full compatibility →
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Recommended Properties */}
        <section>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[#141C24]">
                Recommended Homes
              </h2>
              <p className="text-xs text-[#6E7885]">
                Prioritized around {preferences?.preferredCity || profile?.preferredCity || "India"}
              </p>
            </div>
            <Link
              href="/properties"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#1B5E42] hover:underline"
            >
              Explore homes <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-3">
            {recommendedProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={savedPropertyIds.includes(property.id)}
                onToggleSave={toggleSaveProperty}
                onSelect={setSelectedProperty}
              />
            ))}
          </div>
        </section>

        {/* Recent Activity & Search Shortcuts */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardContent>
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-semibold text-[#141C24]">
                  <MessageSquareHeart className="h-4 w-4 text-[#1B5E42]" />
                  Recent Activity
                </h2>
                <Link href="/matches" className="text-xs font-semibold text-[#1B5E42] hover:underline">
                  Manage connections
                </Link>
              </div>

              {recentActivity.length === 0 ? (
                <p className="mt-4 text-sm text-[#4A5562]">
                  No activity yet. Explore flatmates or homes to send your first introduction.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#E6E1D8]">
                  {recentActivity.map((act) => (
                    <li key={act.id} className="flex items-center justify-between gap-3 py-3">
                      <div>
                        <p className="text-sm font-medium text-[#141C24]">{act.text}</p>
                        <p className="text-xs text-[#6E7885]">{act.meta}</p>
                      </div>
                      <Link
                        href={act.href}
                        className="shrink-0 text-xs font-semibold text-[#1B5E42] hover:underline"
                      >
                        Open
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-5">
            <CardContent>
              <h2 className="flex items-center gap-2 text-base font-semibold text-[#141C24]">
                <Search className="h-4 w-4 text-[#1B5E42]" />
                City Search Shortcuts
              </h2>
              <p className="mt-1 text-xs text-[#6E7885]">
                Jump directly into listings across Indian hubs
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {INDIAN_CITIES.map((city) => (
                  <Link
                    key={city}
                    href={`/properties?city=${encodeURIComponent(city)}`}
                    className="rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-[#141C24] transition-colors hover:border-[#1B5E42] hover:bg-[#EAF3EE] hover:text-[#1B5E42]"
                  >
                    {city}
                  </Link>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </ProtectedGate>
  );
}
