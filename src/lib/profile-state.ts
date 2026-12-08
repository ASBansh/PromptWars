import type { Profile, UserPreferences } from "@/types";

export function calculateProfileCompletionPercent(
  profile: Profile | null,
  preferences: UserPreferences | null
): number {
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
}

export function mergeDemoProfileAndPreferences(
  profile: Profile,
  preferences: UserPreferences,
  profilePatch: Partial<Profile>,
  preferencesPatch: Partial<UserPreferences>
): { profile: Profile; preferences: UserPreferences } {
  const nextProfile: Profile = {
    ...profile,
    ...profilePatch,
    updatedAt: new Date().toISOString(),
  };
  const nextPreferences: UserPreferences = {
    ...preferences,
    ...preferencesPatch,
    preferredCity:
      preferencesPatch.preferredCity ??
      nextProfile.preferredCity ??
      preferences.preferredCity,
  };
  return { profile: nextProfile, preferences: nextPreferences };
}
