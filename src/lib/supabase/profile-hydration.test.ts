import { describe, expect, it, vi } from "vitest";
import {
  hydrateCurrentUserBeforeProperties,
  saveProfileAndPreferences,
  type CurrentUserProfileRows,
  type ReadSingleRow,
} from "@/lib/supabase/profile-hydration";

function createReader(
  profileResult: { data: Record<string, unknown> | null; error: { message: string } | null },
  preferencesResult: {
    data: Record<string, unknown> | null;
    error: { message: string } | null;
  },
): [ReadSingleRow, ReadSingleRow] {
  return [
    () => Promise.resolve(profileResult),
    () => Promise.resolve(preferencesResult),
  ];
}

describe("saveProfileAndPreferences", () => {
  it("calls the state update callback only after both upserts succeed", async () => {
    const calls: string[] = [];
    const upsertProfile = vi.fn(async () => {
      calls.push("profile");
      return { error: null };
    });
    const upsertPreferences = vi.fn(async () => {
      calls.push("preferences");
      return { error: null };
    });
    const onSaved = vi.fn(() => calls.push("state"));

    const result = await saveProfileAndPreferences(
      upsertProfile,
      upsertPreferences,
      onSaved
    );

    expect(result).toEqual({ ok: true });
    expect(calls).toEqual(["profile", "preferences", "state"]);
    expect(onSaved).toHaveBeenCalledOnce();
  });
});

describe("hydrateCurrentUserBeforeProperties", () => {
  it("hydrates successful profile and preference reads before a properties failure", async () => {
    const profile = { id: "user-1", full_name: "Test Member" };
    const preferences = {
      user_id: "user-1",
      accommodation_type: "private_room",
      budget_max_inr: 20000,
    };
    const hydrated: CurrentUserProfileRows[] = [];
    const loadProperties = vi.fn().mockRejectedValue(new Error("Property query failed"));

    await expect(
      hydrateCurrentUserBeforeProperties(
        ...createReader(
          { data: profile, error: null },
          { data: preferences, error: null }
        ),
        (rows) => hydrated.push(rows),
        loadProperties
      )
    ).rejects.toThrow("Property query failed");

    expect(hydrated).toEqual([{ profile, preferences }]);
    expect(loadProperties).toHaveBeenCalledOnce();
  });

  it("reports profile read failures and does not continue with properties", async () => {
    const loadProperties = vi.fn();

    await expect(
      hydrateCurrentUserBeforeProperties(
        ...createReader(
          { data: null, error: { message: "profile read denied" } },
          { data: null, error: null }
        ),
        vi.fn(),
        loadProperties
      )
    ).rejects.toThrow("Unable to load your profile: profile read denied");

    expect(loadProperties).not.toHaveBeenCalled();
  });

  it("reports accommodation preference read failures instead of using empty preferences", async () => {
    const loadProperties = vi.fn();

    await expect(
      hydrateCurrentUserBeforeProperties(
        ...createReader(
          { data: { id: "user-1" }, error: null },
          { data: null, error: { message: "preferences read denied" } }
        ),
        vi.fn(),
        loadProperties
      )
    ).rejects.toThrow(
      "Unable to load your accommodation preferences: preferences read denied"
    );

    expect(loadProperties).not.toHaveBeenCalled();
  });
});
