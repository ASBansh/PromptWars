export const MINIMUM_ELIGIBLE_AGE = 18;

export const INDIAN_CITIES = [
  "Bengaluru",
  "Mumbai",
  "Pune",
  "Delhi NCR",
  "Hyderabad",
  "Kolkata",
  "Chennai",
] as const;

export type IndianCity = (typeof INDIAN_CITIES)[number];

export const CITY_LOCALITIES: Record<IndianCity, string[]> = {
  Bengaluru: ["Indiranagar", "Koramangala", "HSR Layout", "Whitefield", "Jayanagar", "Bellandur"],
  Mumbai: ["Bandra West", "Andheri West", "Powai", "Lower Parel", "Dadar", "Malad West"],
  Pune: ["Kothrud", "Viman Nagar", "Baner", "Koregaon Park", "Wakad", "Hinjewadi"],
  "Delhi NCR": ["Hauz Khas", "Saket", "DLF Phase 4 (Gurugram)", "Sector 62 (Noida)", "Malviya Nagar", "Vasant Kunj"],
  Hyderabad: ["Gachibowli", "Madhapur", "Jubilee Hills", "Kondapur", "Banjara Hills", "Hitec City"],
  Kolkata: ["Salt Lake", "New Town", "Ballygunge", "Jadavpur", "Park Street", "Behala"],
  Chennai: ["Adyar", "Velachery", "Anna Nagar", "T. Nagar", "OMR Thoraipakkam", "Nungambakkam"],
};

export const JOURNEY_MODES = [
  {
    id: "has_flat_needs_flatmate",
    title: "I have a flat, need a flatmate",
    shortTitle: "Have a flat",
    description:
      "Publish an available room in your home and connect with compatible flatmates.",
    href: "/properties/create",
  },
  {
    id: "needs_flat_with_flatmate",
    title: "I need a flat with an existing flatmate",
    shortTitle: "Need a room",
    description:
      "Browse rooms in occupied flats and evaluate compatibility with current residents.",
    href: "/properties",
  },
  {
    id: "find_flat_together",
    title: "Let's find a flat together",
    shortTitle: "Team up",
    description:
      "Match with compatible people sharing your budget and city first, then house-hunt together.",
    href: "/flatmates",
  },
] as const;

export const ACCOMMODATION_TYPES = [
  { value: "private_room", label: "Private room in shared flat" },
  { value: "shared_room", label: "Shared room (twin occupancy)" },
  { value: "entire_flat_buddy_up", label: "Buddy-up for a 2/3 BHK" },
  { value: "studio_pg", label: "Managed studio / co-living" },
] as const;

export const FURNISHING_OPTIONS = [
  { value: "fully_furnished", label: "Fully Furnished" },
  { value: "semi_furnished", label: "Semi Furnished" },
  { value: "unfurnished", label: "Unfurnished" },
] as const;

export const CLEANLINESS_OPTIONS = [
  { value: "structured", label: "Structured & tidy daily" },
  { value: "moderate", label: "Clean & balanced weekly" },
  { value: "relaxed", label: "Relaxed & flexible" },
] as const;

export const SLEEP_SCHEDULE_OPTIONS = [
  { value: "early_bird", label: "Early bird (10 PM – 6 AM)" },
  { value: "balanced", label: "Balanced (11:30 PM – 7:30 AM)" },
  { value: "night_owl", label: "Night owl (1 AM+)" },
] as const;

export const FOOD_PREFERENCE_OPTIONS = [
  { value: "vegetarian", label: "Vegetarian" },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "non_vegetarian", label: "Non-vegetarian" },
  { value: "flexible", label: "No preference / flexible" },
] as const;

export const SOCIAL_LIFESTYLE_OPTIONS = [
  { value: "quiet", label: "Quiet & independent" },
  { value: "balanced", label: "Friendly, occasional catch-ups" },
  { value: "social", label: "Social & community-oriented" },
] as const;

export const SMOKING_OPTIONS = [
  { value: "non_smoker", label: "Non-smoker (smoke-free home)" },
  { value: "outside_only", label: "Balcony / outdoors only" },
  { value: "smoker_ok", label: "Comfortable with smoking" },
] as const;

export const WORK_ROUTINE_OPTIONS = [
  { value: "office_hybrid", label: "Office / hybrid" },
  { value: "remote_wfh", label: "Work from home" },
  { value: "student", label: "Student / research" },
  { value: "shift_flexible", label: "Shift / variable hours" },
] as const;

export const GUEST_PREFERENCE_OPTIONS = [
  { value: "rarely", label: "Minimal guests, prior heads-up" },
  { value: "occasional", label: "Occasional daytime / weekend guests" },
  { value: "frequent_ok", label: "Guests welcome anytime" },
] as const;

export const COMMON_AMENITIES = [
  "High-speed Wi-Fi",
  "AC",
  "Washing Machine",
  "Modular Kitchen",
  "Power Backup",
  "24/7 Security",
  "Lift",
  "Covered Parking",
  "RO Water Purifier",
  "Balcony",
  "Attached Washroom",
  "Housekeeping Included",
] as const;

export const COMMON_HOUSE_RULES = [
  "No smoking indoors",
  "Overnight guests with prior notice",
  "Quiet hours after 11 PM",
  "Shared utility bills split equally",
  "Vegetarian kitchen preferred",
  "No pets",
  "Pets welcome",
] as const;

export const DEFAULT_CITY_IMAGES: Record<string, string> = {
  Bengaluru: "/images/properties/flat-bengaluru.svg",
  Mumbai: "/images/properties/flat-mumbai.svg",
  Pune: "/images/properties/flat-pune.svg",
  "Delhi NCR": "/images/properties/flat-delhi.svg",
  Hyderabad: "/images/properties/flat-hyderabad.svg",
  Kolkata: "/images/properties/flat-kolkata.svg",
  Chennai: "/images/properties/flat-chennai.svg",
};

export const REPORT_REASONS = [
  { value: "spam_or_broker", label: "Unwanted broker / spam / commercial solicitation" },
  { value: "misleading_listing", label: "Misleading rent, photos, or listing details" },
  { value: "harassment", label: "Harassment or disrespectful messages" },
  { value: "unsafe_or_underage", label: "Safety concern or suspected underage user (<18)" },
  { value: "other", label: "Other safety or trust concern" },
] as const;
