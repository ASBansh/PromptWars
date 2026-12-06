"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Edit3, Loader2, ShieldCheck, Trash2, Upload } from "lucide-react";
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
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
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
    blockedUserIds,
    userEmail,
    isDemoMode,
    isSupabaseEnabled,
    saveProfileAndPreferences,
    deletePropertyListing,
    unblockUser,
  } = useRoomie();

  return (
    <ProtectedGate
      title="Sign in to view and edit your profile"
      description="Manage your personal information, lifestyle preferences, privacy controls, listings, and accepted connections."
    >
      <ProfileContent
        key={`${profile?.id ?? "anon"}-${profile?.updatedAt ?? ""}`}
        profile={profile}
        preferences={preferences}
        properties={properties}
        connections={connections}
        blockedUserIds={blockedUserIds}
        userEmail={userEmail}
        isDemoMode={isDemoMode}
        isSupabaseEnabled={isSupabaseEnabled}
        saveProfileAndPreferences={saveProfileAndPreferences}
        deletePropertyListing={deletePropertyListing}
        unblockUser={unblockUser}
      />
    </ProtectedGate>
  );
}

function ProfileContent({
  profile,
  preferences,
  properties,
  connections,
  blockedUserIds,
  userEmail,
  isDemoMode,
  isSupabaseEnabled,
  saveProfileAndPreferences,
  deletePropertyListing,
  unblockUser,
}: {
  profile: ReturnType<typeof useRoomie>["profile"];
  preferences: ReturnType<typeof useRoomie>["preferences"];
  properties: ReturnType<typeof useRoomie>["properties"];
  connections: ReturnType<typeof useRoomie>["connections"];
  blockedUserIds: string[];
  userEmail: string | null;
  isDemoMode: boolean;
  isSupabaseEnabled: boolean;
  saveProfileAndPreferences: ReturnType<typeof useRoomie>["saveProfileAndPreferences"];
  deletePropertyListing: ReturnType<typeof useRoomie>["deletePropertyListing"];
  unblockUser: ReturnType<typeof useRoomie>["unblockUser"];
}) {
  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [age, setAge] = useState(profile?.age ? String(profile.age) : "");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatarUrl ?? null);
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [companyOrUniversity, setCompanyOrUniversity] = useState(profile?.companyOrUniversity || "");
  const [preferredCity, setPreferredCity] = useState(profile?.preferredCity || "Bengaluru");
  const [journeyMode, setJourneyMode] = useState<JourneyMode>(
    profile?.journeyMode || "needs_flat_with_flatmate"
  );
  const [isDiscoverable, setIsDiscoverable] = useState(profile?.isDiscoverable ?? true);
  const [showWorkplace, setShowWorkplace] = useState(profile?.showWorkplace ?? true);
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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file (JPG, PNG, or WebP).");
      return;
    }
    if (file.size > 1_500_000) {
      setError("Please choose an avatar image smaller than 1.5 MB.");
      return;
    }

    if (isSupabaseEnabled && profile?.id) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `${profile.id}/avatar-${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage.from("property-images").upload(path, file);
        if (upErr) {
          setError(`Avatar upload failed: ${upErr.message}`);
          return;
        }
        const { data } = supabase.storage.from("property-images").getPublicUrl(path);
        setAvatarUrl(data.publicUrl);
        return;
      }
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedNotice(false);

    const parsed = onboardingSchema.safeParse({
      fullName: fullName.trim(),
      age: age.trim() ? Number(age) : null,
      ageConfirmed18Plus: true,
      avatarUrl,
      occupation: occupation.trim(),
      companyOrUniversity: companyOrUniversity.trim(),
      preferredCity,
      journeyMode,
      isDiscoverable,
      showWorkplace,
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
        avatarUrl: parsed.data.avatarUrl ?? null,
        occupation: parsed.data.occupation,
        companyOrUniversity: parsed.data.companyOrUniversity,
        preferredCity: parsed.data.preferredCity,
        journeyMode: parsed.data.journeyMode,
        isDiscoverable: parsed.data.isDiscoverable ?? true,
        showWorkplace: parsed.data.showWorkplace ?? true,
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
              <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl bg-[#1B5E42] text-base font-semibold text-white">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={fullName || "Profile"} className="h-full w-full object-cover" />
                ) : (
                  getInitials(fullName || "RM")
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-semibold text-[#141C24]">
                    {fullName || "Your Profile"}
                  </h1>
                  <Badge variant="accent">18+ Self-Confirmed</Badge>
                </div>
                <p className="text-sm text-[#4A5562]">
                  {userEmail ?? "Session active"} • {preferredCity}
                </p>
                <label className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#1B5E42] hover:underline cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  {avatarUrl ? "Change photo" : "Upload photo"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="sr-only"
                  />
                </label>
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

              <div className="space-y-2.5 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Privacy & Sharing Controls
                </p>
                <label className="flex items-start gap-2.5 text-xs text-[#4A5562] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isDiscoverable}
                    onChange={(e) => setIsDiscoverable(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D2CBC0] accent-[#1B5E42]"
                  />
                  <span>
                    <strong className="text-[#141C24]">Appear in Flatmate Discovery:</strong> Allow
                    other verified 18+ members to see my compatibility score and send introductions.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 text-xs text-[#4A5562] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showWorkplace}
                    onChange={(e) => setShowWorkplace(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D2CBC0] accent-[#1B5E42]"
                  />
                  <span>
                    <strong className="text-[#141C24]">Show workplace / university:</strong> Display
                    my organization name on my flatmate profile modal.
                  </span>
                </label>
                <p className="text-[11px] text-[#6E7885]">
                  Your email address and phone details are never shown publicly on discovery cards.
                </p>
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
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={listing.isDemo ? "warning" : "accent"}>
                          {listing.isDemo ? "Demo Listing" : "Community"}
                        </Badge>
                        <Badge
                          variant={listing.status === "active" ? "accent" : "neutral"}
                          className="capitalize"
                        >
                          {listing.status}
                        </Badge>
                      </div>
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
                    <div className="flex shrink-0 items-center gap-1">
                      <Link href={`/properties/create?edit=${listing.id}`}>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label="Edit listing"
                          className="text-[#1B5E42] hover:bg-[#EAF3EE]"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                      </Link>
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
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {blockedUserIds.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-[#141C24]">
              Blocked Members ({blockedUserIds.length})
            </h2>
            <Card>
              <CardContent className="divide-y divide-[#E6E1D8]">
                {blockedUserIds.map((id) => (
                  <div key={id} className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="text-xs font-mono text-[#4A5562]">Member ID: {id}</span>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => unblockUser(id)}
                    >
                      Unblock
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </section>
        )}
      </div>
  );
}
