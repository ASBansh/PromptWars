import { NextResponse } from "next/server";
import { assistantQuerySchema } from "@/lib/validations/schemas";
import { runRoomieAssistant } from "@/lib/ai/gemini";
import {
  DEMO_CURRENT_USER_PREFERENCES,
  DEMO_FLATMATES,
  DEMO_PROPERTIES,
} from "@/lib/demo-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { FlatmateCandidate, Property, UserPreferences } from "@/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = assistantQuerySchema.safeParse({ prompt: body?.prompt });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid search query." },
        { status: 400 }
      );
    }

    let properties: Property[] = [];
    let flatmates: FlatmateCandidate[] = [];
    let currentUserPrefs: UserPreferences = DEMO_CURRENT_USER_PREFERENCES;

    // When Supabase is configured, strictly query live database records server-side
    // (never fall back to demo records or client-supplied overrides).
    if (isSupabaseConfigured()) {
      const supabase = await getSupabaseServerClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        const [{ data: dbProps }, { data: dbProfiles }] = await Promise.all([
          supabase
            .from("properties")
            .select("*, property_images(*), profiles:owner_id(full_name, occupation)")
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(60),
          supabase
            .from("profiles")
            .select("*")
            .eq("is_discoverable", true)
            .eq("age_confirmed_18_plus", true)
            .eq("onboarding_completed", true)
            .limit(60),
        ]);

        let blockedSet = new Set<string>();
        if (user) {
          const { data: blockRows, error: blkErr } = await supabase
            .from("user_blocks")
            .select("blocked_id")
            .eq("blocker_id", user.id);
          if (!blkErr && blockRows) {
            blockedSet = new Set(blockRows.map((b: Record<string, unknown>) => String(b.blocked_id)));
          }
        }

        if (dbProps && dbProps.length > 0) {
          properties = dbProps
            .filter((row: Record<string, unknown>) => !blockedSet.has(String(row.owner_id)))
            .map((row: Record<string, unknown>) => {
              const owner = (row.profiles as Record<string, unknown> | null) ?? {};
              const images = Array.isArray(row.property_images)
                ? row.property_images
                : [];
              return {
                id: String(row.id),
                ownerId: String(row.owner_id),
                ownerName: String(owner.full_name ?? "Resident Host"),
                ownerOccupation: String(owner.occupation ?? "Member"),
                title: String(row.title),
                description: String(row.description),
                city: String(row.city),
                locality: String(row.locality),
                monthlyRentInr: Number(row.monthly_rent_inr),
                securityDepositInr: Number(row.security_deposit_inr ?? 0),
                availableRooms: Number(row.available_rooms ?? 1),
                totalBedrooms: Number(row.total_bedrooms ?? 2),
                currentOccupants: Number(row.current_occupants ?? 1),
                occupancySummary: String(row.occupancy_summary ?? ""),
                accommodationType: row.accommodation_type as Property["accommodationType"],
                furnishing: row.furnishing as Property["furnishing"],
                amenities: Array.isArray(row.amenities) ? (row.amenities as string[]) : [],
                houseRules: Array.isArray(row.house_rules) ? (row.house_rules as string[]) : [],
                availableFrom: String(row.available_from),
                images: images
                  .map((img: Record<string, unknown>, idx: number) => ({
                    id: String(img.id ?? idx),
                    propertyId: String(row.id),
                    imageUrl: String(img.image_url),
                    caption: img.caption ? String(img.caption) : undefined,
                    sortOrder: Number(img.sort_order ?? idx),
                  }))
                  .sort((a, b) => a.sortOrder - b.sortOrder),
                isDemo: false,
                status: (row.status as Property["status"]) ?? "active",
                createdAt: String(row.created_at),
              };
            });
        }

        const profileIds = Array.from(
          new Set([
            ...(dbProfiles ?? []).map((p: Record<string, unknown>) => String(p.id)),
            ...(user ? [user.id] : []),
          ])
        );

        const { data: dbPrefs } =
          profileIds.length > 0
            ? await supabase.from("user_preferences").select("*").in("user_id", profileIds)
            : { data: [] as Record<string, unknown>[] };

        const prefsByUser = new Map(
          (dbPrefs ?? []).map((p: Record<string, unknown>) => [String(p.user_id), p])
        );

        if (dbProfiles && dbProfiles.length > 0) {
          for (const prof of dbProfiles as Record<string, unknown>[]) {
            const profId = String(prof.id);
            if (user && profId === user.id) continue;
            if (blockedSet.has(profId)) continue;
            const pref = prefsByUser.get(profId);
            if (!pref) continue;
            flatmates.push({
              profile: {
                id: profId,
                fullName: String(prof.full_name),
                age: prof.age ? Number(prof.age) : null,
                ageConfirmed18Plus: Boolean(prof.age_confirmed_18_plus),
                avatarUrl: prof.avatar_url ? String(prof.avatar_url) : null,
                occupation: String(prof.occupation ?? ""),
                companyOrUniversity: prof.company_or_university
                  ? String(prof.company_or_university)
                  : undefined,
                preferredCity: String(prof.preferred_city ?? "Bengaluru"),
                bio: String(prof.bio ?? ""),
                journeyMode: prof.journey_mode as FlatmateCandidate["profile"]["journeyMode"],
                isDiscoverable: Boolean(prof.is_discoverable ?? true),
                showWorkplace: Boolean(prof.show_workplace ?? true),
                isDemo: false,
                onboardingCompleted: Boolean(prof.onboarding_completed),
                createdAt: String(prof.created_at),
                updatedAt: String(prof.updated_at),
              },
              preferences: {
                userId: String(pref.user_id),
                budgetMinInr: pref.budget_min_inr ? Number(pref.budget_min_inr) : null,
                budgetMaxInr: pref.budget_max_inr ? Number(pref.budget_max_inr) : null,
                preferredCity: String(pref.preferred_city ?? prof.preferred_city ?? "Bengaluru"),
                preferredLocality: String(pref.preferred_locality ?? ""),
                moveInDate: pref.move_in_date ? String(pref.move_in_date) : null,
                accommodationType:
                  (pref.accommodation_type as UserPreferences["accommodationType"]) ?? null,
                cleanliness: (pref.cleanliness as UserPreferences["cleanliness"]) ?? null,
                sleepSchedule: (pref.sleep_schedule as UserPreferences["sleepSchedule"]) ?? null,
                foodPreference: (pref.food_preference as UserPreferences["foodPreference"]) ?? null,
                socialLifestyle:
                  (pref.social_lifestyle as UserPreferences["socialLifestyle"]) ?? null,
                smokingPreference:
                  (pref.smoking_preference as UserPreferences["smokingPreference"]) ?? null,
                workRoutine: (pref.work_routine as UserPreferences["workRoutine"]) ?? null,
                guestPreference:
                  (pref.guest_preference as UserPreferences["guestPreference"]) ?? null,
              },
              lifestyleHighlights: [],
            });
          }
        }

        if (user) {
          const selfPref = prefsByUser.get(user.id);
          if (selfPref) {
            currentUserPrefs = {
              userId: user.id,
              budgetMinInr: selfPref.budget_min_inr ? Number(selfPref.budget_min_inr) : null,
              budgetMaxInr: selfPref.budget_max_inr ? Number(selfPref.budget_max_inr) : null,
              preferredCity: String(selfPref.preferred_city ?? "Bengaluru"),
              preferredLocality: String(selfPref.preferred_locality ?? ""),
              moveInDate: selfPref.move_in_date ? String(selfPref.move_in_date) : null,
              accommodationType:
                (selfPref.accommodation_type as UserPreferences["accommodationType"]) ?? null,
              cleanliness: (selfPref.cleanliness as UserPreferences["cleanliness"]) ?? null,
              sleepSchedule: (selfPref.sleep_schedule as UserPreferences["sleepSchedule"]) ?? null,
              foodPreference:
                (selfPref.food_preference as UserPreferences["foodPreference"]) ?? null,
              socialLifestyle:
                (selfPref.social_lifestyle as UserPreferences["socialLifestyle"]) ?? null,
              smokingPreference:
                (selfPref.smoking_preference as UserPreferences["smokingPreference"]) ?? null,
              workRoutine: (selfPref.work_routine as UserPreferences["workRoutine"]) ?? null,
              guestPreference:
                (selfPref.guest_preference as UserPreferences["guestPreference"]) ?? null,
            };
          } else {
            currentUserPrefs = {
              userId: user.id,
              budgetMinInr: null,
              budgetMaxInr: null,
              preferredCity: "Bengaluru",
              preferredLocality: "",
              moveInDate: null,
              accommodationType: null,
              cleanliness: null,
              sleepSchedule: null,
              foodPreference: null,
              socialLifestyle: null,
              smokingPreference: null,
              workRoutine: null,
              guestPreference: null,
            };
          }
        }
      }
    } else {
      properties = Array.isArray(body?.clientProperties)
        ? body.clientProperties
        : DEMO_PROPERTIES;
      flatmates = Array.isArray(body?.clientFlatmates)
        ? body.clientFlatmates
        : DEMO_FLATMATES;
      currentUserPrefs = body?.clientPreferences ?? DEMO_CURRENT_USER_PREFERENCES;
    }

    const result = await runRoomieAssistant(
      parsed.data.prompt,
      properties,
      flatmates,
      currentUserPrefs
    );

    return NextResponse.json(result);
  } catch (error) {
    console.error("Assistant API error:", error);
    return NextResponse.json(
      { error: "Unable to process assistant request right now." },
      { status: 500 }
    );
  }
}
