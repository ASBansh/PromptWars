"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Trash2 } from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner } from "@/components/ui/states";
import {
  ACCOMMODATION_TYPES,
  CLEANLINESS_OPTIONS,
  FOOD_PREFERENCE_OPTIONS,
  GUEST_PREFERENCE_OPTIONS,
  INDIAN_CITIES,
  JOURNEY_MODES,
  SLEEP_SCHEDULE_OPTIONS,
  SMOKING_OPTIONS,
  SOCIAL_LIFESTYLE_OPTIONS,
  WORK_ROUTINE_OPTIONS,
} from "@/config/constants";
import { formatInr, getInitials } from "@/lib/utils/format";
import { onboardingSchema } from "@/lib/validations/schemas";
import type {
  AccommodationType,
  CleanlinessLevel,
  FoodPreference,
  GuestPreference,
  JourneyMode,
  SleepSchedule,
  SmokingPreference,
  SocialLifestyle,
  WorkRoutine,
} from "@/types";

export default function ProfilePage() {
  const {
    profile,
    preferences,
    properties,
    connections,
    userEmail,
    isDemoMode,
    saveProfileAndPreferences,
    deletePropertyListing,
  } = useRoomie();

  return (
    <ProtectedGate
      title="Sign in to view and edit your profile"
      description="Manage your personal information, lifestyle preferences, listings, and accepted connections."
    >
      <ProfileContent
        key={`${profile?.id ?? "anon"}-${profile?.updatedAt ?? ""}`}
        profile={profile}
        preferences={preferences}
        properties={properties}
        connections={connections}
        userEmail={userEmail}
        isDemoMode={isDemoMode}
        saveProfileAndPreferences={saveProfileAndPreferences}
        deletePropertyListing={deletePropertyListing}
      />
    </ProtectedGate>
  );
}

