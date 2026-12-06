import { describe, expect, it } from "vitest";
import {
  createPropertySchema,
  onboardingSchema,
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
});
