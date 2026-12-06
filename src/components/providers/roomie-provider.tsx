"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  DEMO_CONNECTIONS,
  DEMO_CURRENT_USER_PREFERENCES,
  DEMO_CURRENT_USER_PROFILE,
  DEMO_FLATMATES,
  DEMO_PROPERTIES,
} from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ConnectionRequest,
  ConnectionStatus,
  FlatmateCandidate,
  Profile,
  Property,
  UserPreferences,
} from "@/types";

interface DemoStoredState {
  signedIn: boolean;
  email: string;
  profile: Profile;
  preferences: UserPreferences;
  properties: Property[];
  connections: ConnectionRequest[];
  savedPropertyIds: string[];
}

const DEMO_STORAGE_KEY = "roomie_demo_state_v1";

function getInitialDemoState(): DemoStoredState {
  return {
    signedIn: false,
    email: "aarav.demo@roomie.local",
    profile: DEMO_CURRENT_USER_PROFILE,
    preferences: DEMO_CURRENT_USER_PREFERENCES,
    properties: DEMO_PROPERTIES,
    connections: DEMO_CONNECTIONS,
    savedPropertyIds: ["demo-prop-1"],
  };
}

export interface RoomieContextValue {
  isLoading: boolean;
  isSupabaseEnabled: boolean;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  userEmail: string | null;
  profile: Profile | null;
  preferences: UserPreferences | null;
  flatmates: FlatmateCandidate[];
  properties: Property[];
  connections: ConnectionRequest[];
  savedPropertyIds: string[];
  error: string | null;

  enterDemoMode: (customName?: string, customEmail?: string) => void;
  loginWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signupWithSupabase: (
    email: string,
    password: string,
    fullName: string
  ) => Promise<{ ok: boolean; error?: string; needsEmailConfirmation?: boolean }>;
  logout: () => Promise<void>;

  saveProfileAndPreferences: (
    profilePatch: Partial<Profile>,
    preferencesPatch: Partial<UserPreferences>
  ) => Promise<{ ok: boolean; error?: string }>;

  createPropertyListing: (
    input: Omit<
      Property,
      "id" | "ownerId" | "ownerName" | "ownerOccupation" | "createdAt" | "status" | "isDemo"
    >
  ) => Promise<{ ok: boolean; error?: string; property?: Property }>;

  deletePropertyListing: (propertyId: string) => Promise<{ ok: boolean; error?: string }>;
  toggleSaveProperty: (propertyId: string) => Promise<void>;

  sendConnectionRequest: (input: {
    receiverId: string;
    receiverName: string;
    receiverOccupation: string;
    receiverCity: string;
    propertyId?: string | null;
    propertyTitle?: string | null;
    message: string;
    compatibilityScore: number | null;
  }) => Promise<{ ok: boolean; error?: string }>;

  respondToConnection: (
    connectionId: string,
    status: Extract<ConnectionStatus, "accepted" | "rejected">
  ) => Promise<{ ok: boolean; error?: string }>;

  refreshData: () => Promise<void>;
}

const RoomieContext = createContext<RoomieContextValue | undefined>(undefined);

