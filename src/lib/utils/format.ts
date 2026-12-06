import {
  ACCOMMODATION_TYPES,
  CLEANLINESS_OPTIONS,
  FOOD_PREFERENCE_OPTIONS,
  FURNISHING_OPTIONS,
  GUEST_PREFERENCE_OPTIONS,
  SLEEP_SCHEDULE_OPTIONS,
  SMOKING_OPTIONS,
  SOCIAL_LIFESTYLE_OPTIONS,
  WORK_ROUTINE_OPTIONS,
} from "@/config/constants";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatInr(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return "Not specified";
  }
  return inrFormatter.format(amount);
}

export function formatBudgetRange(min: number | null, max: number | null): string {
  if (min !== null && max !== null) {
    if (min === max) return `${formatInr(min)}/mo`;
    return `${formatInr(min)} – ${formatInr(max)}/mo`;
  }
  if (max !== null) return `Up to ${formatInr(max)}/mo`;
  if (min !== null) return `From ${formatInr(min)}/mo`;
  return "Flexible budget";
}

export function formatDateShort(dateStr: string | null | undefined): string {
  if (!dateStr) return "Flexible";
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatMessageTimestamp(dateStr: string): string {
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function lookupLabel(
  options: readonly { value: string; label: string }[],
  value: string | null | undefined
): string {
  if (!value) return "Not set";
  return options.find((item) => item.value === value)?.label ?? value;
}

export const formatAccommodationType = (v: string | null | undefined) =>
  lookupLabel(ACCOMMODATION_TYPES, v);

export const formatFurnishing = (v: string | null | undefined) =>
  lookupLabel(FURNISHING_OPTIONS, v);

export const formatCleanliness = (v: string | null | undefined) =>
  lookupLabel(CLEANLINESS_OPTIONS, v);

export const formatSleepSchedule = (v: string | null | undefined) =>
  lookupLabel(SLEEP_SCHEDULE_OPTIONS, v);

export const formatFoodPreference = (v: string | null | undefined) =>
  lookupLabel(FOOD_PREFERENCE_OPTIONS, v);

export const formatSocialLifestyle = (v: string | null | undefined) =>
  lookupLabel(SOCIAL_LIFESTYLE_OPTIONS, v);

export const formatSmoking = (v: string | null | undefined) =>
  lookupLabel(SMOKING_OPTIONS, v);

export const formatWorkRoutine = (v: string | null | undefined) =>
  lookupLabel(WORK_ROUTINE_OPTIONS, v);

export const formatGuestPreference = (v: string | null | undefined) =>
  lookupLabel(GUEST_PREFERENCE_OPTIONS, v);

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "RM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
