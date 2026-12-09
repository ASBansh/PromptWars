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
  DEMO_MESSAGES,
  DEMO_PROPERTIES,
} from "@/lib/demo-data";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { mergeDemoProfileAndPreferences } from "@/lib/profile-state";
import {
  hydrateCurrentUserBeforeProperties,
  saveProfileAndPreferences as saveSupabaseProfileAndPreferences,
  type ReadSingleRow,
} from "@/lib/supabase/profile-hydration";
import type {
  ConnectionRequest,
  ConnectionStatus,
  DirectMessage,
  FlatmateCandidate,
  Profile,
  Property,
  ReportReason,
  UserPreferences,
  UserReport,
} from "@/types";

interface DemoStoredState {
  signedIn: boolean;
  email: string;
  profile: Profile;
  preferences: UserPreferences;
  properties: Property[];
  connections: ConnectionRequest[];
  savedPropertyIds: string[];
  messages: DirectMessage[];
  blockedUserIds: string[];
  reports: UserReport[];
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
    messages: DEMO_MESSAGES,
    blockedUserIds: [],
    reports: [],
  };
}

function createEmptyUserProfile(userId: string, fullName: string): Profile {
  const now = new Date().toISOString();
  return {
    id: userId,
    fullName,
    age: null,
    ageConfirmed18Plus: false,
    avatarUrl: null,
    occupation: "",
    companyOrUniversity: undefined,
    preferredCity: "Bengaluru",
    bio: "",
    journeyMode: "needs_flat_with_flatmate",
    isDiscoverable: true,
    showWorkplace: true,
    isDemo: false,
    onboardingCompleted: false,
    createdAt: now,
    updatedAt: now,
  };
}

