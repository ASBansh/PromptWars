import { describe, expect, it } from "vitest";
import {
  assistantSearchFiltersSchema,
  createPropertySchema,
  messageSchema,
  onboardingSchema,
  reportSchema,
  signupSchema,
} from "@/lib/validations/schemas";

describe("Roomie validation schemas", () => {
  it("enforces 18+ confirmation on signup", () => {
    const invalid = signupSchema.safeParse({
      fullName: "Riya Sen",
      email: "riya@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      confirm18Plus: false,
    });
    expect(invalid.success).toBe(false);

    const valid = signupSchema.safeParse({
      fullName: "Riya Sen",
      email: "riya@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      confirm18Plus: true,
    });
    expect(valid.success).toBe(true);
  });

  it("rejects onboarding when min budget exceeds max budget or age < 18", () => {
    const under18 = onboardingSchema.safeParse({
      fullName: "Test User",
      age: 17,
      ageConfirmed18Plus: true,
      occupation: "Student",
      preferredCity: "Kolkata",
      journeyMode: "find_flat_together",
    });
    expect(under18.success).toBe(false);

    const badBudget = onboardingSchema.safeParse({
      fullName: "Test User",
      age: 22,
      ageConfirmed18Plus: true,
      occupation: "Student",
      preferredCity: "Kolkata",
      journeyMode: "find_flat_together",
      budgetMinInr: 25000,
      budgetMaxInr: 15000,
    });
    expect(badBudget.success).toBe(false);
  });

  it("rejects property creation when available rooms exceed total bedrooms", () => {
    const res = createPropertySchema.safeParse({
      title: "Spacious room in Koramangala",
      description: "Clean sunlit bedroom in a peaceful residential lane near 4th Block.",
      city: "Bengaluru",
      locality: "Koramangala",
      monthlyRentInr: 16000,
      securityDepositInr: 40000,
      availableRooms: 4,
      totalBedrooms: 3,
      currentOccupants: 1,
      occupancySummary: "1 resident",
      accommodationType: "private_room",
      furnishing: "fully_furnished",
      amenities: ["High-speed Wi-Fi"],
      houseRules: ["No smoking indoors"],
      availableFrom: "2027-01-01",
    });
    expect(res.success).toBe(false);
  });

  it("validates direct message body and safety reports", () => {
    expect(messageSchema.safeParse({ connectionId: "conn-1", body: "   " }).success).toBe(false);
    expect(
      messageSchema.safeParse({ connectionId: "conn-1", body: "Saturday 11 AM works!" }).success
    ).toBe(true);

    expect(
      reportSchema.safeParse({
        reportedUserId: "user-2",
        reason: "spam_or_broker",
        details: "Too short",
      }).success
    ).toBe(false);

    expect(
      reportSchema.safeParse({
        reportedUserId: "user-2",
        reason: "spam_or_broker",
        details: "Account is asking for broker commission fees outside the platform.",
      }).success
    ).toBe(true);
  });
  it("validates AI-generated accommodation search filters", () => {
    // Accepts valid search filters
    expect(
      assistantSearchFiltersSchema.safeParse({
        city: "Kolkata",
        maxBudgetInr: 20000,
        minBudgetInr: 10000,
        furnishing: "fully_furnished",
        accommodationType: "private_room",
        lifestyleKeywords: ["student", "non-smoker"],
        intent: "both",
      }).success
    ).toBe(true);

    // Rejects invalid furnishing values
    expect(
      assistantSearchFiltersSchema.safeParse({
        furnishing: "luxury_furnished",
      }).success
    ).toBe(false);

    // Rejects negative budgets
    expect(
      assistantSearchFiltersSchema.safeParse({
        maxBudgetInr: -5000,
      }).success
    ).toBe(false);

    // Rejects minimum budget greater than maximum budget
    expect(
      assistantSearchFiltersSchema.safeParse({
        minBudgetInr: 30000,
        maxBudgetInr: 15000,
      }).success
    ).toBe(false);

    // Accepts an empty filter object
    expect(
      assistantSearchFiltersSchema.safeParse({}).success
    ).toBe(true);
  });

  it("accepts minimum and maximum supported budget boundaries", () => {
    const base = {
      fullName: "Boundary User",
      age: 22,
      ageConfirmed18Plus: true,
      occupation: "Professional",
      preferredCity: "Bengaluru",
      journeyMode: "find_flat_together" as const,
    };

    expect(onboardingSchema.safeParse({
      ...base,
      budgetMinInr: 2000,
      budgetMaxInr: 3000,
    }).success).toBe(true);
    expect(onboardingSchema.safeParse({
      ...base,
      budgetMinInr: 200000,
      budgetMaxInr: 250000,
    }).success).toBe(true);
  });

  it("accepts one-sided onboarding budget ranges", () => {
    const base = {
      fullName: "Range User",
      age: 25,
      ageConfirmed18Plus: true,
      occupation: "Professional",
      preferredCity: "Mumbai",
      journeyMode: "needs_flat_with_flatmate" as const,
    };

    expect(onboardingSchema.safeParse({
      ...base,
      budgetMinInr: 12000,
      budgetMaxInr: null,
    }).success).toBe(true);
    expect(onboardingSchema.safeParse({
      ...base,
      budgetMinInr: null,
      budgetMaxInr: 18000,
    }).success).toBe(true);
  });

  it("rejects invalid and past move-in dates", () => {
    const base = {
      fullName: "Date User",
      age: 24,
      ageConfirmed18Plus: true,
      occupation: "Professional",
      preferredCity: "Pune",
      journeyMode: "find_flat_together" as const,
    };
    const today = new Date();
    const todayDate = [
      today.getUTCFullYear(),
      String(today.getUTCMonth() + 1).padStart(2, "0"),
      String(today.getUTCDate()).padStart(2, "0"),
    ].join("-");

    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: undefined,
    }).success).toBe(true);
    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: null,
    }).success).toBe(true);
    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: todayDate,
    }).success).toBe(true);
    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: "not-a-date",
    }).success).toBe(false);
    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: "2027-02-30",
    }).success).toBe(false);
    expect(onboardingSchema.safeParse({
      ...base,
      moveInDate: "2000-01-01",
    }).success).toBe(false);
  });

  it("enforces property rent boundaries and rejects past availability dates", () => {
    const base = {
      title: "Spacious room near the metro",
      description: "Clean sunlit bedroom in a residential neighborhood near the metro.",
      city: "Bengaluru",
      locality: "Indiranagar",
      securityDepositInr: 40000,
      availableRooms: 1,
      totalBedrooms: 2,
      currentOccupants: 1,
      occupancySummary: "1 resident",
      accommodationType: "private_room" as const,
      furnishing: "fully_furnished" as const,
      amenities: ["High-speed Wi-Fi"],
      houseRules: ["No smoking indoors"],
    };

    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 2000,
      availableFrom: "2099-01-01",
    }).success).toBe(true);
    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 250000,
      availableFrom: "2099-01-01",
    }).success).toBe(true);
    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 1999,
      availableFrom: "2099-01-01",
    }).success).toBe(false);
    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 250001,
      availableFrom: "2099-01-01",
    }).success).toBe(false);
    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 16000,
      availableFrom: "2027-02-30",
    }).success).toBe(false);
    expect(createPropertySchema.safeParse({
      ...base,
      monthlyRentInr: 16000,
      availableFrom: "2000-01-01",
    }).success).toBe(false);
  });
});