function ProfileContent({
  profile,
  preferences,
  properties,
  connections,
  userEmail,
  isDemoMode,
  saveProfileAndPreferences,
  deletePropertyListing,
}: {
  profile: ReturnType<typeof useRoomie>["profile"];
  preferences: ReturnType<typeof useRoomie>["preferences"];
  properties: ReturnType<typeof useRoomie>["properties"];
  connections: ReturnType<typeof useRoomie>["connections"];
  userEmail: string | null;
  isDemoMode: boolean;
  saveProfileAndPreferences: ReturnType<typeof useRoomie>["saveProfileAndPreferences"];
  deletePropertyListing: ReturnType<typeof useRoomie>["deletePropertyListing"];
}) {
  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [age, setAge] = useState(profile?.age ? String(profile.age) : "");
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [companyOrUniversity, setCompanyOrUniversity] = useState(profile?.companyOrUniversity || "");
  const [preferredCity, setPreferredCity] = useState(profile?.preferredCity || "Bengaluru");
  const [journeyMode, setJourneyMode] = useState<JourneyMode>(
    profile?.journeyMode || "needs_flat_with_flatmate"
  );
  const [bio, setBio] = useState(profile?.bio || "");

  const [budgetMinInr, setBudgetMinInr] = useState(
    preferences?.budgetMinInr ? String(preferences.budgetMinInr) : ""
  );
  const [budgetMaxInr, setBudgetMaxInr] = useState(
    preferences?.budgetMaxInr ? String(preferences.budgetMaxInr) : ""
  );
  const [preferredLocality, setPreferredLocality] = useState(preferences?.preferredLocality || "");
  const [moveInDate, setMoveInDate] = useState(preferences?.moveInDate || "");
  const [accommodationType, setAccommodationType] = useState<AccommodationType | "">(
    preferences?.accommodationType || ""
  );

  const [cleanliness, setCleanliness] = useState<CleanlinessLevel | "">(
    preferences?.cleanliness || ""
  );
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule | "">(
    preferences?.sleepSchedule || ""
  );
  const [foodPreference, setFoodPreference] = useState<FoodPreference | "">(
    preferences?.foodPreference || ""
  );
  const [socialLifestyle, setSocialLifestyle] = useState<SocialLifestyle | "">(
    preferences?.socialLifestyle || ""
  );
  const [smokingPreference, setSmokingPreference] = useState<SmokingPreference | "">(
    preferences?.smokingPreference || ""
  );
  const [workRoutine, setWorkRoutine] = useState<WorkRoutine | "">(
    preferences?.workRoutine || ""
  );
  const [guestPreference, setGuestPreference] = useState<GuestPreference | "">(
    preferences?.guestPreference || ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const myListings = properties.filter((p) => profile && p.ownerId === profile.id);
  const acceptedConnections = connections.filter((c) => c.status === "accepted");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const parsed = onboardingSchema.safeParse({
      fullName: fullName.trim(),
      age: age.trim() ? Number(age) : null,
      ageConfirmed18Plus: true,
      avatarUrl: profile?.avatarUrl ?? null,
      occupation: occupation.trim(),
      companyOrUniversity: companyOrUniversity.trim(),
      preferredCity,
      journeyMode,
      bio: bio.trim(),
      budgetMinInr: budgetMinInr ? Number(budgetMinInr) : null,
      budgetMaxInr: budgetMaxInr ? Number(budgetMaxInr) : null,
      preferredLocality: preferredLocality.trim(),
      moveInDate: moveInDate || null,
      accommodationType: accommodationType || null,
      cleanliness: cleanliness || null,
      sleepSchedule: sleepSchedule || null,
      foodPreference: foodPreference || null,
      socialLifestyle: socialLifestyle || null,
      smokingPreference: smokingPreference || null,
      workRoutine: workRoutine || null,
      guestPreference: guestPreference || null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please verify your profile inputs.");
      return;
    }

    setSaving(true);
    const res = await saveProfileAndPreferences(
      {
        fullName: parsed.data.fullName,
        age: parsed.data.age ?? null,
        ageConfirmed18Plus: true,
        occupation: parsed.data.occupation,
        companyOrUniversity: parsed.data.companyOrUniversity,
        preferredCity: parsed.data.preferredCity,
        journeyMode: parsed.data.journeyMode,
        bio: parsed.data.bio ?? "",
        onboardingCompleted: true,
      },
      {
        budgetMinInr: parsed.data.budgetMinInr ?? null,
        budgetMaxInr: parsed.data.budgetMaxInr ?? null,
        preferredCity: parsed.data.preferredCity,
        preferredLocality: parsed.data.preferredLocality ?? "",
        moveInDate: parsed.data.moveInDate ?? null,
        accommodationType: parsed.data.accommodationType ?? null,
        cleanliness: parsed.data.cleanliness ?? null,
        sleepSchedule: parsed.data.sleepSchedule ?? null,
        foodPreference: parsed.data.foodPreference ?? null,
        socialLifestyle: parsed.data.socialLifestyle ?? null,
        smokingPreference: parsed.data.smokingPreference ?? null,
        workRoutine: parsed.data.workRoutine ?? null,
        guestPreference: parsed.data.guestPreference ?? null,
      }
    );
    setSaving(false);

    if (!res.ok) {
      setError(res.error ?? "Could not update profile.");
      return;
    }

    setSavedNotice(true);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {isDemoMode && <DemoModeBanner contextLabel="Profile & Settings (Demo Mode)" />}

        {/* Header Card */}
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#1B5E42] text-base font-semibold text-white">
                {getInitials(fullName || "RM")}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold text-[#141C24]">
                    {fullName || "Your Profile"}
                  </h1>
                  <Badge variant="accent">18+ Confirmed</Badge>
                </div>
                <p className="text-sm text-[#4A5562]">
                  {userEmail ?? "Session active"} • {preferredCity}
                </p>
              </div>
            </div>
            <Link href="/matches">
              <Button variant="secondary" size="sm">
                Connections ({acceptedConnections.length} accepted)
              </Button>
            </Link>
          </CardContent>
        </Card>

        {error && <ErrorBanner message={error} />}
        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-[#C4DFD1] bg-[#EAF3EE] p-3.5 text-sm font-medium text-[#1B5E42]">
            <CheckCircle2 className="h-4 w-4" />
            Profile and lifestyle preferences saved. Compatibility scores have updated automatically.
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-base font-semibold text-[#141C24]">Personal Information</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="pr-name">Full name</FieldLabel>
                  <Input
                    id="pr-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-age" optional>
                    Age (18+)
                  </FieldLabel>
                  <Input
                    id="pr-age"
                    type="number"
                    min={18}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-occ">Occupation</FieldLabel>
                  <Input
                    id="pr-occ"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-org" optional>
                    Workplace / University
                  </FieldLabel>
                  <Input
                    id="pr-org"
                    value={companyOrUniversity}
                    onChange={(e) => setCompanyOrUniversity(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-city">Preferred city</FieldLabel>
                  <Select
                    id="pr-city"
                    value={preferredCity}
                    onChange={(e) => setPreferredCity(e.target.value)}
                  >
                    {INDIAN_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-goal">Journey goal</FieldLabel>
                  <Select
                    id="pr-goal"
                    value={journeyMode}
                    onChange={(e) => setJourneyMode(e.target.value as JourneyMode)}
                  >
                    {JOURNEY_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="pr-bio" optional>
                  Bio
                </FieldLabel>
                <Textarea id="pr-bio" value={bio} onChange={(e) => setBio(e.target.value)} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-base font-semibold text-[#141C24]">
                Accommodation Requirements
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="pr-bmin">Min budget (₹/mo)</FieldLabel>
                  <Input
                    id="pr-bmin"
                    type="number"
                    value={budgetMinInr}
                    onChange={(e) => setBudgetMinInr(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-bmax">Max budget (₹/mo)</FieldLabel>
                  <Input
                    id="pr-bmax"
                    type="number"
                    value={budgetMaxInr}
                    onChange={(e) => setBudgetMaxInr(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-loc">Preferred locality</FieldLabel>
                  <Input
                    id="pr-loc"
                    value={preferredLocality}
                    onChange={(e) => setPreferredLocality(e.target.value)}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="pr-move">Target move-in date</FieldLabel>
                  <Input
                    id="pr-move"
                    type="date"
                    value={moveInDate}
                    onChange={(e) => setMoveInDate(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <FieldLabel htmlFor="pr-accomm">Accommodation type</FieldLabel>
                <Select
                  id="pr-accomm"
                  value={accommodationType}
                  onChange={(e) => setAccommodationType(e.target.value as AccommodationType | "")}
                >
                  <option value="">Flexible</option>
                  {ACCOMMODATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-base font-semibold text-[#141C24]">Lifestyle Preferences</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="pr-clean">Cleanliness</FieldLabel>
                  <Select
                    id="pr-clean"
                    value={cleanliness}
                    onChange={(e) => setCleanliness(e.target.value as CleanlinessLevel | "")}
                  >
                    <option value="">Not specified</option>
                    {CLEANLINESS_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-sleep">Sleep schedule</FieldLabel>
                  <Select
                    id="pr-sleep"
                    value={sleepSchedule}
                    onChange={(e) => setSleepSchedule(e.target.value as SleepSchedule | "")}
                  >
                    <option value="">Not specified</option>
                    {SLEEP_SCHEDULE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-food">Food preference</FieldLabel>
                  <Select
                    id="pr-food"
                    value={foodPreference}
                    onChange={(e) => setFoodPreference(e.target.value as FoodPreference | "")}
                  >
                    <option value="">Not specified</option>
                    {FOOD_PREFERENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-social">Social lifestyle</FieldLabel>
                  <Select
                    id="pr-social"
                    value={socialLifestyle}
                    onChange={(e) => setSocialLifestyle(e.target.value as SocialLifestyle | "")}
                  >
                    <option value="">Not specified</option>
                    {SOCIAL_LIFESTYLE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-smoke">Smoking stance</FieldLabel>
                  <Select
                    id="pr-smoke"
                    value={smokingPreference}
                    onChange={(e) => setSmokingPreference(e.target.value as SmokingPreference | "")}
                  >
                    <option value="">Not specified</option>
                    {SMOKING_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <FieldLabel htmlFor="pr-work">Work/study routine</FieldLabel>
                  <Select
                    id="pr-work"
                    value={workRoutine}
                    onChange={(e) => setWorkRoutine(e.target.value as WorkRoutine | "")}
                  >
                    <option value="">Not specified</option>
                    {WORK_ROUTINE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel htmlFor="pr-guests">Guest policy</FieldLabel>
                  <Select
                    id="pr-guests"
                    value={guestPreference}
                    onChange={(e) => setGuestPreference(e.target.value as GuestPreference | "")}
                  >
                    <option value="">Not specified</option>
                    {GUEST_PREFERENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Profile Changes
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>

        {/* My Listings Management */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#141C24]">My Published Listings</h2>
            <Link href="/properties/create">
              <Button variant="secondary" size="sm">
                Add New Listing
              </Button>
            </Link>
          </div>

          {myListings.length === 0 ? (
            <EmptyState
              title="You haven't published any rooms yet"
              description="If you already have a flat and need a flatmate, publish your room in minutes."
              actionLabel="Publish a Listing"
              actionHref="/properties/create"
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {myListings.map((listing) => (
                <Card key={listing.id}>
                  <CardContent className="flex items-start justify-between gap-3">
                    <div>
                      <Badge variant={listing.isDemo ? "warning" : "accent"}>
                        {listing.isDemo ? "Demo Listing" : "Active"}
                      </Badge>
                      <h3 className="mt-2 text-sm font-semibold text-[#141C24]">
                        {listing.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#4A5562]">
                        {listing.locality}, {listing.city} •{" "}
                        <span className="font-mono font-medium">
                          {formatInr(listing.monthlyRentInr)}/mo
                        </span>
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => deletePropertyListing(listing.id)}
                      aria-label="Delete listing"
                      className="text-[#B42318] hover:bg-[#FEF3F2]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
  );
}