function createEmptyPreferences(userId: string): UserPreferences {
  return {
    userId,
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

function mapPropertyRow(row: Record<string, unknown>): Property {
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
    images: imgs
      .map((img: Record<string, unknown>, i: number) => ({
        id: String(img.id ?? i),
        propertyId: String(row.id),
        imageUrl: String(img.image_url),
        caption: img.caption ? String(img.caption) : undefined,
        sortOrder: Number(img.sort_order ?? i),
      }))
      .sort((a, b) => a.sortOrder - b.sortOrder),
    isDemo: false,
    status: (row.status as Property["status"]) ?? "active",
    createdAt: String(row.created_at),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function mapProfileRow(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    age: row.age !== null && row.age !== undefined ? Number(row.age) : null,
    ageConfirmed18Plus: Boolean(row.age_confirmed_18_plus),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : null,
    occupation: String(row.occupation ?? ""),
    companyOrUniversity: row.company_or_university ? String(row.company_or_university) : undefined,
    preferredCity: String(row.preferred_city ?? "Bengaluru"),
    bio: String(row.bio ?? ""),
    journeyMode: row.journey_mode as Profile["journeyMode"],
    isDiscoverable: row.is_discoverable !== undefined ? Boolean(row.is_discoverable) : true,
    showWorkplace: row.show_workplace !== undefined ? Boolean(row.show_workplace) : true,
    isDemo: false,
    onboardingCompleted: Boolean(row.onboarding_completed),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPreferencesRow(row: Record<string, unknown>): UserPreferences {
  return {
    userId: String(row.user_id),
    budgetMinInr: row.budget_min_inr !== null && row.budget_min_inr !== undefined ? Number(row.budget_min_inr) : null,
    budgetMaxInr: row.budget_max_inr !== null && row.budget_max_inr !== undefined ? Number(row.budget_max_inr) : null,
    preferredCity: String(row.preferred_city ?? "Bengaluru"),
    preferredLocality: String(row.preferred_locality ?? ""),
    moveInDate: row.move_in_date ? String(row.move_in_date) : null,
    accommodationType: (row.accommodation_type as UserPreferences["accommodationType"]) ?? null,
    cleanliness: (row.cleanliness as UserPreferences["cleanliness"]) ?? null,
    sleepSchedule: (row.sleep_schedule as UserPreferences["sleepSchedule"]) ?? null,
    foodPreference: (row.food_preference as UserPreferences["foodPreference"]) ?? null,
    socialLifestyle: (row.social_lifestyle as UserPreferences["socialLifestyle"]) ?? null,
    smokingPreference: (row.smoking_preference as UserPreferences["smokingPreference"]) ?? null,
    workRoutine: (row.work_routine as UserPreferences["workRoutine"]) ?? null,
    guestPreference: (row.guest_preference as UserPreferences["guestPreference"]) ?? null,
  };
}

export type PropertyCreateInput = Omit<
  Property,
  "id" | "ownerId" | "ownerName" | "ownerOccupation" | "createdAt" | "updatedAt" | "status" | "isDemo"
>;

export type PropertyUpdateInput = Partial<PropertyCreateInput> & {
  status?: Property["status"];
};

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
  messages: DirectMessage[];
  blockedUserIds: string[];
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
    input: PropertyCreateInput
  ) => Promise<{ ok: boolean; error?: string; property?: Property }>;

  updatePropertyListing: (
    propertyId: string,
    patch: PropertyUpdateInput
  ) => Promise<{ ok: boolean; error?: string }>;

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

  cancelConnectionRequest: (connectionId: string) => Promise<{ ok: boolean; error?: string }>;

  sendMessage: (
    connectionId: string,
    body: string
  ) => Promise<{ ok: boolean; error?: string }>;

  markConversationRead: (connectionId: string) => Promise<void>;

  blockUser: (targetUserId: string) => Promise<{ ok: boolean; error?: string }>;
  unblockUser: (targetUserId: string) => Promise<{ ok: boolean; error?: string }>;
  submitReport: (input: {
    reportedUserId?: string | null;
    propertyId?: string | null;
    reason: ReportReason;
    details: string;
  }) => Promise<{ ok: boolean; error?: string }>;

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
  const [supaMessages, setSupaMessages] = useState<DirectMessage[]>([]);
  const [supaBlockedIds, setSupaBlockedIds] = useState<string[]>([]);

  const updateDemoState = useCallback(
    (updater: (prev: DemoStoredState) => DemoStoredState) => {
      setDemoState((prev) => {
        const next = updater(prev);
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore localStorage quota issues in demo mode
          }
        }
        return next;
      });
    },
    []
  );

  const loadSupabaseData = useCallback(async (skipCurrentUserHydration = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        throw new Error(
          "Supabase is enabled but the browser client is unavailable. Check the production build configuration."
        );
      }

      const {
        data: { user },
        error: authErr,
      } = await supabase.auth.getUser();
      if (authErr) throw authErr;

      setSupaUserId(user?.id ?? null);
      setSupaEmail(user?.email ?? null);

      const loadProperties = async () => {
        const propsQuery = user
          ? supabase
              .from("properties")
              .select("*, property_images(*), profiles:owner_id(full_name, occupation)")
              .or(`status.eq.active,owner_id.eq.${user.id}`)
              .order("created_at", { ascending: false })
          : supabase
              .from("properties")
              .select("*, property_images(*), profiles:owner_id(full_name, occupation)")
              .eq("status", "active")
              .order("created_at", { ascending: false });

        const { data: propsRows, error: propsErr } = await propsQuery;
        if (propsErr) throw propsErr;

        setSupaProperties(
          (propsRows ?? []).map((row) => mapPropertyRow(row as Record<string, unknown>))
        );
      };

      if (user) {
        if (skipCurrentUserHydration) {
          await loadProperties();
        } else {
          await hydrateCurrentUserBeforeProperties(
            async (): ReturnType<ReadSingleRow> => {
              const result = await supabase
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .maybeSingle();
              return {
                data: result.data as Record<string, unknown> | null,
                error: result.error,
              };
            },
            async (): ReturnType<ReadSingleRow> => {
              const result = await supabase
                .from("user_preferences")
                .select("*")
                .eq("user_id", user.id)
                .maybeSingle();
              return {
                data: result.data as Record<string, unknown> | null,
                error: result.error,
              };
            },
            ({ profile: selfProfileRow, preferences: selfPrefsRow }) => {
              const resolvedSelfProfile = selfProfileRow
                ? mapProfileRow(selfProfileRow)
                : createEmptyUserProfile(
                    user.id,
                    String(user.user_metadata?.full_name ?? "New Member")
                  );
              setSupaProfile(resolvedSelfProfile);
              setSupaPrefs(
                selfPrefsRow
                  ? mapPreferencesRow(selfPrefsRow)
                  : createEmptyPreferences(user.id)
              );
            },
            loadProperties
          );
        }

        const [
          { data: discoverProfiles, error: discoverProfilesErr },
          { data: discoverPrefs, error: discoverPrefsErr },
          { data: connRows, error: connRowsErr },
          { data: savedRows, error: savedRowsErr },
          { data: blockRows, error: blockRowsErr },
        ] = await Promise.all([
          supabase
            .from("profiles")
            .select("*")
            .eq("is_discoverable", true)
            .eq("age_confirmed_18_plus", true)
            .eq("onboarding_completed", true)
            .neq("id", user.id),
          supabase.from("user_preferences").select("*"),
          supabase
            .from("connection_requests")
            .select("*")
            .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
            .order("created_at", { ascending: false }),
          supabase.from("saved_properties").select("property_id").eq("user_id", user.id),
          supabase.from("user_blocks").select("blocked_id").eq("blocker_id", user.id),
        ]);

        if (discoverProfilesErr) {
          throw new Error(`Unable to load flatmate profiles: ${discoverProfilesErr.message}`);
        }
        if (discoverPrefsErr) {
          throw new Error(`Unable to load flatmate preferences: ${discoverPrefsErr.message}`);
        }
        if (connRowsErr) {
          throw new Error(`Unable to load connection requests: ${connRowsErr.message}`);
        }
        if (savedRowsErr) {
          throw new Error(`Unable to load saved listings: ${savedRowsErr.message}`);
        }
        if (blockRowsErr) {
          throw new Error(`Unable to load blocked members: ${blockRowsErr.message}`);
        }

        const prefsMap = new Map(
          (discoverPrefs ?? []).map((p: Record<string, unknown>) => [String(p.user_id), p])
        );

        const mappedFlatmates: FlatmateCandidate[] = [];
        for (const p of (discoverProfiles ?? []) as Record<string, unknown>[]) {
          const mappedProfile = mapProfileRow(p);
          const prefRow = prefsMap.get(mappedProfile.id);
          const mappedPref = prefRow
            ? mapPreferencesRow(prefRow)
            : createEmptyPreferences(mappedProfile.id);
          mappedFlatmates.push({
            profile: mappedProfile,
            preferences: mappedPref,
            lifestyleHighlights: [],
          });
        }
        setSupaFlatmates(mappedFlatmates);

        // Resolve participant profiles & property titles cleanly for connections
        const typedConns = (connRows ?? []) as Record<string, unknown>[];
        const participantIds = Array.from(
          new Set(
            typedConns.flatMap((r) => [String(r.sender_id), String(r.receiver_id)])
          )
        );
        const connPropertyIds = Array.from(
          new Set(
            typedConns
              .map((r) => (r.property_id ? String(r.property_id) : null))
              .filter((id): id is string => Boolean(id))
          )
        );

        const [
          { data: participantRows, error: participantRowsErr },
          { data: connPropRows, error: connPropRowsErr },
        ] = await Promise.all([
          participantIds.length > 0
            ? supabase.from("profiles").select("*").in("id", participantIds)
            : Promise.resolve({ data: [] as Record<string, unknown>[], error: null }),
          connPropertyIds.length > 0
            ? supabase.from("properties").select("id, title").in("id", connPropertyIds)
            : Promise.resolve({ data: [] as Record<string, unknown>[], error: null }),
        ]);

        if (participantRowsErr) {
          throw new Error(`Unable to load connection participant profiles: ${participantRowsErr.message}`);
        }
        if (connPropRowsErr) {
          throw new Error(`Unable to load connection property details: ${connPropRowsErr.message}`);
        }

        const participantMap = new Map(
          (participantRows ?? []).map((p: Record<string, unknown>) => [String(p.id), p])
        );
        const connPropMap = new Map(
          (connPropRows ?? []).map((p: Record<string, unknown>) => [
            String(p.id),
            String(p.title),
          ])
        );

        const mappedConns: ConnectionRequest[] = typedConns.map((row) => {
          const senderId = String(row.sender_id);
          const receiverId = String(row.receiver_id);
          const sender = participantMap.get(senderId);
          const receiver = participantMap.get(receiverId);
          const propId = row.property_id ? String(row.property_id) : null;
          return {
            id: String(row.id),
            senderId,
            receiverId,
            senderName: String(sender?.full_name ?? "Roomie Member"),
            senderOccupation: String(sender?.occupation ?? ""),
            senderCity: String(sender?.preferred_city ?? ""),
            senderAvatarUrl: sender?.avatar_url ? String(sender.avatar_url) : null,
            receiverName: String(receiver?.full_name ?? "Roomie Member"),
            receiverOccupation: String(receiver?.occupation ?? ""),
            receiverCity: String(receiver?.preferred_city ?? ""),
            receiverAvatarUrl: receiver?.avatar_url ? String(receiver.avatar_url) : null,
            propertyId: propId,
            propertyTitle: propId ? connPropMap.get(propId) ?? null : null,
            message: String(row.message),
            compatibilityScore:
              row.compatibility_score !== null && row.compatibility_score !== undefined
                ? Number(row.compatibility_score)
                : null,
            status: row.status as ConnectionStatus,
            createdAt: String(row.created_at),
            updatedAt: String(row.updated_at),
          };
        });
        setSupaConnections(mappedConns);

        setSupaSavedIds(
          (savedRows ?? []).map((r: Record<string, unknown>) => String(r.property_id))
        );
        setSupaBlockedIds(
          (blockRows ?? []).map((r: Record<string, unknown>) => String(r.blocked_id))
        );

        // Fetch messages for accepted connections (table may not exist yet if 0002 hasn't been applied)
        const acceptedIds = mappedConns
          .filter((c) => c.status === "accepted")
          .map((c) => c.id);
        if (acceptedIds.length > 0) {
          const { data: msgRows, error: msgErr } = await supabase
            .from("messages")
            .select("*")
            .in("connection_id", acceptedIds)
            .order("created_at", { ascending: true });

          if (!msgErr && msgRows) {
            setSupaMessages(
              msgRows.map((m: Record<string, unknown>) => ({
                id: String(m.id),
                connectionId: String(m.connection_id),
                senderId: String(m.sender_id),
                body: String(m.body),
                createdAt: String(m.created_at),
                readAt: m.read_at ? String(m.read_at) : null,
              }))
            );
          } else {
            setSupaMessages([]);
          }
        } else {
          setSupaMessages([]);
        }
      } else {
        setSupaProfile(null);
        setSupaPrefs(null);
        await loadProperties();
        setSupaFlatmates([]);
        setSupaConnections([]);
        setSupaSavedIds([]);
        setSupaMessages([]);
        setSupaBlockedIds([]);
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
              const parsed = JSON.parse(raw) as Partial<DemoStoredState>;
              const defaults = getInitialDemoState();
              setDemoState({
                ...defaults,
                ...parsed,
                messages: Array.isArray(parsed.messages) ? parsed.messages : defaults.messages,
                blockedUserIds: Array.isArray(parsed.blockedUserIds)
                  ? parsed.blockedUserIds
                  : defaults.blockedUserIds,
                reports: Array.isArray(parsed.reports) ? parsed.reports : defaults.reports,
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

    let unsubscribe = () => {};
    const initId = window.setTimeout(() => {
      let supabase: ReturnType<typeof getSupabaseBrowserClient>;
      try {
        supabase = getSupabaseBrowserClient();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unable to initialize Supabase.");
        setIsLoading(false);
        return;
      }
      if (!supabase) {
        setError("Supabase is enabled but the browser client is unavailable.");
        setIsLoading(false);
        return;
      }

      const { data: sub } = supabase.auth.onAuthStateChange(() => {
        void loadSupabaseData();
      });
      unsubscribe = () => sub.subscription.unsubscribe();
      void loadSupabaseData();
    }, 0);
    return () => {
      window.clearTimeout(initId);
      unsubscribe();
    };
  }, [supabaseEnabled, loadSupabaseData]);

  // Supabase Realtime subscription for accepted-connection messages
  useEffect(() => {
    if (!supabaseEnabled || !supaUserId) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const channel = supabase
      .channel(`roomie-messages-${supaUserId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const nextMsg: DirectMessage = {
            id: String(row.id),
            connectionId: String(row.connection_id),
            senderId: String(row.sender_id),
            body: String(row.body),
            createdAt: String(row.created_at),
            readAt: row.read_at ? String(row.read_at) : null,
          };
          setSupaMessages((prev) =>
            prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg]
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const id = String(row.id);
          setSupaMessages((prev) =>
            prev.map((m) =>
              m.id === id ? { ...m, readAt: row.read_at ? String(row.read_at) : null } : m
            )
          );
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabaseEnabled, supaUserId]);

  const enterDemoMode = useCallback(
    (customName?: string, customEmail?: string) => {
      updateDemoState((prev) => ({
        ...prev,
        signedIn: true,
        email: customEmail?.trim() || prev.email,
        profile: {
          ...prev.profile,
          fullName: customName?.trim() || prev.profile.fullName,
          isDemo: true,
        },
      }));
    },
    [updateDemoState]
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
    updateDemoState((prev) => ({ ...prev, signedIn: false }));
  }, [supabaseEnabled, loadSupabaseData, updateDemoState]);

  const saveProfileAndPreferences = useCallback(
    async (profilePatch: Partial<Profile>, preferencesPatch: Partial<UserPreferences>) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => {
          const { profile: nextProfile, preferences: nextPrefs } =
            mergeDemoProfileAndPreferences(
              prev.profile,
              prev.preferences,
              profilePatch,
              preferencesPatch
            );
          return {
            ...prev,
            signedIn: true,
            profile: nextProfile,
            preferences: nextPrefs,
          };
        });
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Please sign in before saving your profile." };
      }

      const baseProfile = supaProfile ?? createEmptyUserProfile(supaUserId, "Member");
      const nextProfile: Profile = {
        ...baseProfile,
        ...profilePatch,
        id: supaUserId,
      };
      const basePrefs = supaPrefs ?? createEmptyPreferences(supaUserId);
      const nextPrefs: UserPreferences = {
        ...basePrefs,
        ...preferencesPatch,
        userId: supaUserId,
      };

      const profileRecord: Record<string, unknown> = {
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
        is_discoverable: nextProfile.isDiscoverable ?? true,
        show_workplace: nextProfile.showWorkplace ?? true,
        onboarding_completed: nextProfile.onboardingCompleted,
      };

      const saveResult = await saveSupabaseProfileAndPreferences(
        async () => {
          let { error: profileError } = await supabase
            .from("profiles")
            .upsert(profileRecord);
          // Graceful compatibility if migration 0002 has not been applied yet on the project
          if (profileError && profileError.message.includes("show_workplace")) {
            delete profileRecord.show_workplace;
            const retry = await supabase.from("profiles").upsert(profileRecord);
            profileError = retry.error;
          }
          return { error: profileError };
        },
        async () => {
          const { error: preferencesError } = await supabase
            .from("user_preferences")
            .upsert({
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
          return { error: preferencesError };
        },
        () => {
          setSupaProfile({ ...nextProfile, updatedAt: new Date().toISOString() });
          setSupaPrefs(nextPrefs);
        }
      );
      if (!saveResult.ok) return saveResult;

      await loadSupabaseData(true);
      return { ok: true };
    },
    [supabaseEnabled, updateDemoState, supaUserId, supaProfile, supaPrefs, loadSupabaseData]
  );

  const createPropertyListing = useCallback(
    async (input: PropertyCreateInput) => {
      if (!supabaseEnabled) {
        let createdProperty: Property | undefined;
        updateDemoState((prev) => {
          createdProperty = {
            ...input,
            id: `demo-prop-${Date.now()}`,
            ownerId: prev.profile.id,
            ownerName: prev.profile.fullName,
            ownerOccupation: prev.profile.occupation || "Roomie Member",
            isDemo: true,
            status: "active",
            createdAt: new Date().toISOString(),
          };
          return {
            ...prev,
            signedIn: true,
            properties: [createdProperty, ...prev.properties],
          };
        });
        return { ok: true, property: createdProperty };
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
        const { error: imgErr } = await supabase.from("property_images").insert(
          input.images.map((img, idx) => ({
            property_id: inserted.id,
            image_url: img.imageUrl,
            caption: img.caption ?? null,
            sort_order: idx,
          }))
        );
        if (imgErr) {
          return { ok: false, error: `Listing saved, but image insert failed: ${imgErr.message}` };
        }
      }

      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, updateDemoState, supaUserId, loadSupabaseData]
  );

  const updatePropertyListing = useCallback(
    async (propertyId: string, patch: PropertyUpdateInput) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          properties: prev.properties.map((p) =>
            p.id === propertyId
              ? {
                  ...p,
                  ...patch,
                  images: patch.images ?? p.images,
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        }));
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Authentication required." };
      }

      const dbPatch: Record<string, unknown> = {};
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.description !== undefined) dbPatch.description = patch.description;
      if (patch.city !== undefined) dbPatch.city = patch.city;
      if (patch.locality !== undefined) dbPatch.locality = patch.locality;
      if (patch.monthlyRentInr !== undefined) dbPatch.monthly_rent_inr = patch.monthlyRentInr;
      if (patch.securityDepositInr !== undefined) dbPatch.security_deposit_inr = patch.securityDepositInr;
      if (patch.availableRooms !== undefined) dbPatch.available_rooms = patch.availableRooms;
      if (patch.totalBedrooms !== undefined) dbPatch.total_bedrooms = patch.totalBedrooms;
      if (patch.currentOccupants !== undefined) dbPatch.current_occupants = patch.currentOccupants;
      if (patch.occupancySummary !== undefined) dbPatch.occupancy_summary = patch.occupancySummary;
      if (patch.accommodationType !== undefined) dbPatch.accommodation_type = patch.accommodationType;
      if (patch.furnishing !== undefined) dbPatch.furnishing = patch.furnishing;
      if (patch.amenities !== undefined) dbPatch.amenities = patch.amenities;
      if (patch.houseRules !== undefined) dbPatch.house_rules = patch.houseRules;
      if (patch.availableFrom !== undefined) dbPatch.available_from = patch.availableFrom;
      if (patch.status !== undefined) dbPatch.status = patch.status;

      if (Object.keys(dbPatch).length > 0) {
        const { error: updErr } = await supabase
          .from("properties")
          .update(dbPatch)
          .eq("id", propertyId)
          .eq("owner_id", supaUserId);
        if (updErr) return { ok: false, error: updErr.message };
      }

      if (patch.images) {
        const { error: imageDeleteErr } = await supabase
          .from("property_images")
          .delete()
          .eq("property_id", propertyId);
        if (imageDeleteErr) {
          return {
            ok: false,
            error: `Listing details were updated, but existing photos could not be replaced: ${imageDeleteErr.message}`,
          };
        }
        if (patch.images.length > 0) {
          const { error: imageInsertErr } = await supabase.from("property_images").insert(
            patch.images.map((img, idx) => ({
              property_id: propertyId,
              image_url: img.imageUrl,
              caption: img.caption ?? null,
              sort_order: idx,
            }))
          );
          if (imageInsertErr) {
            return {
              ok: false,
              error: `Listing details were updated, but new photos could not be saved: ${imageInsertErr.message}`,
            };
          }
        }
      }

      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, updateDemoState, supaUserId, loadSupabaseData]
  );

  const deletePropertyListing = useCallback(
    async (propertyId: string) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          properties: prev.properties.filter((p) => p.id !== propertyId),
          savedPropertyIds: prev.savedPropertyIds.filter((id) => id !== propertyId),
        }));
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
    [supabaseEnabled, updateDemoState, supaUserId, loadSupabaseData]
  );

  const toggleSaveProperty = useCallback(
    async (propertyId: string) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => {
          const exists = prev.savedPropertyIds.includes(propertyId);
          return {
            ...prev,
            savedPropertyIds: exists
              ? prev.savedPropertyIds.filter((id) => id !== propertyId)
              : [...prev.savedPropertyIds, propertyId],
          };
        });
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) return;
      if (supaSavedIds.includes(propertyId)) {
        const { error: deleteErr } = await supabase
          .from("saved_properties")
          .delete()
          .eq("user_id", supaUserId)
          .eq("property_id", propertyId);
        if (deleteErr) {
          setError(`Unable to remove the saved listing: ${deleteErr.message}`);
          return;
        }
      } else {
        const { error: insertErr } = await supabase.from("saved_properties").insert({
          user_id: supaUserId,
          property_id: propertyId,
        });
        if (insertErr) {
          setError(`Unable to save the listing: ${insertErr.message}`);
          return;
        }
      }
      await loadSupabaseData();
    },
    [supabaseEnabled, updateDemoState, supaUserId, supaSavedIds, loadSupabaseData]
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
      const currentId = supabaseEnabled ? supaUserId : demoState.profile.id;
      if (currentId && input.receiverId === currentId) {
        return { ok: false, error: "You cannot send a connection request to yourself." };
      }

      const existingList = supabaseEnabled ? supaConnections : demoState.connections;
      const duplicate = existingList.find(
        (c) =>
          c.status !== "rejected" &&
          ((c.senderId === currentId && c.receiverId === input.receiverId) ||
            (c.receiverId === currentId && c.senderId === input.receiverId)) &&
          (input.propertyId ? c.propertyId === input.propertyId : true)
      );
      if (duplicate) {
        return {
          ok: false,
          error:
            duplicate.status === "accepted"
              ? "You are already connected with this member. Open Messages to chat."
              : "A pending connection request already exists with this member.",
        };
      }

      if (!supabaseEnabled) {
        updateDemoState((prev) => {
          const newConn: ConnectionRequest = {
            id: `demo-conn-${Date.now()}`,
            senderId: prev.profile.id,
            receiverId: input.receiverId,
            senderName: prev.profile.fullName,
            senderOccupation: prev.profile.occupation,
            senderCity: prev.profile.preferredCity,
            senderAvatarUrl: prev.profile.avatarUrl,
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
          return {
            ...prev,
            signedIn: true,
            connections: [newConn, ...prev.connections],
          };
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
    [
      supabaseEnabled,
      supaUserId,
      supaConnections,
      demoState.profile.id,
      demoState.connections,
      updateDemoState,
      loadSupabaseData,
    ]
  );

  const respondToConnection = useCallback(
    async (connectionId: string, status: Extract<ConnectionStatus, "accepted" | "rejected">) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          connections: prev.connections.map((c) =>
            c.id === connectionId ? { ...c, status, updatedAt: new Date().toISOString() } : c
          ),
        }));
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
    [supabaseEnabled, updateDemoState, supaUserId, loadSupabaseData]
  );

  const cancelConnectionRequest = useCallback(
    async (connectionId: string) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          connections: prev.connections.filter(
            (c) => !(c.id === connectionId && c.senderId === prev.profile.id && c.status === "pending")
          ),
        }));
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { error: delErr } = await supabase
        .from("connection_requests")
        .delete()
        .eq("id", connectionId)
        .eq("sender_id", supaUserId)
        .eq("status", "pending");

      if (delErr) return { ok: false, error: delErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, updateDemoState, supaUserId, loadSupabaseData]
  );

  const sendMessage = useCallback(
    async (connectionId: string, body: string) => {
      const trimmed = body.trim();
      if (!trimmed) {
        return { ok: false, error: "Please enter a message." };
      }

      const activeConnections = supabaseEnabled ? supaConnections : demoState.connections;
      const targetConn = activeConnections.find((c) => c.id === connectionId);
      if (!targetConn || targetConn.status !== "accepted") {
        return { ok: false, error: "Messaging is only available for accepted connections." };
      }

      const currentId = supabaseEnabled ? supaUserId : demoState.profile.id;
      if (!currentId) return { ok: false, error: "Authentication required." };

      const peerId =
        targetConn.senderId === currentId ? targetConn.receiverId : targetConn.senderId;
      const activeBlocks = supabaseEnabled ? supaBlockedIds : demoState.blockedUserIds;
      if (activeBlocks.includes(peerId)) {
        return { ok: false, error: "Unblock this member before sending messages." };
      }

      if (!supabaseEnabled) {
        updateDemoState((prev) => {
          const msg: DirectMessage = {
            id: `demo-msg-${Date.now()}`,
            connectionId,
            senderId: prev.profile.id,
            body: trimmed,
            createdAt: new Date().toISOString(),
            readAt: null,
          };
          return {
            ...prev,
            messages: [...prev.messages, msg],
          };
        });
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Sign in to send messages." };
      }

      const { data: inserted, error: msgErr } = await supabase
        .from("messages")
        .insert({
          connection_id: connectionId,
          sender_id: supaUserId,
          body: trimmed,
        })
        .select("*")
        .single();

      if (msgErr) return { ok: false, error: msgErr.message };
      if (inserted) {
        const nextMsg: DirectMessage = {
          id: String(inserted.id),
          connectionId: String(inserted.connection_id),
          senderId: String(inserted.sender_id),
          body: String(inserted.body),
          createdAt: String(inserted.created_at),
          readAt: inserted.read_at ? String(inserted.read_at) : null,
        };
        setSupaMessages((prev) =>
          prev.some((m) => m.id === nextMsg.id) ? prev : [...prev, nextMsg]
        );
      }
      return { ok: true };
    },
    [
      supabaseEnabled,
      supaConnections,
      supaUserId,
      supaBlockedIds,
      demoState.connections,
      demoState.profile.id,
      demoState.blockedUserIds,
      updateDemoState,
    ]
  );

  const markConversationRead = useCallback(
    async (connectionId: string) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => {
          const now = new Date().toISOString();
          let changed = false;
          const nextMessages = prev.messages.map((m) => {
            if (m.connectionId === connectionId && m.senderId !== prev.profile.id && !m.readAt) {
              changed = true;
              return { ...m, readAt: now };
            }
            return m;
          });
          return changed ? { ...prev, messages: nextMessages } : prev;
        });
        return;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) return;
      const now = new Date().toISOString();
      await supabase
        .from("messages")
        .update({ read_at: now })
        .eq("connection_id", connectionId)
        .neq("sender_id", supaUserId)
        .is("read_at", null);

      setSupaMessages((prev) =>
        prev.map((m) =>
          m.connectionId === connectionId && m.senderId !== supaUserId && !m.readAt
            ? { ...m, readAt: now }
            : m
        )
      );
    },
    [supabaseEnabled, supaUserId, updateDemoState]
  );

  const blockUser = useCallback(
    async (targetUserId: string) => {
      if (!supabaseEnabled) {
        if (targetUserId === demoState.profile.id) {
          return { ok: false, error: "You cannot block yourself." };
        }
        updateDemoState((prev) => ({
          ...prev,
          blockedUserIds: prev.blockedUserIds.includes(targetUserId)
            ? prev.blockedUserIds
            : [...prev.blockedUserIds, targetUserId],
        }));
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Sign in to block a user." };
      }
      if (targetUserId === supaUserId) {
        return { ok: false, error: "You cannot block yourself." };
      }
      const { error: blkErr } = await supabase.from("user_blocks").insert({
        blocker_id: supaUserId,
        blocked_id: targetUserId,
      });
      if (blkErr) return { ok: false, error: blkErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, demoState.profile.id, supaUserId, updateDemoState, loadSupabaseData]
  );

  const unblockUser = useCallback(
    async (targetUserId: string) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          blockedUserIds: prev.blockedUserIds.filter((id) => id !== targetUserId),
        }));
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Authentication required." };
      }
      const { error: unblkErr } = await supabase
        .from("user_blocks")
        .delete()
        .eq("blocker_id", supaUserId)
        .eq("blocked_id", targetUserId);
      if (unblkErr) return { ok: false, error: unblkErr.message };
      await loadSupabaseData();
      return { ok: true };
    },
    [supabaseEnabled, supaUserId, updateDemoState, loadSupabaseData]
  );

  const submitReport = useCallback(
    async (input: {
      reportedUserId?: string | null;
      propertyId?: string | null;
      reason: ReportReason;
      details: string;
    }) => {
      if (!supabaseEnabled) {
        updateDemoState((prev) => ({
          ...prev,
          reports: [
            {
              id: `demo-rep-${Date.now()}`,
              reporterId: prev.profile.id,
              reportedUserId: input.reportedUserId ?? null,
              propertyId: input.propertyId ?? null,
              reason: input.reason,
              details: input.details,
              createdAt: new Date().toISOString(),
            },
            ...prev.reports,
          ],
        }));
        return { ok: true };
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !supaUserId) {
        return { ok: false, error: "Sign in to submit a safety report." };
      }
      const { error: repErr } = await supabase.from("user_reports").insert({
        reporter_id: supaUserId,
        reported_user_id: input.reportedUserId ?? null,
        property_id: input.propertyId ?? null,
        reason: input.reason,
        details: input.details,
      });
      if (repErr) return { ok: false, error: repErr.message };
      return { ok: true };
    },
    [supabaseEnabled, supaUserId, updateDemoState]
  );

  const value = useMemo<RoomieContextValue>(() => {
    const isDemoMode = !supabaseEnabled;
    const activeBlocked = supabaseEnabled ? supaBlockedIds : demoState.blockedUserIds;
    const rawFlatmates = supabaseEnabled ? supaFlatmates : DEMO_FLATMATES;
    const rawProperties = supabaseEnabled ? supaProperties : demoState.properties;
    const selfId = supabaseEnabled ? supaUserId : demoState.profile.id;

    return {
      isLoading,
      isSupabaseEnabled: supabaseEnabled,
      isDemoMode,
      isAuthenticated: supabaseEnabled ? Boolean(supaUserId) : demoState.signedIn,
      userEmail: supabaseEnabled ? supaEmail : demoState.signedIn ? demoState.email : null,
      profile: supabaseEnabled ? supaProfile : demoState.profile,
      preferences: supabaseEnabled ? supaPrefs : demoState.preferences,
      flatmates: rawFlatmates.filter((f) => !activeBlocked.includes(f.profile.id)),
      properties: rawProperties.filter(
        (p) => p.ownerId === selfId || !activeBlocked.includes(p.ownerId)
      ),
      connections: supabaseEnabled ? supaConnections : demoState.connections,
      savedPropertyIds: supabaseEnabled ? supaSavedIds : demoState.savedPropertyIds,
      messages: supabaseEnabled ? supaMessages : demoState.messages,
      blockedUserIds: activeBlocked,
      error,
      enterDemoMode,
      loginWithSupabase,
      signupWithSupabase,
      logout,
      saveProfileAndPreferences,
      createPropertyListing,
      updatePropertyListing,
      deletePropertyListing,
      toggleSaveProperty,
      sendConnectionRequest,
      respondToConnection,
      cancelConnectionRequest,
      sendMessage,
      markConversationRead,
      blockUser,
      unblockUser,
      submitReport,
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
    supaMessages,
    supaBlockedIds,
    demoState,
    error,
    enterDemoMode,
    loginWithSupabase,
    signupWithSupabase,
    logout,
    saveProfileAndPreferences,
    createPropertyListing,
    updatePropertyListing,
    deletePropertyListing,
    toggleSaveProperty,
    sendConnectionRequest,
    respondToConnection,
    cancelConnectionRequest,
    sendMessage,
    markConversationRead,
    blockUser,
    unblockUser,
    submitReport,
    loadSupabaseData,
  ]);

  return <RoomieContext.Provider value={value}>{children}</RoomieContext.Provider>;
}

export function useRoomie() {
  const ctx = useContext(RoomieContext);
  if (!ctx) throw new Error("useRoomie must be used inside RoomieProvider");
  return ctx;
}
