"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2, ShieldCheck, Upload } from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { DemoModeBanner, ErrorBanner } from "@/components/ui/states";
import {
  ACCOMMODATION_TYPES,
  CITY_LOCALITIES,
  CLEANLINESS_OPTIONS,
  FOOD_PREFERENCE_OPTIONS,
  GUEST_PREFERENCE_OPTIONS,
  INDIAN_CITIES,
  JOURNEY_MODES,
  SLEEP_SCHEDULE_OPTIONS,
  SMOKING_OPTIONS,
  SOCIAL_LIFESTYLE_OPTIONS,
  WORK_ROUTINE_OPTIONS,
  type IndianCity,
} from "@/config/constants";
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

const STEPS = [
  { id: 1, title: "Basic Profile", subtitle: "Identity, occupation & city" },
  { id: 2, title: "Accommodation", subtitle: "Budget in INR, locality & move-in" },
  { id: 3, title: "Lifestyle", subtitle: "Daily routine & living habits" },
] as const;

export default function OnboardingPage() {
  const {
    profile,
    preferences,
    isDemoMode,
    error: dataError,
    saveProfileAndPreferences,
  } = useRoomie();

  return (
    <ProtectedGate
      title="Complete your Roomie onboarding"
      description="Sign in or start Demo Mode to configure your housing preferences and unlock personalized compatibility scores."
    >
      <OnboardingForm
        key={`${profile?.id ?? "anon"}-${profile?.updatedAt ?? ""}`}
        profile={profile}
        preferences={preferences}
        isDemoMode={isDemoMode}
        dataError={dataError}
        saveProfileAndPreferences={saveProfileAndPreferences}
      />
    </ProtectedGate>
  );
}

