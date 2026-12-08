import { describe, expect, it } from "vitest";
import {
  calculateProfileCompletionPercent,
  mergeDemoProfileAndPreferences,
} from "@/lib/profile-state";
import {
  DEMO_CURRENT_USER_PREFERENCES,
  DEMO_CURRENT_USER_PROFILE,
} from "@/lib/demo-data";

describe("profile state helpers", () => {
  it("calculates completion from hydrated profile and accommodation preferences", () => {
    expect(
      calculateProfileCompletionPercent(
        DEMO_CURRENT_USER_PROFILE,
        DEMO_CURRENT_USER_PREFERENCES
      )
    ).toBe(100);
    expect(calculateProfileCompletionPercent(null, DEMO_CURRENT_USER_PREFERENCES)).toBe(0);
    expect(calculateProfileCompletionPercent(DEMO_CURRENT_USER_PROFILE, null)).toBe(0);
  });

  it("continues merging saved profile and preferences in demo mode", () => {
    const result = mergeDemoProfileAndPreferences(
      DEMO_CURRENT_USER_PROFILE,
      DEMO_CURRENT_USER_PREFERENCES,
      { fullName: "Updated Demo Member" },
      { accommodationType: "shared_room" }
    );

    expect(result.profile.fullName).toBe("Updated Demo Member");
    expect(result.preferences.accommodationType).toBe("shared_room");
    expect(result.preferences.preferredCity).toBe(DEMO_CURRENT_USER_PREFERENCES.preferredCity);
  });
});