export function RoomieProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [demoState, setDemoState] = useState<DemoStoredState>(getInitialDemoState);

  const [supaUserId, setSupaUserId] = useState<string | null>(null);
  const [supaEmail, setSupaEmail] = useState<string | null>(null);
  const [supaProfile, setSupaProfile] = useState<Profile | null>(null);
  const [supaPrefs, setSupaPrefs] = useState<UserPreferences | null>(null);
  const [supaProperties, setSupaProperties] = useState<Property[]>([]);
  const [supaFlatmates, setSupaFlatmates] = useState<FlatmateCandidate[]>([]);
  const [supaConnections, setSupaConnections] = useState<ConnectionRequest[]>([]);
  const [supaSavedIds, setSupaSavedIds] = useState<string[]>([]);

  const persistDemoState = useCallback((next: DemoStoredState) => {
    setDemoState(next);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues in demo mode
      }
    }
  }, []);

  const loadSupabaseData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setIsLoading(true);
    setError(null);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setSupaUserId(user?.id ?? null);
      setSupaEmail(user?.email ?? null);

      const { data: propsRows, error: propsErr } = await supabase
        .from("properties")
        .select("*, property_images(*), profiles:owner_id(full_name, occupation)")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (propsErr) throw propsErr;

      const mappedProps: Property[] = (propsRows ?? []).map((row: Record<string, unknown>) => {
        const owner = (row.profiles as Record<string, unknown> | null) ?? {};
        const imgs = Array.isArray(row.property_images) ? row.property_images : [];
        return {
          id: String(row.id),
          ownerId: String(row.owner_id),
          ownerName: String(owner.full_name ?? "Resident Member"),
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
          images: imgs.map((img: Record<string, unknown>, i: number) => ({
            id: String(img.id ?? i),
            propertyId: String(row.id),
            imageUrl: String(img.image_url),
            caption: img.caption ? String(img.caption) : undefined,
            sortOrder: Number(img.sort_order ?? i),
          })),
          isDemo: false,
          status: (row.status as Property["status"]) ?? "active",
          createdAt: String(row.created_at),
        };
      });
      setSupaProperties(mappedProps);

      if (user) {
        const [
          { data: selfProfileRow },
          { data: selfPrefsRow },
          { data: discoverProfiles },
          { data: discoverPrefs },
          { data: connRows },
          { data: savedRows },
        ] = await Promise.all([
          supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
          supabase.from("user_preferences").select("*").eq("user_id", user.id).maybeSingle(),
          supabase
            .from("profiles")
            .select("*")
            .eq("is_discoverable", true)
            .eq("onboarding_completed", true)
            .neq("id", user.id),
          supabase.from("user_preferences").select("*"),
          supabase
            .from("connection_requests")
            .select("*")
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
            .order("created_at", { ascending: false }),
          supabase.from("saved_properties").select("property_id").eq("user_id", user.id),
        ]);

        if (selfProfileRow) {
          setSupaProfile({
            id: String(selfProfileRow.id),
            fullName: String(selfProfileRow.full_name),
            age: selfProfileRow.age ?? null,
            ageConfirmed18Plus: Boolean(selfProfileRow.age_confirmed_18_plus),
            avatarUrl: selfProfileRow.avatar_url ?? null,
            occupation: String(selfProfileRow.occupation ?? ""),
            companyOrUniversity: selfProfileRow.company_or_university ?? undefined,
            preferredCity: String(selfProfileRow.preferred_city ?? "Bengaluru"),
            bio: String(selfProfileRow.bio ?? ""),
            journeyMode: selfProfileRow.journey_mode,
            isDemo: false,
            onboardingCompleted: Boolean(selfProfileRow.onboarding_completed),
            createdAt: String(selfProfileRow.created_at),
            updatedAt: String(selfProfileRow.updated_at),
          });
        } else {
          setSupaProfile({
            ...DEMO_CURRENT_USER_PROFILE,
            id: user.id,
            fullName: String(user.user_metadata?.full_name ?? "New Member"),
            occupation: "",
            bio: "",
            isDemo: false,
            onboardingCompleted: false,
          });
        }

        if (selfPrefsRow) {
          setSupaPrefs({
            userId: String(selfPrefsRow.user_id),
            budgetMinInr: selfPrefsRow.budget_min_inr ?? null,
            budgetMaxInr: selfPrefsRow.budget_max_inr ?? null,
            preferredCity: String(selfPrefsRow.preferred_city ?? "Bengaluru"),
            preferredLocality: String(selfPrefsRow.preferred_locality ?? ""),
            moveInDate: selfPrefsRow.move_in_date ?? null,
            accommodationType: selfPrefsRow.accommodation_type ?? null,
            cleanliness: selfPrefsRow.cleanliness ?? null,
            sleepSchedule: selfPrefsRow.sleep_schedule ?? null,
            foodPreference: selfPrefsRow.food_preference ?? null,
            socialLifestyle: selfPrefsRow.social_lifestyle ?? null,
            smokingPreference: selfPrefsRow.smoking_preference ?? null,
            workRoutine: selfPrefsRow.work_routine ?? null,
            guestPreference: selfPrefsRow.guest_preference ?? null,
          });
        } else {
          setSupaPrefs({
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
          });
        }

        const prefsMap = new Map(
          (discoverPrefs ?? []).map((p: Record<string, unknown>) => [String(p.user_id), p])
        );
        const profileMap = new Map(
          (discoverProfiles ?? []).map((p: Record<string, unknown>) => [String(p.id), p])
        );

        const mappedFlatmates: FlatmateCandidate[] = [];
        for (const p of (discoverProfiles ?? []) as Record<string, unknown>[]) {
          const pref = prefsMap.get(String(p.id));
          if (!pref) continue;
          mappedFlatmates.push({
            profile: {
              id: String(p.id),
              fullName: String(p.full_name),
              age: p.age ? Number(p.age) : null,
              ageConfirmed18Plus: Boolean(p.age_confirmed_18_plus),
              avatarUrl: p.avatar_url ? String(p.avatar_url) : null,
              occupation: String(p.occupation ?? ""),
              companyOrUniversity: p.company_or_university
                ? String(p.company_or_university)
                : undefined,
              preferredCity: String(p.preferred_city ?? "Bengaluru"),
              bio: String(p.bio ?? ""),
              journeyMode: p.journey_mode as Profile["journeyMode"],
              isDemo: false,
              onboardingCompleted: Boolean(p.onboarding_completed),
              createdAt: String(p.created_at),
              updatedAt: String(p.updated_at),
            },
            preferences: {
              userId: String(pref.user_id),
              budgetMinInr: pref.budget_min_inr ? Number(pref.budget_min_inr) : null,
              budgetMaxInr: pref.budget_max_inr ? Number(pref.budget_max_inr) : null,
              preferredCity: String(pref.preferred_city ?? "Bengaluru"),
              preferredLocality: String(pref.preferred_locality ?? ""),
              moveInDate: pref.move_in_date ? String(pref.move_in_date) : null,
              accommodationType: (pref.accommodation_type as UserPreferences["accommodationType"]) ?? null,
              cleanliness: (pref.cleanliness as UserPreferences["cleanliness"]) ?? null,
              sleepSchedule: (pref.sleep_schedule as UserPreferences["sleepSchedule"]) ?? null,
              foodPreference: (pref.food_preference as UserPreferences["foodPreference"]) ?? null,
              socialLifestyle: (pref.social_lifestyle as UserPreferences["socialLifestyle"]) ?? null,
              smokingPreference: (pref.smoking_preference as UserPreferences["smokingPreference"]) ?? null,
              workRoutine: (pref.work_routine as UserPreferences["workRoutine"]) ?? null,
              guestPreference: (pref.guest_preference as UserPreferences["guestPreference"]) ?? null,
            },
            lifestyleHighlights: [],
          });
        }
        setSupaFlatmates(mappedFlatmates);

        const mappedConns: ConnectionRequest[] = (connRows ?? []).map(
          (row: Record<string, unknown>) => {
            const sender = profileMap.get(String(row.sender_id)) ?? selfProfileRow;
            const receiver = profileMap.get(String(row.receiver_id)) ?? selfProfileRow;
            return {
              id: String(row.id),
              senderId: String(row.sender_id),
              receiverId: String(row.receiver_id),
              senderName: String(sender?.full_name ?? "Member"),
              senderOccupation: String(sender?.occupation ?? ""),
              senderCity: String(sender?.preferred_city ?? ""),
              senderAvatarUrl: sender?.avatar_url ? String(sender.avatar_url) : null,
              receiverName: String(receiver?.full_name ?? "Member"),
              receiverOccupation: String(receiver?.occupation ?? ""),
              receiverCity: String(receiver?.preferred_city ?? ""),
              receiverAvatarUrl: receiver?.avatar_url ? String(receiver.avatar_url) : null,
              propertyId: row.property_id ? String(row.property_id) : null,
              propertyTitle: null,
              message: String(row.message),
              compatibilityScore:
                row.compatibility_score !== null ? Number(row.compatibility_score) : null,
              status: row.status as ConnectionStatus,
              createdAt: String(row.created_at),
              updatedAt: String(row.updated_at),
            };
          }
        );
        setSupaConnections(mappedConns);
        setSupaSavedIds(
          (savedRows ?? []).map((r: Record<string, unknown>) => String(r.property_id))
        );
      } else {
        setSupaProfile(null);
        setSupaPrefs(null);
        setSupaFlatmates([]);
        setSupaConnections([]);
        setSupaSavedIds([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load Supabase data.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabaseEnabled) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        if (typeof window !== "undefined") {
          try {
            const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as DemoStoredState;
              setDemoState({
                ...getInitialDemoState(),
                ...parsed,
              });
            }
          } catch {
            // Use initial demo state
          }
        }
        setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const initId = window.setTimeout(() => {
      void loadSupabaseData();
    }, 0);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return () => window.clearTimeout(initId);
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      void loadSupabaseData();
    });
    return () => {
      window.clearTimeout(initId);
      sub.subscription.unsubscribe();
    };
  }, [supabaseEnabled, loadSupabaseData]);

  const enterDemoMode = useCallback(
    (customName?: string, customEmail?: string) => {
      const next: DemoStoredState = {
        ...demoState,
        signedIn: true,
        email: customEmail?.trim() || demoState.email,
        profile: {
          ...demoState.profile,
          fullName: customName?.trim() || demoState.profile.fullName,
          isDemo: true,
        },
      };
      persistDemoState(next);
    },
    [demoState, persistDemoState]
  );

  const loginWithSupabase = useCallback(
    async (email: string, password: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          error:
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY or use Demo Mode.",
        };
      }
      const { error: authErr } = await supabase.auth.signInWithPassword({ email, password });
      if (authErr) return { ok: false, error: authErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [loadSupabaseData]
  );

  const signupWithSupabase = useCallback(
    async (email: string, password: string, fullName: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          error:
            "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY or use Demo Mode.",
        };
      }
      const { data, error: signErr } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      });
      if (signErr) return { ok: false, error: signErr.message };
      if (data.user && !data.session) {
        return { ok: true, needsEmailConfirmation: true };
      }
      await loadSupabaseData();
      return { ok: true };
    },
    [loadSupabaseData]
  );

  const logout = useCallback(async () => {
    if (supabaseEnabled) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) await supabase.auth.signOut();
      await loadSupabaseData();
      return;
    }
    persistDemoState({ ...demoState, signedIn: false });
  }, [supabaseEnabled, loadSupabaseData, persistDemoState, demoState]);

  const saveProfileAndPreferences = useCallback(
    async (profilePatch: Partial<Profile>, preferencesPatch: Partial<UserPreferences>) => {
      if (!supabaseEnabled) {
        const nextProfile: Profile = {
          ...demoState.profile,
          ...profilePatch,
          updatedAt: new Date().toISOString(),
        };
        const nextPrefs: UserPreferences = {
          ...demoState.preferences,
          ...preferencesPatch,
          preferredCity:
            preferencesPatch.preferredCity ?? nextProfile.preferredCity ?? demoState.preferences.preferredCity,
        };
        persistDemoState({
          ...demoState,
          signedIn: true,
          profile: nextProfile,
          preferences: nextPrefs,
        });
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Please sign in before saving your profile." };
      }

      const nextProfile: Profile = {
        ...(supaProfile ?? DEMO_CURRENT_USER_PROFILE),
        ...profilePatch,
        id: supaUserId,
      };
      const nextPrefs: UserPreferences = {
        ...(supaPrefs ?? DEMO_CURRENT_USER_PREFERENCES),
        ...preferencesPatch,
        userId: supaUserId,
      };

      const { error: pErr } = await supabase.from("profiles").upsert({
        id: supaUserId,
        full_name: nextProfile.fullName,
        age: nextProfile.age,
        age_confirmed_18_plus: nextProfile.ageConfirmed18Plus,
        avatar_url: nextProfile.avatarUrl,
        occupation: nextProfile.occupation,
        company_or_university: nextProfile.companyOrUniversity ?? null,
        preferred_city: nextProfile.preferredCity,
        bio: nextProfile.bio,
        journey_mode: nextProfile.journeyMode,
        onboarding_completed: nextProfile.onboardingCompleted,
      });

      if (pErr) return { ok: false, error: pErr.message };

      const { error: prefErr } = await supabase.from("user_preferences").upsert({
        user_id: supaUserId,
        budget_min_inr: nextPrefs.budgetMinInr,
        budget_max_inr: nextPrefs.budgetMaxInr,
        preferred_city: nextPrefs.preferredCity,
        preferred_locality: nextPrefs.preferredLocality,
        move_in_date: nextPrefs.moveInDate,
        accommodation_type: nextPrefs.accommodationType,
        cleanliness: nextPrefs.cleanliness,
        sleep_schedule: nextPrefs.sleepSchedule,
        food_preference: nextPrefs.foodPreference,
        social_lifestyle: nextPrefs.socialLifestyle,
        smoking_preference: nextPrefs.smokingPreference,
        work_routine: nextPrefs.workRoutine,
        guest_preference: nextPrefs.guestPreference,
      });

      if (prefErr) return { ok: false, error: prefErr.message };

      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, supaProfile, supaPrefs, loadSupabaseData]
  );

  const createPropertyListing = useCallback(
    async (
      input: Omit<
        Property,
        "id" | "ownerId" | "ownerName" | "ownerOccupation" | "createdAt" | "status" | "isDemo"
      >
    ) => {
      if (!supabaseEnabled) {
        const created: Property = {
          ...input,
          id: `demo-prop-${Date.now()}`,
          ownerId: demoState.profile.id,
          ownerName: demoState.profile.fullName,
          ownerOccupation: demoState.profile.occupation || "Roomie Member",
          isDemo: true,
          status: "active",
          createdAt: new Date().toISOString(),
        };
        persistDemoState({
          ...demoState,
          properties: [created, ...demoState.properties],
        });
        return { ok: true, property: created };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Sign in to publish a property listing." };
      }

      const { data: inserted, error: insertErr } = await supabase
        .from("properties")
        .insert({
          owner_id: supaUserId,
          title: input.title,
          description: input.description,
          city: input.city,
          locality: input.locality,
          monthly_rent_inr: input.monthlyRentInr,
          security_deposit_inr: input.securityDepositInr,
          available_rooms: input.availableRooms,
          total_bedrooms: input.totalBedrooms,
          current_occupants: input.currentOccupants,
          occupancy_summary: input.occupancySummary,
          accommodation_type: input.accommodationType,
          furnishing: input.furnishing,
          amenities: input.amenities,
          house_rules: input.houseRules,
          available_from: input.availableFrom,
          status: "active",
        })
        .select("*")
        .single();

      if (insertErr || !inserted) {
        return { ok: false, error: insertErr?.message ?? "Failed to create property." };
      }

      if (input.images.length > 0) {
        await supabase.from("property_images").insert(
          input.images.map((img, idx) => ({
            property_id: inserted.id,
            image_url: img.imageUrl,
            caption: img.caption ?? null,
            sort_order: idx,
          }))
        );
      }

      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, loadSupabaseData]
  );

  const deletePropertyListing = useCallback(
    async (propertyId: string) => {
      if (!supabaseEnabled) {
        persistDemoState({
          ...demoState,
          properties: demoState.properties.filter((p) => p.id !== propertyId),
        });
        return { ok: true };
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) return { ok: false, error: "Authentication required." };
      const { error: delErr } = await supabase
        .from("properties")
        .delete()
        .eq("id", propertyId)
        .eq("owner_id", supaUserId);
      if (delErr) return { ok: false, error: delErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, loadSupabaseData]
  );

  const toggleSaveProperty = useCallback(
    async (propertyId: string) => {
      if (!supabaseEnabled) {
        const exists = demoState.savedPropertyIds.includes(propertyId);
        const nextIds = exists
          ? demoState.savedPropertyIds.filter((id) => id !== propertyId)
          : [...demoState.savedPropertyIds, propertyId];
        persistDemoState({ ...demoState, savedPropertyIds: nextIds });
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) return;
      if (supaSavedIds.includes(propertyId)) {
        await supabase
          .from("saved_properties")
          .delete()
          .eq("user_id", supaUserId)
          .eq("property_id", propertyId);
      } else {
        await supabase.from("saved_properties").insert({
          user_id: supaUserId,
          property_id: propertyId,
        });
      }
      await loadSupabaseData();
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, supaSavedIds, loadSupabaseData]
  );

  const sendConnectionRequest = useCallback(
    async (input: {
      receiverId: string;
      receiverName: string;
      receiverOccupation: string;
      receiverCity: string;
      propertyId?: string | null;
      propertyTitle?: string | null;
      message: string;
      compatibilityScore: number | null;
    }) => {
      if (!supabaseEnabled) {
        const newConn: ConnectionRequest = {
          id: `demo-conn-${Date.now()}`,
          senderId: demoState.profile.id,
          receiverId: input.receiverId,
          senderName: demoState.profile.fullName,
          senderOccupation: demoState.profile.occupation,
          senderCity: demoState.profile.preferredCity,
          senderAvatarUrl: demoState.profile.avatarUrl,
          receiverName: input.receiverName,
          receiverOccupation: input.receiverOccupation,
          receiverCity: input.receiverCity,
          receiverAvatarUrl: null,
          propertyId: input.propertyId ?? null,
          propertyTitle: input.propertyTitle ?? null,
          message: input.message,
          compatibilityScore: input.compatibilityScore,
          status: "pending",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        persistDemoState({
          ...demoState,
          connections: [newConn, ...demoState.connections],
        });
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Sign in to send a connection request." };
      }
      const { error: connErr } = await supabase.from("connection_requests").insert({
        sender_id: supaUserId,
        receiver_id: input.receiverId,
        property_id: input.propertyId ?? null,
        message: input.message,
        compatibility_score: input.compatibilityScore,
        status: "pending",
      });
      if (connErr) return { ok: false, error: connErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, loadSupabaseData]
  );

  const respondToConnection = useCallback(
    async (connectionId: string, status: Extract<ConnectionStatus, "accepted" | "rejected">) => {
      if (!supabaseEnabled) {
        persistDemoState({
          ...demoState,
          connections: demoState.connections.map((c) =>
            c.id === connectionId ? { ...c, status, updatedAt: new Date().toISOString() } : c
          ),
        });
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { error: updErr } = await supabase
        .from("connection_requests")
        .update({ status })
        .eq("id", connectionId)
        .eq("receiver_id", supaUserId);

      if (updErr) return { ok: false, error: updErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState, persistDemoState, supaUserId, loadSupabaseData]
  );

  const value = useMemo<RoomieContextValue>(() => {
    const isDemoMode = !supabaseEnabled;
    return {
      isLoading,
      isSupabaseEnabled: supabaseEnabled,
      isDemoMode,
      isAuthenticated: supabaseEnabled ? Boolean(supaUserId) : demoState.signedIn,
      userEmail: supabaseEnabled ? supaEmail : demoState.signedIn ? demoState.email : null,
      profile: supabaseEnabled ? supaProfile : demoState.profile,
      preferences: supabaseEnabled ? supaPrefs : demoState.preferences,
      flatmates: supabaseEnabled ? supaFlatmates : DEMO_FLATMATES,
      properties: supabaseEnabled ? supaProperties : demoState.properties,
      connections: supabaseEnabled ? supaConnections : demoState.connections,
      savedPropertyIds: supabaseEnabled ? supaSavedIds : demoState.savedPropertyIds,
      error,
      enterDemoMode,
      loginWithSupabase,
      signupWithSupabase,
      logout,
      saveProfileAndPreferences,
      createPropertyListing,
      deletePropertyListing,
      toggleSaveProperty,
      sendConnectionRequest,
      respondToConnection,
      refreshData: loadSupabaseData,
    };
  }, [
    isLoading,
    supabaseEnabled,
    supaUserId,
    supaEmail,
    supaProfile,
    supaPrefs,
    supaFlatmates,
    supaProperties,
    supaConnections,
    supaSavedIds,
    demoState,
    error,
    enterDemoMode,
    loginWithSupabase,
    signupWithSupabase,
    logout,
    saveProfileAndPreferences,
    createPropertyListing,
    deletePropertyListing,
    toggleSaveProperty,
    sendConnectionRequest,
    respondToConnection,
    loadSupabaseData,
  ]);

  return <RoomieContext.Provider value={value}>{children}</RoomieContext.Provider>;
}

export function useRoomie() {
  const ctx = useContext(RoomieContext);
  if (!ctx) throw new Error("useRoomie must be used inside RoomieProvider");
  return ctx;
}