function OnboardingForm({
  profile,
  preferences,
  isDemoMode,
  dataError,
  saveProfileAndPreferences,
}: {
  profile: ReturnType<typeof useRoomie>["profile"];
  preferences: ReturnType<typeof useRoomie>["preferences"];
  isDemoMode: boolean;
  dataError: ReturnType<typeof useRoomie>["error"];
  saveProfileAndPreferences: ReturnType<typeof useRoomie>["saveProfileAndPreferences"];
}) {
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(profile?.fullName || "");
  const [age, setAge] = useState<string>(profile?.age ? String(profile.age) : "24");
  const [ageConfirmed18Plus, setAgeConfirmed18Plus] = useState(profile?.ageConfirmed18Plus ?? true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile?.avatarUrl ?? null);
  const [occupation, setOccupation] = useState(profile?.occupation || "");
  const [companyOrUniversity, setCompanyOrUniversity] = useState(profile?.companyOrUniversity || "");
  const [preferredCity, setPreferredCity] = useState<string>(profile?.preferredCity || "Bengaluru");
  const [journeyMode, setJourneyMode] = useState<JourneyMode>(
    profile?.journeyMode || "needs_flat_with_flatmate"
  );
  const [bio, setBio] = useState(profile?.bio || "");

  const [budgetMinInr, setBudgetMinInr] = useState<string>(
    preferences?.budgetMinInr ? String(preferences.budgetMinInr) : "12000"
  );
  const [budgetMaxInr, setBudgetMaxInr] = useState<string>(
    preferences?.budgetMaxInr ? String(preferences.budgetMaxInr) : "20000"
  );
  const [preferredLocality, setPreferredLocality] = useState(preferences?.preferredLocality || "");
  const [moveInDate, setMoveInDate] = useState(preferences?.moveInDate || "");
  const [accommodationType, setAccommodationType] = useState<AccommodationType | "">(
    preferences?.accommodationType || "private_room"
  );

  const [cleanliness, setCleanliness] = useState<CleanlinessLevel | "">(
    preferences?.cleanliness || "moderate"
  );
  const [sleepSchedule, setSleepSchedule] = useState<SleepSchedule | "">(
    preferences?.sleepSchedule || "balanced"
  );
  const [foodPreference, setFoodPreference] = useState<FoodPreference | "">(
    preferences?.foodPreference || "flexible"
  );
  const [socialLifestyle, setSocialLifestyle] = useState<SocialLifestyle | "">(
    preferences?.socialLifestyle || "balanced"
  );
  const [smokingPreference, setSmokingPreference] = useState<SmokingPreference | "">(
    preferences?.smokingPreference || "non_smoker"
  );
  const [workRoutine, setWorkRoutine] = useState<WorkRoutine | "">(
    preferences?.workRoutine || "office_hybrid"
  );
  const [guestPreference, setGuestPreference] = useState<GuestPreference | "">(
    preferences?.guestPreference || "occasional"
  );

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError("Please choose an image smaller than 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setAvatarUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const validateStepAndNext = () => {
    setError(null);
    if (step === 1) {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (!ageConfirmed18Plus) {
        setError("You must confirm you are 18 years or older to continue.");
        return;
      }
      if (age.trim()) {
        const parsedAge = Number(age);
        if (Number.isNaN(parsedAge) || parsedAge < 18) {
          setError("Roomie is strictly for adults aged 18 and above.");
          return;
        }
        if (parsedAge > 99) {
          setError("Please enter a valid age under 100.");
          return;
        }
      }
      if (occupation.trim().length < 2) {
        setError("Please enter your occupation or field of study.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      const min = budgetMinInr ? Number(budgetMinInr) : null;
      const max = budgetMaxInr ? Number(budgetMaxInr) : null;
      if (min !== null && (min < 2000 || min > 200000)) {
        setError("Minimum budget should be between ₹2,000 and ₹2,00,000.");
        return;
      }
      if (max !== null && (max < 3000 || max > 250000)) {
        setError("Maximum budget should be between ₹3,000 and ₹2,50,000.");
        return;
      }
      if (min && max && min > max) {
        setError("Minimum budget cannot exceed maximum budget.");
        return;
      }
      setStep(3);
    }
  };

  const handleFinish = async (skipOptionalLifestyle = false) => {
    setError(null);

    const payload = {
      fullName: fullName.trim(),
      age: age.trim() ? Number(age) : null,
      ageConfirmed18Plus,
      avatarUrl,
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
      cleanliness: skipOptionalLifestyle ? null : cleanliness || null,
      sleepSchedule: skipOptionalLifestyle ? null : sleepSchedule || null,
      foodPreference: skipOptionalLifestyle ? null : foodPreference || null,
      socialLifestyle: skipOptionalLifestyle ? null : socialLifestyle || null,
      smokingPreference: skipOptionalLifestyle ? null : smokingPreference || null,
      workRoutine: skipOptionalLifestyle ? null : workRoutine || null,
      guestPreference: skipOptionalLifestyle ? null : guestPreference || null,
    };

    const parsed = onboardingSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please verify your onboarding inputs.");
      return;
    }

    setSubmitting(true);
    const res = await saveProfileAndPreferences(
      {
        fullName: parsed.data.fullName,
        age: parsed.data.age ?? null,
        ageConfirmed18Plus: parsed.data.ageConfirmed18Plus,
        avatarUrl: parsed.data.avatarUrl ?? null,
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
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Unable to save onboarding details.");
      return;
    }

    router.push("/dashboard");
  };

  const localitySuggestions =
    CITY_LOCALITIES[preferredCity as IndianCity] ?? CITY_LOCALITIES.Bengaluru;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {isDemoMode && (
          <div className="mb-6">
            <DemoModeBanner contextLabel="Onboarding (Demo Mode)" />
          </div>
        )}

        {/* 18+ Eligibility Notice */}
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-[#C4DFD1] bg-[#EAF3EE]/70 p-4 text-xs text-[#1B5E42]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">18+ Adult Community Requirement</p>
            <p className="mt-0.5 text-[#1B5E42]/90">
              Roomie is designed solely for adults aged 18 and above seeking shared housing. Optional
              fields can be skipped now and updated anytime from your profile.
            </p>
          </div>
        </div>

        {/* Stepper */}
        <div className="mb-6 grid grid-cols-3 gap-3">
          {STEPS.map((item) => {
            const isCurrent = step === item.id;
            const isCompleted = step > item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id < step) setStep(item.id);
                }}
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  isCurrent
                    ? "border-[#1B5E42] bg-white shadow-xs"
                    : isCompleted
                      ? "border-[#C4DFD1] bg-[#EAF3EE]/50 cursor-pointer"
                      : "border-[#E6E1D8] bg-[#F3EFE9]/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-[#1B5E42]">
                    0{item.id}
                  </span>
                  {isCompleted && <Check className="h-4 w-4 text-[#1B5E42]" />}
                </div>
                <p className="mt-1 text-sm font-semibold text-[#141C24]">{item.title}</p>
                <p className="hidden text-xs text-[#6E7885] sm:block">{item.subtitle}</p>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-5">
            <ErrorBanner message={error} />
          </div>
        )}
        {!error && dataError && (
          <div className="mb-5">
            <ErrorBanner message={dataError} />
          </div>
        )}

        <Card>
          <CardContent className="space-y-6">
            {step === 1 && (
              <>
                <div>
                  <h1 className="text-xl font-semibold text-[#141C24]">
                    Step 1: Basic Profile
                  </h1>
                  <p className="mt-1 text-sm text-[#4A5562]">
                    Tell prospective flatmates who you are and which city you&apos;re moving to.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-4">
                  <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border border-[#D2CBC0] bg-white text-sm font-semibold text-[#1B5E42]">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="Avatar preview" className="h-full w-full object-cover" />
                    ) : (
                      <span>{fullName ? fullName.slice(0, 2).toUpperCase() : "RM"}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-[#141C24]">
                      Profile photograph <Badge variant="neutral">Optional</Badge>
                    </p>
                    <p className="mt-0.5 text-xs text-[#6E7885]">
                      JPG or PNG under 1.5 MB. Helps build trust with hosts and flatmates.
                    </p>
                    <label className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-[#D2CBC0] bg-white px-3 py-1.5 text-xs font-medium text-[#141C24] hover:bg-[#F3EFE9] cursor-pointer">
                      <Upload className="h-3.5 w-3.5" />
                      Upload photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-name">Full name</FieldLabel>
                    <Input
                      id="ob-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="ob-age" optional>
                      Age (18+)
                    </FieldLabel>
                    <Input
                      id="ob-age"
                      type="number"
                      min={18}
                      max={99}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 24"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-occ">Occupation / Study</FieldLabel>
                    <Input
                      id="ob-occ"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      placeholder="e.g. Software Engineer, M.Sc. Student"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="ob-org" optional>
                      Workplace / University
                    </FieldLabel>
                    <Input
                      id="ob-org"
                      value={companyOrUniversity}
                      onChange={(e) => setCompanyOrUniversity(e.target.value)}
                      placeholder="e.g. Jadavpur University, Manyata Tech Park"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-city">Preferred city</FieldLabel>
                    <Select
                      id="ob-city"
                      value={preferredCity}
                      onChange={(e) => setPreferredCity(e.target.value)}
                    >
                      {INDIAN_CITIES.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-journey">Your goal on Roomie</FieldLabel>
                    <Select
                      id="ob-journey"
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
                  <FieldLabel htmlFor="ob-bio" optional>
                    Short introduction
                  </FieldLabel>
                  <Textarea
                    id="ob-bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder="Share a quick note about your routine, work hours, or what kind of home feels comfortable."
                  />
                </div>

                <label className="flex items-start gap-2.5 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] p-3 text-xs text-[#4A5562] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ageConfirmed18Plus}
                    onChange={(e) => setAgeConfirmed18Plus(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[#D2CBC0] accent-[#1B5E42]"
                  />
                  <span>
                    I confirm that I am at least <strong className="text-[#141C24]">18 years old</strong>{" "}
                    and eligible to enter residential rental agreements in India.
                  </span>
                </label>

                <div className="flex justify-end">
                  <Button type="button" onClick={validateStepAndNext}>
                    Continue to Accommodation
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <div>
                  <h1 className="text-xl font-semibold text-[#141C24]">
                    Step 2: Accommodation Preferences
                  </h1>
                  <p className="mt-1 text-sm text-[#4A5562]">
                    Budget and location carry 45% combined weight in Roomie&apos;s compatibility score.
                    Leave optional fields blank if you&apos;re flexible.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-bmin" optional>
                      Min monthly budget (₹ INR)
                    </FieldLabel>
                    <Input
                      id="ob-bmin"
                      type="number"
                      min={2000}
                      step={500}
                      value={budgetMinInr}
                      onChange={(e) => setBudgetMinInr(e.target.value)}
                      placeholder="e.g. 10000"
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="ob-bmax" optional>
                      Max monthly budget (₹ INR)
                    </FieldLabel>
                    <Input
                      id="ob-bmax"
                      type="number"
                      min={3000}
                      step={500}
                      value={budgetMaxInr}
                      onChange={(e) => setBudgetMaxInr(e.target.value)}
                      placeholder="e.g. 18000"
                    />
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="ob-loc" optional>
                    Preferred locality in {preferredCity}
                  </FieldLabel>
                  <Input
                    id="ob-loc"
                    value={preferredLocality}
                    onChange={(e) => setPreferredLocality(e.target.value)}
                    placeholder={`e.g. ${localitySuggestions[0]}`}
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {localitySuggestions.map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setPreferredLocality(loc)}
                        className={`rounded-md border px-2.5 py-1 text-xs transition-colors cursor-pointer ${
                          preferredLocality === loc
                            ? "border-[#1B5E42] bg-[#EAF3EE] text-[#1B5E42]"
                            : "border-[#E6E1D8] bg-[#FAF8F5] text-[#4A5562] hover:bg-[#F3EFE9]"
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-movein" optional>
                      Target move-in date
                    </FieldLabel>
                    <Input
                      id="ob-movein"
                      type="date"
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <FieldLabel htmlFor="ob-accomm" optional>
                      Accommodation type
                    </FieldLabel>
                    <Select
                      id="ob-accomm"
                      value={accommodationType}
                      onChange={(e) =>
                        setAccommodationType(e.target.value as AccommodationType | "")
                      }
                    >
                      <option value="">Flexible / Any</option>
                      {ACCOMMODATION_TYPES.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <Button type="button" onClick={validateStepAndNext}>
                    Continue to Lifestyle
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <div>
                  <h1 className="text-xl font-semibold text-[#141C24]">
                    Step 3: Lifestyle Preferences
                  </h1>
                  <p className="mt-1 text-sm text-[#4A5562]">
                    All fields below are optional—fill what matters to you, or skip to finish now.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <FieldLabel htmlFor="ob-clean" optional>
                      Cleanliness preference
                    </FieldLabel>
                    <Select
                      id="ob-clean"
                      value={cleanliness}
                      onChange={(e) => setCleanliness(e.target.value as CleanlinessLevel | "")}
                    >
                      <option value="">Skip / Not specified</option>
                      {CLEANLINESS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-sleep" optional>
                      Sleep schedule
                    </FieldLabel>
                    <Select
                      id="ob-sleep"
                      value={sleepSchedule}
                      onChange={(e) => setSleepSchedule(e.target.value as SleepSchedule | "")}
                    >
                      <option value="">Skip / Not specified</option>
                      {SLEEP_SCHEDULE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-food" optional>
                      Food & kitchen preference
                    </FieldLabel>
                    <Select
                      id="ob-food"
                      value={foodPreference}
                      onChange={(e) => setFoodPreference(e.target.value as FoodPreference | "")}
                    >
                      <option value="">Skip / Not specified</option>
                      {FOOD_PREFERENCE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-social" optional>
                      Social lifestyle
                    </FieldLabel>
                    <Select
                      id="ob-social"
                      value={socialLifestyle}
                      onChange={(e) => setSocialLifestyle(e.target.value as SocialLifestyle | "")}
                    >
                      <option value="">Skip / Not specified</option>
                      {SOCIAL_LIFESTYLE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-smoke" optional>
                      Smoking preference
                    </FieldLabel>
                    <Select
                      id="ob-smoke"
                      value={smokingPreference}
                      onChange={(e) =>
                        setSmokingPreference(e.target.value as SmokingPreference | "")
                      }
                    >
                      <option value="">Skip / Not specified</option>
                      {SMOKING_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <FieldLabel htmlFor="ob-work" optional>
                      Work / study routine
                    </FieldLabel>
                    <Select
                      id="ob-work"
                      value={workRoutine}
                      onChange={(e) => setWorkRoutine(e.target.value as WorkRoutine | "")}
                    >
                      <option value="">Skip / Not specified</option>
                      {WORK_ROUTINE_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="ob-guests" optional>
                    Guest preference
                  </FieldLabel>
                  <Select
                    id="ob-guests"
                    value={guestPreference}
                    onChange={(e) => setGuestPreference(e.target.value as GuestPreference | "")}
                  >
                    <option value="">Skip / Not specified</option>
                    {GUEST_PREFERENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <Button type="button" variant="secondary" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={submitting}
                      onClick={() => handleFinish(true)}
                    >
                      Skip optional & finish
                    </Button>
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleFinish(false)}
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      Save & Go to Dashboard
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
  );
}
