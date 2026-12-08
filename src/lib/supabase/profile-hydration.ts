type SingleRowResult = {
  data: Record<string, unknown> | null;
  error: { message: string } | null;
};

export interface CurrentUserProfileRows {
  profile: Record<string, unknown> | null;
  preferences: Record<string, unknown> | null;
}

export type ReadSingleRow = () => Promise<SingleRowResult>;

export interface ProfilePreferencesWriteResult {
  error: { message: string } | null;
}

export async function saveProfileAndPreferences(
  upsertProfile: () => Promise<ProfilePreferencesWriteResult>,
  upsertPreferences: () => Promise<ProfilePreferencesWriteResult>,
  onSaved: () => void
): Promise<{ ok: boolean; error?: string }> {
  const profileResult = await upsertProfile();
  if (profileResult.error) return { ok: false, error: profileResult.error.message };

  const preferencesResult = await upsertPreferences();
  if (preferencesResult.error) {
    return { ok: false, error: preferencesResult.error.message };
  }

  onSaved();
  return { ok: true };
}

export async function hydrateCurrentUserBeforeProperties(
  readProfile: ReadSingleRow,
  readPreferences: ReadSingleRow,
  onHydrated: (rows: CurrentUserProfileRows) => void,
  loadProperties: () => Promise<void>
): Promise<void> {
  const [profileResult, preferencesResult] = await Promise.all([
    readProfile(),
    readPreferences(),
  ]);

  if (profileResult.error) {
    throw new Error(`Unable to load your profile: ${profileResult.error.message}`);
  }
  if (preferencesResult.error) {
    throw new Error(
      `Unable to load your accommodation preferences: ${preferencesResult.error.message}`
    );
  }

  onHydrated({
    profile: profileResult.data,
    preferences: preferencesResult.data,
  });
  await loadProperties();
}
