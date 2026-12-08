import { z } from "zod";
import { MINIMUM_ELIGIBLE_AGE } from "@/config/constants";

function isValidFutureDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return false;

  const now = new Date();
  const today = [
    now.getUTCFullYear(),
    String(now.getUTCMonth() + 1).padStart(2, "0"),
    String(now.getUTCDate()).padStart(2, "0"),
  ].join("-");
  return value >= today;
}

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2, "Please enter your full name."),
    email: z.string().trim().email("Please enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Za-z]/, "Include at least one letter.")
      .regex(/[0-9]/, "Include at least one number."),
    confirmPassword: z.string(),
    confirm18Plus: z.boolean().refine((v) => v === true, {
      message: "You must confirm that you are 18 years or older to use Roomie.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const onboardingSchema = z
  .object({
    fullName: z.string().trim().min(2, "Full name is required (at least 2 characters)."),
    age: z
      .number({ error: "Enter a valid age." })
      .int()
      .min(MINIMUM_ELIGIBLE_AGE, `Roomie is strictly for adults aged ${MINIMUM_ELIGIBLE_AGE}+.`)
      .max(99, "Please enter a valid age.")
      .nullable()
      .optional(),
    ageConfirmed18Plus: z.boolean().refine((val) => val === true, {
      message: "Please confirm you are 18 years or older.",
    }),
    avatarUrl: z.string().trim().optional().nullable(),
    occupation: z.string().trim().min(2, "Occupation or course of study is required."),
    companyOrUniversity: z.string().trim().optional(),
    preferredCity: z.string().trim().min(2, "Select your preferred city."),
    journeyMode: z.enum([
      "has_flat_needs_flatmate",
      "needs_flat_with_flatmate",
      "find_flat_together",
    ]),
    isDiscoverable: z.boolean().optional(),
    showWorkplace: z.boolean().optional(),
    bio: z.string().trim().max(400, "Keep your bio under 400 characters.").optional(),

    budgetMinInr: z.number().int().min(2000, "Minimum budget must be at least ₹2,000.").max(200000).nullable().optional(),
    budgetMaxInr: z.number().int().min(3000, "Maximum budget must be at least ₹3,000.").max(250000).nullable().optional(),
    preferredLocality: z.string().trim().optional(),
    moveInDate: z
      .string()
      .trim()
      .refine(isValidFutureDate, "Move-in date must be valid and cannot be in the past.")
      .optional()
      .nullable(),
    accommodationType: z
      .enum(["private_room", "shared_room", "entire_flat_buddy_up", "studio_pg"])
      .nullable()
      .optional(),

    cleanliness: z.enum(["structured", "moderate", "relaxed"]).nullable().optional(),
    sleepSchedule: z.enum(["early_bird", "balanced", "night_owl"]).nullable().optional(),
    foodPreference: z
      .enum(["vegetarian", "eggetarian", "non_vegetarian", "flexible"])
      .nullable()
      .optional(),
    socialLifestyle: z.enum(["quiet", "balanced", "social"]).nullable().optional(),
    smokingPreference: z
      .enum(["non_smoker", "outside_only", "smoker_ok"])
      .nullable()
      .optional(),
    workRoutine: z
      .enum(["office_hybrid", "remote_wfh", "student", "shift_flexible"])
      .nullable()
      .optional(),
    guestPreference: z.enum(["rarely", "occasional", "frequent_ok"]).nullable().optional(),
  })
  .refine(
    (data) => {
      if (data.budgetMinInr && data.budgetMaxInr) {
        return data.budgetMinInr <= data.budgetMaxInr;
      }
      return true;
    },
    {
      message: "Minimum budget cannot exceed maximum budget.",
      path: ["budgetMaxInr"],
    }
  );

export const createPropertySchema = z
  .object({
    title: z.string().trim().min(8, "Title must be at least 8 characters.").max(110),
    description: z
      .string()
      .trim()
      .min(25, "Provide a helpful description (at least 25 characters).")
      .max(1500),
    city: z.string().trim().min(2, "City is required."),
    locality: z.string().trim().min(2, "Locality is required."),
    monthlyRentInr: z
      .number({ error: "Enter monthly rent in INR." })
      .int()
      .min(2000, "Monthly rent must be at least ₹2,000.")
      .max(250000, "Monthly rent seems unusually high."),
    securityDepositInr: z
      .number({ error: "Enter security deposit in INR." })
      .int()
      .min(0, "Security deposit cannot be negative.")
      .max(1000000),
    availableRooms: z.number().int().min(1, "At least 1 room must be available.").max(6),
    totalBedrooms: z.number().int().min(1).max(8),
    currentOccupants: z.number().int().min(0).max(10),
    occupancySummary: z.string().trim().min(5, "Add brief occupancy details.").max(160),
    accommodationType: z.enum([
      "private_room",
      "shared_room",
      "entire_flat_buddy_up",
      "studio_pg",
    ]),
    furnishing: z.enum(["fully_furnished", "semi_furnished", "unfurnished"]),
    amenities: z.array(z.string()).min(1, "Select at least one amenity."),
    houseRules: z.array(z.string()),
    availableFrom: z
      .string()
      .trim()
      .refine(isValidFutureDate, "Availability date must be valid and cannot be in the past."),
    imageUrls: z.array(z.string()).optional(),
  })
  .refine((data) => data.availableRooms <= data.totalBedrooms, {
    message: "Available rooms cannot exceed total bedrooms.",
    path: ["availableRooms"],
  });

export const connectionRequestSchema = z.object({
  receiverId: z.string().trim().min(1),
  propertyId: z.string().trim().optional().nullable(),
  message: z
    .string()
    .trim()
    .min(10, "Write a brief introduction (at least 10 characters).")
    .max(500),
});

export const assistantQuerySchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(4, "Describe what you are looking for (at least 4 characters).")
    .max(800, "Keep your query under 800 characters."),
});

export const updatePropertyStatusSchema = z.enum(["active", "paused", "filled"]);

export const messageSchema = z.object({
  connectionId: z.string().trim().min(1),
  body: z
    .string()
    .trim()
    .min(1, "Please enter a message.")
    .max(1000, "Keep each message under 1,000 characters."),
});

export const reportSchema = z.object({
  reportedUserId: z.string().trim().optional().nullable(),
  propertyId: z.string().trim().optional().nullable(),
  reason: z.enum([
    "spam_or_broker",
    "misleading_listing",
    "harassment",
    "unsafe_or_underage",
    "other",
  ]),
  details: z
    .string()
    .trim()
    .min(10, "Please describe the issue briefly (at least 10 characters).")
    .max(600, "Keep report details under 600 characters."),
});
export const assistantSearchFiltersSchema = z.object({
  city: z.string().trim().min(1).max(100).optional(),
  locality: z.string().trim().min(1).max(100).optional(),

  maxBudgetInr: z.number().int().positive().max(10_000_000).optional(),
  minBudgetInr: z.number().int().positive().max(10_000_000).optional(),

  furnishing: z
    .enum(["fully_furnished", "semi_furnished", "unfurnished"])
    .optional(),

  accommodationType: z
    .enum([
      "private_room",
      "shared_room",
      "entire_flat_buddy_up",
      "studio_pg",
    ])
    .optional(),

  lifestyleKeywords: z.array(z.string().trim().min(1).max(50)).max(20).optional(),
  occupationKeyword: z.string().trim().min(1).max(80).optional(),
  moveInTiming: z.string().trim().min(1).max(100).optional(),

  intent: z.enum(["properties", "flatmates", "both"]).optional(),
}).refine(
  (filters) =>
    filters.minBudgetInr === undefined ||
    filters.maxBudgetInr === undefined ||
    filters.minBudgetInr <= filters.maxBudgetInr,
  {
    message: "Minimum budget cannot exceed maximum budget.",
    path: ["minBudgetInr"],
  }
);