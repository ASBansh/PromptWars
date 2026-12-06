"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, Plus, Trash2, Upload } from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { DemoModeBanner, ErrorBanner, LoadingState } from "@/components/ui/states";
import {
  ACCOMMODATION_TYPES,
  CITY_LOCALITIES,
  COMMON_AMENITIES,
  COMMON_HOUSE_RULES,
  DEFAULT_CITY_IMAGES,
  FURNISHING_OPTIONS,
  INDIAN_CITIES,
  type IndianCity,
} from "@/config/constants";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { createPropertySchema, updatePropertyStatusSchema } from "@/lib/validations/schemas";
import type { AccommodationType, FurnishingStatus, Property } from "@/types";

export default function CreatePropertyPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-10">
          <LoadingState label="Preparing listing editor..." />
        </div>
      }
    >
      <CreateOrEditPropertyWrapper />
    </Suspense>
  );
}

function CreateOrEditPropertyWrapper() {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { isDemoMode, isSupabaseEnabled, profile, properties, createPropertyListing, updatePropertyListing } =
    useRoomie();

  const editingProperty = editId
    ? properties.find((p) => p.id === editId && profile && p.ownerId === profile.id) ?? null
    : null;

  return (
    <ProtectedGate
      title={editId ? "Sign in to edit your listing" : "Sign in to publish a shared room listing"}
      description="Create an account or enter Demo Mode to publish or manage an available room listing."
    >
      {editId && !editingProperty ? (
        <div className="mx-auto max-w-3xl space-y-4 px-4 py-10 sm:px-6">
          <ErrorBanner message="Listing not found or you do not have permission to edit it." />
        </div>
      ) : (
        <PropertyForm
          key={editingProperty ? `edit-${editingProperty.id}-${editingProperty.updatedAt ?? ""}` : `new-${profile?.preferredCity ?? "Bengaluru"}`}
          editingProperty={editingProperty}
          isDemoMode={isDemoMode}
          isSupabaseEnabled={isSupabaseEnabled}
          profile={profile}
          createPropertyListing={createPropertyListing}
          updatePropertyListing={updatePropertyListing}
        />
      )}
    </ProtectedGate>
  );
}

