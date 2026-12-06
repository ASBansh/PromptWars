"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Bookmark, Plus, SlidersHorizontal } from "lucide-react";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailModal } from "@/components/properties/property-detail-modal";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input, Select } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/states";
import {
  ACCOMMODATION_TYPES,
  FURNISHING_OPTIONS,
  INDIAN_CITIES,
} from "@/config/constants";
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

type SortOrder = "newest" | "rent_asc" | "rent_desc";

function PropertiesContent() {
  const searchParams = useSearchParams();
  const initialCity = searchParams.get("city") ?? "";
  const initialPropertyId = searchParams.get("propertyId");
  const initialSaved = searchParams.get("saved") === "1";

  const {
    properties,
    savedPropertyIds,
    toggleSaveProperty,
    isLoading,
    error,
    isDemoMode,
    refreshData,
  } = useRoomie();

  const [cityFilter, setCityFilter] = useState(initialCity);
  const [localityFilter, setLocalityFilter] = useState("");
  const [minBudgetFilter, setMinBudgetFilter] = useState("");
  const [maxBudgetFilter, setMaxBudgetFilter] = useState("");
  const [furnishingFilter, setFurnishingFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [availableByFilter, setAvailableByFilter] = useState("");
  const [savedOnly, setSavedOnly] = useState(initialSaved);
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");

  const [manualSelectedId, setManualSelectedId] = useState<string | null>(initialPropertyId);
  const [dismissedDeepLink, setDismissedDeepLink] = useState(false);

  const selectedProperty = useMemo<Property | null>(() => {
    const targetId = manualSelectedId ?? (!dismissedDeepLink ? initialPropertyId : null);
    if (!targetId) return null;
    return properties.find((p) => p.id === targetId) ?? null;
  }, [manualSelectedId, dismissedDeepLink, initialPropertyId, properties]);

  const activeProperties = useMemo(
    () => properties.filter((prop) => prop.status === "active"),
    [properties]
  );

  const filteredProperties = useMemo(() => {
    const minCap = minBudgetFilter ? Number(minBudgetFilter) : null;
    const maxCap = maxBudgetFilter ? Number(maxBudgetFilter) : null;

    const list = activeProperties.filter((prop) => {
      if (savedOnly && !savedPropertyIds.includes(prop.id)) return false;
      if (cityFilter && prop.city !== cityFilter) return false;
      if (
        localityFilter.trim() &&
        !prop.locality.toLowerCase().includes(localityFilter.trim().toLowerCase()) &&
        !prop.title.toLowerCase().includes(localityFilter.trim().toLowerCase())
      ) {
        return false;
      }
      if (minCap !== null && !Number.isNaN(minCap) && prop.monthlyRentInr < minCap) return false;
      if (maxCap !== null && !Number.isNaN(maxCap) && prop.monthlyRentInr > maxCap) return false;
      if (furnishingFilter && prop.furnishing !== furnishingFilter) return false;
      if (typeFilter && prop.accommodationType !== typeFilter) return false;
      if (availableByFilter && prop.availableFrom > availableByFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortOrder === "rent_asc") return a.monthlyRentInr - b.monthlyRentInr;
      if (sortOrder === "rent_desc") return b.monthlyRentInr - a.monthlyRentInr;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    activeProperties,
    savedOnly,
    savedPropertyIds,
    cityFilter,
    localityFilter,
    minBudgetFilter,
    maxBudgetFilter,
    furnishingFilter,
    typeFilter,
    availableByFilter,
    sortOrder,
  ]);

  const hasActiveFilter = Boolean(
    cityFilter ||
      localityFilter ||
      minBudgetFilter ||
      maxBudgetFilter ||
      furnishingFilter ||
      typeFilter ||
      availableByFilter ||
      savedOnly
  );

  const resetFilters = () => {
    setCityFilter("");
    setLocalityFilter("");
    setMinBudgetFilter("");
    setMaxBudgetFilter("");
    setFurnishingFilter("");
    setTypeFilter("");
    setAvailableByFilter("");
    setSavedOnly(false);
    setSortOrder("newest");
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
            {isDemoMode
              ? "Demo listings represent realistic Indian rent, deposits, furnishing, and house rules. Always inspect properties in person before paying a deposit."
              : "Browse active community room listings with transparent INR rent and deposits. Always inspect homes in person before transferring funds."}
          </p>
        </div>

        <Link href="/properties/create">
          <Button>
            <Plus className="h-4 w-4" />
            Publish a Listing
          </Button>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={refreshData} />}

      {/* Filters */}
      <Card>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Filter Accommodation
            </span>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSavedOnly((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  savedOnly
                    ? "border-[#1B5E42] bg-[#EAF3EE] text-[#1B5E42]"
                    : "border-[#E6E1D8] bg-[#FAF8F5] text-[#4A5562] hover:bg-[#F3EFE9]"
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${savedOnly ? "fill-current" : ""}`} />
                Saved only ({savedPropertyIds.length})
              </button>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#1B5E42] hover:underline cursor-pointer"
                >
                  Reset filters
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
              <FieldLabel htmlFor="prop-loc">Locality or title</FieldLabel>
              <Input
                id="prop-loc"
                placeholder="Indiranagar, Salt Lake..."
                value={localityFilter}
                onChange={(e) => setLocalityFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="prop-min-budget">Min rent (₹/mo)</FieldLabel>
              <Input
                id="prop-min-budget"
                type="number"
                step={1000}
                min={0}
                placeholder="e.g. 8000"
                value={minBudgetFilter}
                onChange={(e) => setMinBudgetFilter(e.target.value)}
              />
            </div>

            <div>
              <FieldLabel htmlFor="prop-budget">Max rent (₹/mo)</FieldLabel>
              <Input
                id="prop-budget"
                type="number"
                step={1000}
                min={0}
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

            <div>
              <FieldLabel htmlFor="prop-sort">Sort by</FieldLabel>
              <Select
                id="prop-sort"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              >
                <option value="newest">Newest listings</option>
                <option value="rent_asc">Rent: Low to High</option>
                <option value="rent_desc">Rent: High to Low</option>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-between text-xs text-[#6E7885]">
        <span>
          Showing {filteredProperties.length} of {activeProperties.length} active listing(s)
        </span>
      </div>

      {isLoading ? (
        <LoadingState label="Loading shared homes..." />
      ) : filteredProperties.length === 0 ? (
        <EmptyState
          title={
            savedOnly && savedPropertyIds.length === 0
              ? "No saved homes yet"
              : "No listings match your current filters"
          }
          description={
            savedOnly && savedPropertyIds.length === 0
              ? "Bookmark listings you like to compare rent, deposits, and house rules later."
              : "Try raising your monthly rent limit or clearing one of the filters."
          }
          actionLabel={hasActiveFilter ? "Reset filters" : "Publish a Listing"}
          onAction={hasActiveFilter ? resetFilters : undefined}
          actionHref={hasActiveFilter ? undefined : "/properties/create"}
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isSaved={savedPropertyIds.includes(property.id)}
              onToggleSave={toggleSaveProperty}
              onSelect={(p) => setManualSelectedId(p.id)}
            />
          ))}
        </div>
      )}

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => {
          setManualSelectedId(null);
          setDismissedDeepLink(true);
        }}
      />
    </div>
  );
}
