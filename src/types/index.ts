export type JourneyMode =
  | "has_flat_needs_flatmate"
  | "needs_flat_with_flatmate"
  | "find_flat_together";

export type AccommodationType =
  | "private_room"
  | "shared_room"
  | "entire_flat_buddy_up"
  | "studio_pg";

export type FurnishingStatus =
  | "fully_furnished"
  | "semi_furnished"
  | "unfurnished";

export type CleanlinessLevel = "structured" | "moderate" | "relaxed";
export type SleepSchedule = "early_bird" | "balanced" | "night_owl";
export type FoodPreference = "vegetarian" | "eggetarian" | "non_vegetarian" | "flexible";
export type SocialLifestyle = "quiet" | "balanced" | "social";
export type SmokingPreference = "non_smoker" | "outside_only" | "smoker_ok";
export type WorkRoutine = "office_hybrid" | "remote_wfh" | "student" | "shift_flexible";
export type GuestPreference = "rarely" | "occasional" | "frequent_ok";

export interface Profile {
  id: string;
  fullName: string;
  age: number | null;
  ageConfirmed18Plus: boolean;
  avatarUrl: string | null;
  occupation: string;
  companyOrUniversity?: string;
  preferredCity: string;
  bio: string;
  journeyMode: JourneyMode;
  isDiscoverable?: boolean;
  showWorkplace?: boolean;
  isDemo?: boolean;
  onboardingCompleted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserPreferences {
  userId: string;
  budgetMinInr: number | null;
  budgetMaxInr: number | null;
  preferredCity: string;
  preferredLocality: string;
  moveInDate: string | null;
  accommodationType: AccommodationType | null;
  cleanliness: CleanlinessLevel | null;
  sleepSchedule: SleepSchedule | null;
  foodPreference: FoodPreference | null;
  socialLifestyle: SocialLifestyle | null;
  smokingPreference: SmokingPreference | null;
  workRoutine: WorkRoutine | null;
  guestPreference: GuestPreference | null;
}

export interface FlatmateCandidate {
  profile: Profile;
  preferences: UserPreferences;
  lifestyleHighlights: string[];
}

export interface PropertyImage {
  id: string;
  propertyId: string;
  imageUrl: string;
  caption?: string;
  sortOrder: number;
}

export interface Property {
  id: string;
  ownerId: string;
  ownerName: string;
  ownerOccupation: string;
  title: string;
  description: string;
  city: string;
  locality: string;
  addressLine?: string;
  monthlyRentInr: number;
  securityDepositInr: number;
  availableRooms: number;
  totalBedrooms: number;
  currentOccupants: number;
  occupancySummary: string;
  accommodationType: AccommodationType;
  furnishing: FurnishingStatus;
  amenities: string[];
  houseRules: string[];
  availableFrom: string;
  images: PropertyImage[];
  isDemo?: boolean;
  status: "active" | "paused" | "filled";
  createdAt: string;
  updatedAt?: string;
}

export type ConnectionStatus = "pending" | "accepted" | "rejected";

export interface ConnectionRequest {
  id: string;
  senderId: string;
  receiverId: string;
  senderName: string;
  senderOccupation: string;
  senderCity: string;
  senderAvatarUrl: string | null;
  receiverName: string;
  receiverOccupation: string;
  receiverCity: string;
  receiverAvatarUrl: string | null;
  propertyId?: string | null;
  propertyTitle?: string | null;
  message: string;
  compatibilityScore: number | null;
  status: ConnectionStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SavedProperty {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: string;
}

export interface CompatibilityDimension {
  key: "budget" | "location" | "lifestyle" | "cleanliness_routine" | "accommodation";
  label: string;
  weight: number;
  score: number; // 0 to 100
  weightedContribution: number;
  knownFields: number;
  totalFields: number;
  summary: string;
}

export interface CompatibilityResult {
  score: number; // 0 to 100 integer
  confidence: "high" | "medium" | "low";
  disclaimer: string;
  summary: string;
  dimensions: CompatibilityDimension[];
  sharedPreferences: string[];
  potentialDifferences: string[];
  missingFactors: string[];
}

export interface DirectMessage {
  id: string;
  connectionId: string;
  senderId: string;
  body: string;
  createdAt: string;
  readAt: string | null;
}

export type ReportReason =
  | "spam_or_broker"
  | "misleading_listing"
  | "harassment"
  | "unsafe_or_underage"
  | "other";

export interface UserReport {
  id: string;
  reporterId: string;
  reportedUserId: string | null;
  propertyId: string | null;
  reason: ReportReason;
  details: string;
  createdAt: string;
}

export interface AssistantSearchFilters {
  city?: string;
  locality?: string;
  maxBudgetInr?: number;
  minBudgetInr?: number;
  furnishing?: FurnishingStatus;
  accommodationType?: AccommodationType;
  lifestyleKeywords?: string[];
  occupationKeyword?: string;
  moveInTiming?: string;
  intent?: "properties" | "flatmates" | "both";
}

export interface AssistantRecommendationResponse {
  mode: "gemini" | "fallback";
  setupMessage?: string;
  assistantSummary: string;
  extractedFilters: AssistantSearchFilters;
  matchedProperties: Array<{
    property: Property;
    matchReasons: string[];
  }>;
  matchedFlatmates: Array<{
    candidate: FlatmateCandidate;
    compatibility: CompatibilityResult;
    matchReasons: string[];
  }>;
}