function PropertyForm({
  editingProperty,
  isDemoMode,
  isSupabaseEnabled,
  profile,
  createPropertyListing,
  updatePropertyListing,
}: {
  editingProperty: Property | null;
  isDemoMode: boolean;
  isSupabaseEnabled: boolean;
  profile: ReturnType<typeof useRoomie>["profile"];
  createPropertyListing: ReturnType<typeof useRoomie>["createPropertyListing"];
  updatePropertyListing: ReturnType<typeof useRoomie>["updatePropertyListing"];
}) {
  const router = useRouter();
  const isEditing = Boolean(editingProperty);

  const [title, setTitle] = useState(editingProperty?.title ?? "");
  const [description, setDescription] = useState(editingProperty?.description ?? "");
  const [city, setCity] = useState<string>(
    editingProperty?.city ?? profile?.preferredCity ?? "Bengaluru"
  );
  const [locality, setLocality] = useState(editingProperty?.locality ?? "");
  const [monthlyRentInr, setMonthlyRentInr] = useState(
    editingProperty ? String(editingProperty.monthlyRentInr) : "15000"
  );
  const [securityDepositInr, setSecurityDepositInr] = useState(
    editingProperty ? String(editingProperty.securityDepositInr) : "30000"
  );
  const [availableRooms, setAvailableRooms] = useState(
    editingProperty ? String(editingProperty.availableRooms) : "1"
  );
  const [totalBedrooms, setTotalBedrooms] = useState(
    editingProperty ? String(editingProperty.totalBedrooms) : "2"
  );
  const [currentOccupants, setCurrentOccupants] = useState(
    editingProperty ? String(editingProperty.currentOccupants) : "1"
  );
  const [occupancySummary, setOccupancySummary] = useState(
    editingProperty?.occupancySummary ?? "1 working professional in 2BHK"
  );
  const [accommodationType, setAccommodationType] = useState<AccommodationType>(
    editingProperty?.accommodationType ?? "private_room"
  );
  const [furnishing, setFurnishing] = useState<FurnishingStatus>(
    editingProperty?.furnishing ?? "fully_furnished"
  );
  const [amenities, setAmenities] = useState<string[]>(
    editingProperty?.amenities ?? ["High-speed Wi-Fi", "Modular Kitchen"]
  );
  const [houseRules, setHouseRules] = useState<string[]>(
    editingProperty?.houseRules ?? ["No smoking indoors"]
  );
  const [availableFrom, setAvailableFrom] = useState(
    editingProperty?.availableFrom ?? "2027-01-01"
  );
  const [status, setStatus] = useState<Property["status"]>(editingProperty?.status ?? "active");
  const [uploadedImages, setUploadedImages] = useState<string[]>(
    editingProperty ? editingProperty.images.map((i) => i.imageUrl) : []
  );

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    setUploading(true);

    const nextUrls: string[] = [];
    for (const file of files.slice(0, 4)) {
      if (!file.type.startsWith("image/")) {
        setError("Only image files (JPG, PNG, WebP) are allowed.");
        continue;
      }
      if (file.size > 2_000_000) {
        setError("Each property photo must be under 2 MB.");
        continue;
      }

      if (isSupabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase || !profile?.id) {
          setError("Sign in to upload photos to Supabase Storage.");
          continue;
        }
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
        const path = `${profile.id}/${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from("property-images")
          .upload(path, file);
        if (upErr) {
          setError(`Image upload failed: ${upErr.message}`);
          continue;
        }
        const { data } = supabase.storage.from("property-images").getPublicUrl(path);
        nextUrls.push(data.publicUrl);
        continue;
      }

      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
        reader.readAsDataURL(file);
      });
      if (dataUrl) nextUrls.push(dataUrl);
    }

    setUploadedImages((prev) => [...prev, ...nextUrls].slice(0, 5));
    setUploading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      city,
      locality: locality.trim(),
      monthlyRentInr: Number(monthlyRentInr),
      securityDepositInr: Number(securityDepositInr),
      availableRooms: Number(availableRooms),
      totalBedrooms: Number(totalBedrooms),
      currentOccupants: Number(currentOccupants),
      occupancySummary: occupancySummary.trim(),
      accommodationType,
      furnishing,
      amenities,
      houseRules,
      availableFrom,
      imageUrls: uploadedImages,
    };

    const parsed = createPropertySchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review all required fields.");
      return;
    }

    const parsedStatus = updatePropertyStatusSchema.safeParse(status);
    if (!parsedStatus.success) {
      setError("Invalid listing status.");
      return;
    }

    const fallbackImg = DEFAULT_CITY_IMAGES[city] ?? "/images/properties/flat-bengaluru.svg";
    const imageList = (uploadedImages.length > 0 ? uploadedImages : [fallbackImg]).map(
      (url, index) => ({
        id: `img-${Date.now()}-${index}`,
        propertyId: editingProperty?.id ?? "pending",
        imageUrl: url,
        sortOrder: index,
      })
    );

    setSubmitting(true);
    const res = editingProperty
      ? await updatePropertyListing(editingProperty.id, {
          title: parsed.data.title,
          description: parsed.data.description,
          city: parsed.data.city,
          locality: parsed.data.locality,
          monthlyRentInr: parsed.data.monthlyRentInr,
          securityDepositInr: parsed.data.securityDepositInr,
          availableRooms: parsed.data.availableRooms,
          totalBedrooms: parsed.data.totalBedrooms,
          currentOccupants: parsed.data.currentOccupants,
          occupancySummary: parsed.data.occupancySummary,
          accommodationType: parsed.data.accommodationType,
          furnishing: parsed.data.furnishing,
          amenities: parsed.data.amenities,
          houseRules: parsed.data.houseRules,
          availableFrom: parsed.data.availableFrom,
          status: parsedStatus.data,
          images: imageList,
        })
      : await createPropertyListing({
          title: parsed.data.title,
          description: parsed.data.description,
          city: parsed.data.city,
          locality: parsed.data.locality,
          monthlyRentInr: parsed.data.monthlyRentInr,
          securityDepositInr: parsed.data.securityDepositInr,
          availableRooms: parsed.data.availableRooms,
          totalBedrooms: parsed.data.totalBedrooms,
          currentOccupants: parsed.data.currentOccupants,
          occupancySummary: parsed.data.occupancySummary,
          accommodationType: parsed.data.accommodationType,
          furnishing: parsed.data.furnishing,
          amenities: parsed.data.amenities,
          houseRules: parsed.data.houseRules,
          availableFrom: parsed.data.availableFrom,
          images: imageList,
        });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Unable to save listing.");
      return;
    }

    router.push(isEditing ? "/profile" : "/properties");
  };

  const localitySuggestions = CITY_LOCALITIES[city as IndianCity] ?? CITY_LOCALITIES.Bengaluru;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      {isDemoMode && (
        <DemoModeBanner
          contextLabel={isEditing ? "Edit Listing (Demo Mode)" : "Create Listing (Demo Mode)"}
        />
      )}

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
          {isEditing ? "Manage Listing" : "I have a flat, need a flatmate"}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24]">
          {isEditing
            ? "Edit shared accommodation listing"
            : "Publish a shared accommodation listing"}
        </h1>
        <p className="mt-1 text-sm text-[#4A5562]">
          Share honest rent, deposit, furnishing, and house rules so compatible flatmates can
          reach out.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-semibold text-[#141C24]">Basic Details</h2>

            <div>
              <FieldLabel htmlFor="cr-title">Listing title</FieldLabel>
              <Input
                id="cr-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sunlit Private Room in 2BHK near Indiranagar Metro"
              />
            </div>

            <div>
              <FieldLabel htmlFor="cr-desc">Description</FieldLabel>
              <Textarea
                id="cr-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe natural light, room size, shared areas, nearby transit, and ideal flatmate vibe..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="cr-city">City</FieldLabel>
                <Select id="cr-city" value={city} onChange={(e) => setCity(e.target.value)}>
                  {INDIAN_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="cr-locality">Locality</FieldLabel>
                <Input
                  id="cr-locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  placeholder={`e.g. ${localitySuggestions[0]}`}
                />
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {localitySuggestions.slice(0, 4).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => setLocality(loc)}
                      className="rounded-md border border-[#E6E1D8] bg-[#FAF8F5] px-2 py-0.5 text-[11px] text-[#4A5562] hover:border-[#1B5E42] cursor-pointer"
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {isEditing && (
              <div>
                <FieldLabel htmlFor="cr-status">Listing Status</FieldLabel>
                <Select
                  id="cr-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as Property["status"])}
                >
                  <option value="active">Active (Visible in search)</option>
                  <option value="paused">Paused (Temporarily hidden)</option>
                  <option value="filled">Filled (Room occupied)</option>
                </Select>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-semibold text-[#141C24]">
              Rent, Rooms & Availability
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="cr-rent">Monthly rent (₹ INR)</FieldLabel>
                <Input
                  id="cr-rent"
                  type="number"
                  min={2000}
                  step={500}
                  value={monthlyRentInr}
                  onChange={(e) => setMonthlyRentInr(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="cr-dep">Security deposit (₹ INR)</FieldLabel>
                <Input
                  id="cr-dep"
                  type="number"
                  min={0}
                  step={1000}
                  value={securityDepositInr}
                  onChange={(e) => setSecurityDepositInr(e.target.value)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="cr-avail">Available rooms</FieldLabel>
                <Input
                  id="cr-avail"
                  type="number"
                  min={1}
                  max={6}
                  value={availableRooms}
                  onChange={(e) => setAvailableRooms(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="cr-total">Total bedrooms</FieldLabel>
                <Input
                  id="cr-total"
                  type="number"
                  min={1}
                  max={8}
                  value={totalBedrooms}
                  onChange={(e) => setTotalBedrooms(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel htmlFor="cr-occ-count">Current occupants</FieldLabel>
                <Input
                  id="cr-occ-count"
                  type="number"
                  min={0}
                  max={10}
                  value={currentOccupants}
                  onChange={(e) => setCurrentOccupants(e.target.value)}
                />
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="cr-occ-sum">Occupancy summary</FieldLabel>
              <Input
                id="cr-occ-sum"
                value={occupancySummary}
                onChange={(e) => setOccupancySummary(e.target.value)}
                placeholder="e.g. 2 software engineers currently sharing this 3BHK"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="cr-type">Accommodation type</FieldLabel>
                <Select
                  id="cr-type"
                  value={accommodationType}
                  onChange={(e) => setAccommodationType(e.target.value as AccommodationType)}
                >
                  {ACCOMMODATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="cr-furn">Furnishing</FieldLabel>
                <Select
                  id="cr-furn"
                  value={furnishing}
                  onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)}
                >
                  {FURNISHING_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="cr-date">Available from</FieldLabel>
                <Input
                  id="cr-date"
                  type="date"
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-5">
            <div>
              <FieldLabel>Amenities (select all included)</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {COMMON_AMENITIES.map((item) => {
                  const active = amenities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(amenities, setAmenities, item)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#1B5E42] bg-[#EAF3EE] text-[#1B5E42]"
                          : "border-[#E6E1D8] bg-[#FAF8F5] text-[#4A5562] hover:bg-[#F3EFE9]"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel optional>House rules</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {COMMON_HOUSE_RULES.map((rule) => {
                  const active = houseRules.includes(rule);
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => toggleItem(houseRules, setHouseRules, rule)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "border-[#1B5E42] bg-[#EAF3EE] text-[#1B5E42]"
                          : "border-[#E6E1D8] bg-[#FAF8F5] text-[#4A5562] hover:bg-[#F3EFE9]"
                      }`}
                    >
                      {rule}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <FieldLabel optional>Property photographs</FieldLabel>
              <div className="rounded-xl border border-dashed border-[#D2CBC0] bg-[#FAF8F5] p-5 text-center">
                <Upload className="mx-auto h-5 w-5 text-[#4A5562]" />
                <p className="mt-2 text-xs text-[#4A5562]">
                  Upload up to 5 clear photos (JPG/PNG/WebP, max 2 MB each). If skipped, a clean
                  city illustration is used.
                </p>
                <label className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#D2CBC0] bg-white px-3.5 py-2 text-xs font-medium text-[#141C24] hover:bg-[#F3EFE9] cursor-pointer">
                  {uploading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {uploading ? "Uploading..." : "Choose images"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>

              {uploadedImages.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
                  {uploadedImages.map((src, idx) => (
                    <div
                      key={idx}
                      className="relative overflow-hidden rounded-lg border border-[#E6E1D8]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Upload ${idx + 1}`} className="h-20 w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setUploadedImages((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove image"
                        className="absolute top-1 right-1 rounded bg-white/90 p-1 text-[#B42318] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting || uploading}>
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEditing ? "Save Listing Changes" : "Publish Listing"}
          </Button>
        </div>
      </form>
    </div>
  );
}
