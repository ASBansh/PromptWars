"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  Calendar,
  MapPin,
  Plus,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import { PropertyCard } from "@/components/properties/property-card";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select, Textarea } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/states";
import {
  ACCOMMODATION_TYPES,
  FURNISHING_OPTIONS,
  INDIAN_CITIES,
} from "@/config/constants";
import {
  formatAccommodationType,
  formatDateShort,
  formatFurnishing,
  formatInr,
} from "@/lib/utils/format";
import { connectionRequestSchema } from "@/lib/validations/schemas";
import type { Property } from "@/types";

export default function PropertiesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <LoadingState label="Loading homes..." />
        </div>
      }
    >
      <PropertiesContent />
    </Suspense>
  );
}

function PropertiesContent() {
  const searchParams = useSearchParams();
  const initialCity = searchParams.get("city") ?? "";

  const {
    properties,
    savedPropertyIds,
    toggleSaveProperty,
    isAuthenticated,
    isDemoMode,
    enterDemoMode,
    sendConnectionRequest,
  } = useRoomie();

  const [cityFilter, setCityFilter] = useState(initialCity);
  const [localityFilter, setLocalityFilter] = useState("");
  const [maxBudgetFilter, setMaxBudgetFilter] = useState("");
  const [furnishingFilter, setFurnishingFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [availableByFilter, setAvailableByFilter] = useState("");

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [interestMessage, setInterestMessage] = useState("");
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);

  const filteredProperties = useMemo(() => {
    return properties.filter((prop) => {
      if (cityFilter && prop.city !== cityFilter) return false;
      if (
        localityFilter.trim() &&
        !prop.locality.toLowerCase().includes(localityFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (maxBudgetFilter && prop.monthlyRentInr > Number(maxBudgetFilter)) return false;
      if (furnishingFilter && prop.furnishing !== furnishingFilter) return false;
      if (typeFilter && prop.accommodationType !== typeFilter) return false;
      if (availableByFilter && prop.availableFrom > availableByFilter) return false;
      return true;
    });
  }, [
    properties,
    cityFilter,
    localityFilter,
    maxBudgetFilter,
    furnishingFilter,
    typeFilter,
    availableByFilter,
  ]);

  const resetFilters = () => {
    setCityFilter("");
    setLocalityFilter("");
    setMaxBudgetFilter("");
    setFurnishingFilter("");
    setTypeFilter("");
    setAvailableByFilter("");
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProperty) return;
    setRequestError(null);
    setRequestSuccess(null);

    if (!isAuthenticated) {
      if (isDemoMode) {
        enterDemoMode();
      } else {
        setRequestError("Sign in to connect with the resident host.");
        return;
      }
    }

    const parsed = connectionRequestSchema.safeParse({
      receiverId: selectedProperty.ownerId,
      propertyId: selectedProperty.id,
      message: interestMessage,
    });

    if (!parsed.success) {
      setRequestError(parsed.error.issues[0]?.message ?? "Please check your message.");
      return;
    }

    const res = await sendConnectionRequest({
      receiverId: selectedProperty.ownerId,
      receiverName: selectedProperty.ownerName,
      receiverOccupation: selectedProperty.ownerOccupation,
      receiverCity: selectedProperty.city,
      propertyId: selectedProperty.id,
      propertyTitle: selectedProperty.title,
      message: parsed.data.message,
      compatibilityScore: null,
    });

    if (!res.ok) {
      setRequestError(res.error ?? "Unable to send request.");
      return;
    }

    setRequestSuccess("Interest sent to host! Manage it anytime in Connections.");
    setInterestMessage("");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      {isDemoMode && <DemoModeBanner contextLabel="Property Discovery (Demo Mode)" />}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
            Explore Shared Homes
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
            Rooms & shared apartments across India
          </h1>
          <p className="mt-1 text-sm text-[#4A5562]">
            Demo listings represent realistic Indian rent, deposits, furnishing, and house rules.
            Always inspect properties in person before paying a deposit.
          </p>
        </div>

        <Link href="/properties/create">
          <Button>
            <Plus className="h-4 w-4" />
            Publish a Listing
          </Button>
        </Link>
      </div>

      {/* Filters */}
      <Card>
        <CardContent>
          <div className="mb-3 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter Accommodation
            </span>
            {(cityFilter ||
              localityFilter ||
              maxBudgetFilter ||
              furnishingFilter ||
              typeFilter ||
              availableByFilter) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#1B5E42] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <div>
              <FieldLabel htmlFor="prop-city">City</FieldLabel>
              <Select
                id="prop-city"
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
              >
                <option value="">All cities</option>
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="prop-loc">Locality</FieldLabel>
              <Input
                id="prop-loc"
                placeholder="Indiranagar, Salt Lake..."
                value={localityFilter}
                onChange={(e) => setLocalityFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="prop-budget">Max rent (₹/mo)</FieldLabel>
              <Input
                id="prop-budget"
                type="number"
                step={1000}
                placeholder="e.g. 20000"
                value={maxBudgetFilter}
                onChange={(e) => setMaxBudgetFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="prop-furn">Furnishing</FieldLabel>
              <Select
                id="prop-furn"
                value={furnishingFilter}
                onChange={(e) => setFurnishingFilter(e.target.value)}
              >
                <option value="">Any furnishing</option>
                {FURNISHING_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="prop-type">Room type</FieldLabel>
              <Select
                id="prop-type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="">Any type</option>
                {ACCOMMODATION_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="prop-date">Available by</FieldLabel>
              <Input
                id="prop-date"
                type="date"
                value={availableByFilter}
                onChange={(e) => setAvailableByFilter(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredProperties.length === 0 ? (
        <EmptyState
          title="No listings match your current filters"
          description="Try raising your monthly rent limit or clearing the locality filter."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isSaved={savedPropertyIds.includes(property.id)}
              onToggleSave={toggleSaveProperty}
              onSelect={(p) => {
                setRequestError(null);
                setRequestSuccess(null);
                setInterestMessage(
                  `Hi ${p.ownerName.split(" ")[0]}, I'm interested in your ${p.locality} room (${formatInr(
                    p.monthlyRentInr
                  )}/mo). Would love to learn more about the flat.`
                );
                setSelectedProperty(p);
              }}
            />
          ))}
        </div>
      )}

      {/* Property Details Modal */}
      {selectedProperty && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141C24]/45 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6E1D8] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {selectedProperty.isDemo ? (
                    <Badge variant="warning">Demo Listing</Badge>
                  ) : (
                    <Badge variant="accent">Community Listing</Badge>
                  )}
                  <Badge variant="outline">{formatFurnishing(selectedProperty.furnishing)}</Badge>
                </div>
                <h2 className="mt-2 text-xl font-semibold text-[#141C24]">
                  {selectedProperty.title}
                </h2>
                <p className="mt-1 flex items-center gap-1 text-sm text-[#1B5E42]">
                  <MapPin className="h-4 w-4" />
                  {selectedProperty.locality}, {selectedProperty.city}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProperty(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#F3EFE9] hover:text-[#141C24] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="overflow-hidden rounded-xl border border-[#E6E1D8] bg-[#F3EFE9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    selectedProperty.images[0]?.imageUrl ||
                    "/images/properties/flat-bengaluru.svg"
                  }
                  alt={selectedProperty.title}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-4 sm:grid-cols-4">
                <div>
                  <span className="text-[11px] uppercase text-[#6E7885]">Monthly Rent</span>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#141C24]">
                    {formatInr(selectedProperty.monthlyRentInr)}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-[#6E7885]">Security Deposit</span>
                  <p className="mt-0.5 font-mono text-base font-semibold text-[#141C24]">
                    {formatInr(selectedProperty.securityDepositInr)}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-[#6E7885]">Available From</span>
                  <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-[#141C24]">
                    <Calendar className="h-3.5 w-3.5 text-[#1B5E42]" />
                    {formatDateShort(selectedProperty.availableFrom)}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] uppercase text-[#6E7885]">Room Setup</span>
                  <p className="mt-0.5 text-sm font-medium text-[#141C24]">
                    {formatAccommodationType(selectedProperty.accommodationType)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#141C24]">About this home</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#4A5562]">
                  {selectedProperty.description}
                </p>
              </div>

              <div className="rounded-xl border border-[#E6E1D8] p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-[#141C24]">
                  <Users className="h-4 w-4 text-[#1B5E42]" />
                  Occupancy & Host
                </p>
                <p className="mt-1 text-xs text-[#4A5562]">
                  {selectedProperty.occupancySummary} • {selectedProperty.availableRooms} of{" "}
                  {selectedProperty.totalBedrooms} rooms available • Hosted by{" "}
                  <strong className="text-[#141C24]">{selectedProperty.ownerName}</strong> (
                  {selectedProperty.ownerOccupation})
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                    Amenities
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedProperty.amenities.map((a) => (
                      <Badge key={a} variant="accent">
                        {a}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                    House Rules
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedProperty.houseRules.length > 0 ? (
                      selectedProperty.houseRules.map((r) => (
                        <Badge key={r} variant="neutral">
                          {r}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-xs text-[#6E7885]">No strict rules listed</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] p-3 text-xs text-[#6E7885]">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E42]" />
                <span>
                  {selectedProperty.isDemo
                    ? "This is a sample demonstration listing, not a verified real-world rental."
                    : "Community-submitted listing. Always visit in person and verify documents before paying a deposit."}
                </span>
              </div>

              <form onSubmit={handleRequestSubmit} className="space-y-3 border-t border-[#E6E1D8] pt-4">
                <FieldLabel htmlFor="prop-interest">Express interest to host</FieldLabel>
                {requestError && <ErrorBanner message={requestError} />}
                {requestSuccess && (
                  <div className="rounded-lg border border-[#C4DFD1] bg-[#EAF3EE] p-3 text-xs font-medium text-[#1B5E42]">
                    {requestSuccess}
                  </div>
                )}
                <Textarea
                  id="prop-interest"
                  value={interestMessage}
                  onChange={(e) => setInterestMessage(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => toggleSaveProperty(selectedProperty.id)}
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedPropertyIds.includes(selectedProperty.id) ? "Saved" : "Save Home"}
                  </Button>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setSelectedProperty(null)}
                    >
                      Close
                    </Button>
                    <Button type="submit">
                      <Send className="h-4 w-4" />
                      Connect with Host
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
