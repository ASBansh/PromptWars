"use client";

import React from "react";
import { Bookmark, Calendar, Check, Home, MapPin, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatAccommodationType, formatDateShort, formatFurnishing, formatInr } from "@/lib/utils/format";
import type { Property } from "@/types";
import { cn } from "@/lib/utils/cn";

export function PropertyCard({
  property,
  isSaved = false,
  onToggleSave,
  onSelect,
  matchReasons,
}: {
  property: Property;
  isSaved?: boolean;
  onToggleSave?: (id: string) => void;
  onSelect?: (property: Property) => void;
  matchReasons?: string[];
}) {
  const coverImage = property.images[0]?.imageUrl || "/images/properties/flat-bengaluru.svg";

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-[0_10px_28px_rgba(20,28,36,0.08)]">
      <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[#E6E1D8] bg-[#F3EFE9]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImage}
          alt={property.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {property.isDemo ? (
            <Badge variant="warning" className="bg-[#FEF6EB]/95 backdrop-blur-xs">
              Demo Listing
            </Badge>
          ) : (
            <Badge variant="accent" className="bg-[#EAF3EE]/95">
              Community Listing
            </Badge>
          )}
          <Badge variant="outline" className="bg-white/95">
            {formatFurnishing(property.furnishing)}
          </Badge>
        </div>

        {onToggleSave && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave(property.id);
            }}
            aria-label={isSaved ? "Remove saved listing" : "Save listing"}
            className={cn(
              "absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer",
              isSaved
                ? "border-[#1B5E42] bg-[#1B5E42] text-white"
                : "border-[#E6E1D8] bg-white/95 text-[#4A5562] hover:text-[#141C24]"
            )}
          >
            <Bookmark className={cn("h-4 w-4", isSaved && "fill-current")} />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="flex items-center gap-1 text-xs font-medium text-[#1B5E42]">
              <MapPin className="h-3.5 w-3.5" />
              {property.locality}, {property.city}
            </p>
            <h3 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[#141C24]">
              {property.title}
            </h3>
          </div>
        </div>

        <div className="mt-3 flex items-baseline gap-3">
          <span className="font-mono text-lg font-semibold text-[#141C24]">
            {formatInr(property.monthlyRentInr)}
            <span className="font-sans text-xs font-normal text-[#6E7885]"> / mo</span>
          </span>
          <span className="text-xs text-[#6E7885]">
            Deposit {formatInr(property.securityDepositInr)}
          </span>
        </div>

        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#4A5562]">
          <span className="inline-flex items-center gap-1">
            <Home className="h-3.5 w-3.5 text-[#6E7885]" />
            {formatAccommodationType(property.accommodationType)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#6E7885]" />
            {property.availableRooms} of {property.totalBedrooms} rooms open
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5 text-[#6E7885]" />
            From {formatDateShort(property.availableFrom)}
          </span>
        </div>

        {matchReasons && matchReasons.length > 0 && (
          <div className="mt-3.5 space-y-1 rounded-lg border border-[#C4DFD1] bg-[#EAF3EE]/60 p-2.5">
            {matchReasons.slice(0, 2).map((reason) => (
              <p key={reason} className="flex items-start gap-1.5 text-xs text-[#1B5E42]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{reason}</span>
              </p>
            ))}
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-1.5">
          {property.amenities.slice(0, 3).map((amenity) => (
            <Badge key={amenity} variant="neutral">
              {amenity}
            </Badge>
          ))}
          {property.amenities.length > 3 && (
            <Badge variant="outline">+{property.amenities.length - 3} more</Badge>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between border-t border-[#E6E1D8] pt-3 text-xs">
            <span className="text-[#4A5562] truncate max-w-[65%]">
              Host: <strong className="font-medium text-[#141C24]">{property.ownerName}</strong>
            </span>
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(property)}
                className="font-semibold text-[#1B5E42] hover:underline cursor-pointer"
              >
                View details →
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
