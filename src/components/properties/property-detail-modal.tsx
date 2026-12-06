"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Flag,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { ReportBlockModal } from "@/components/safety/report-block-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldLabel, Textarea } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/states";
import {
  formatAccommodationType,
  formatDateShort,
  formatFurnishing,
  formatInr,
} from "@/lib/utils/format";
import { connectionRequestSchema } from "@/lib/validations/schemas";
import type { Property } from "@/types";

export function PropertyDetailModal({
  property,
  onClose,
}: {
  property: Property | null;
  onClose: () => void;
}) {
  if (!property) return null;
  return (
    <PropertyDetailModalContent
      key={property.id}
      property={property}
      onClose={onClose}
    />
  );
}

function PropertyDetailModalContent({
  property,
  onClose,
}: {
  property: Property;
  onClose: () => void;
}) {
  const {
    profile,
    connections,
    savedPropertyIds,
    toggleSaveProperty,
    isAuthenticated,
    isDemoMode,
    enterDemoMode,
    sendConnectionRequest,
  } = useRoomie();

  const [activeImgIndex, setActiveImgIndex] = useState(0);
  const [interestMessage, setInterestMessage] = useState(
    `Hi ${property.ownerName.split(" ")[0]}, I'm interested in your ${property.locality} room (${formatInr(
      property.monthlyRentInr
    )}/mo). Would love to learn more about the flat.`
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSuccess, setRequestSuccess] = useState<string | null>(null);
  const [safetyOpen, setSafetyOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !safetyOpen) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [safetyOpen, onClose]);

  const images =
    property.images.length > 0
      ? property.images
      : [
          {
            id: "fallback",
            propertyId: property.id,
            imageUrl: "/images/properties/flat-bengaluru.svg",
            sortOrder: 0,
          },
        ];
  const currentImage = images[Math.min(activeImgIndex, images.length - 1)];

  const isOwner = Boolean(profile && property.ownerId === profile.id);
  const existingConnection = profile
    ? connections.find(
        (c) =>
          c.status !== "rejected" &&
          ((c.senderId === profile.id && c.receiverId === property.ownerId) ||
            (c.receiverId === profile.id && c.senderId === property.ownerId))
      )
    : undefined;

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      receiverId: property.ownerId,
      propertyId: property.id,
      message: interestMessage,
    });

    if (!parsed.success) {
      setRequestError(parsed.error.issues[0]?.message ?? "Please check your message.");
      return;
    }

    const res = await sendConnectionRequest({
      receiverId: property.ownerId,
      receiverName: property.ownerName,
      receiverOccupation: property.ownerOccupation,
      receiverCity: property.city,
      propertyId: property.id,
      propertyTitle: property.title,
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
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#141C24]/45 p-4 backdrop-blur-[1px]"
        role="dialog"
        aria-modal="true"
        aria-label={property.title}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E6E1D8] bg-white p-6 shadow-xl">
          <div className="flex items-start justify-between gap-4 border-b border-[#E6E1D8] pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {property.isDemo ? (
                  <Badge variant="warning">Demo Listing</Badge>
                ) : (
                  <Badge variant="accent">Community Listing</Badge>
                )}
                <Badge variant="outline">{formatFurnishing(property.furnishing)}</Badge>
                {property.status !== "active" && (
                  <Badge variant="neutral" className="capitalize">
                    {property.status}
                  </Badge>
                )}
              </div>
              <h2 className="mt-2 text-xl font-semibold text-[#141C24]">{property.title}</h2>
              <p className="mt-1 flex items-center gap-1 text-sm text-[#1B5E42]">
                <MapPin className="h-4 w-4" />
                {property.locality}, {property.city}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {!isOwner && (
                <button
                  type="button"
                  onClick={() => setSafetyOpen(true)}
                  aria-label="Report listing or block host"
                  title="Report or block"
                  className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#FEF3F2] hover:text-[#B42318] cursor-pointer"
                >
                  <Flag className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#F3EFE9] hover:text-[#141C24] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-5">
            {/* Image Gallery */}
            <div className="space-y-2">
              <div className="relative overflow-hidden rounded-xl border border-[#E6E1D8] bg-[#F3EFE9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentImage.imageUrl}
                  alt={currentImage.caption || property.title}
                  className="aspect-[16/9] w-full object-cover"
                />
                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveImgIndex((i) => (i - 1 + images.length) % images.length)
                      }
                      aria-label="Previous photo"
                      className="absolute top-1/2 left-2.5 -translate-y-1/2 rounded-full border border-[#E6E1D8] bg-white/90 p-1.5 text-[#141C24] shadow-xs hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveImgIndex((i) => (i + 1) % images.length)}
                      aria-label="Next photo"
                      className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full border border-[#E6E1D8] bg-white/90 p-1.5 text-[#141C24] shadow-xs hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveImgIndex(idx)}
                      className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border cursor-pointer ${
                        idx === activeImgIndex
                          ? "border-[#1B5E42] ring-2 ring-[#1B5E42]/25"
                          : "border-[#E6E1D8] opacity-75 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.imageUrl}
                        alt={`Thumbnail ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] p-4 sm:grid-cols-4">
              <div>
                <span className="text-[11px] uppercase text-[#6E7885]">Monthly Rent</span>
                <p className="mt-0.5 font-mono text-base font-semibold text-[#141C24]">
                  {formatInr(property.monthlyRentInr)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase text-[#6E7885]">Security Deposit</span>
                <p className="mt-0.5 font-mono text-base font-semibold text-[#141C24]">
                  {formatInr(property.securityDepositInr)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase text-[#6E7885]">Available From</span>
                <p className="mt-0.5 flex items-center gap-1 text-sm font-medium text-[#141C24]">
                  <Calendar className="h-3.5 w-3.5 text-[#1B5E42]" />
                  {formatDateShort(property.availableFrom)}
                </p>
              </div>
              <div>
                <span className="text-[11px] uppercase text-[#6E7885]">Room Setup</span>
                <p className="mt-0.5 text-sm font-medium text-[#141C24]">
                  {formatAccommodationType(property.accommodationType)}
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#141C24]">About this home</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#4A5562]">
                {property.description}
              </p>
            </div>

            <div className="rounded-xl border border-[#E6E1D8] p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-[#141C24]">
                <Users className="h-4 w-4 text-[#1B5E42]" />
                Occupancy & Host
              </p>
              <p className="mt-1 text-xs text-[#4A5562]">
                {property.occupancySummary} • {property.availableRooms} of{" "}
                {property.totalBedrooms} rooms available • Hosted by{" "}
                <strong className="text-[#141C24]">{property.ownerName}</strong> (
                {property.ownerOccupation})
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                  Amenities
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {property.amenities.map((a) => (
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
                  {property.houseRules.length > 0 ? (
                    property.houseRules.map((r) => (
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
                {property.isDemo
                  ? "Sample demonstration listing, not a verified real-world rental. Private phone numbers are never exposed automatically."
                  : "Community-submitted listing (not externally verified). Always visit in person and inspect rental documents before paying a deposit."}
              </span>
            </div>

            {isOwner ? (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6E1D8] pt-4">
                <p className="text-xs text-[#4A5562]">This is your published listing.</p>
                <div className="flex gap-2">
                  <Button type="button" variant="ghost" onClick={onClose}>
                    Close
                  </Button>
                  <Link href={`/properties/create?edit=${property.id}`} onClick={onClose}>
                    <Button variant="secondary">
                      <Edit3 className="h-4 w-4" />
                      Edit Listing
                    </Button>
                  </Link>
                </div>
              </div>
            ) : existingConnection?.status === "accepted" ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E6E1D8] pt-4">
                <p className="text-xs font-medium text-[#1B5E42]">
                  You are connected with {property.ownerName}.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => toggleSaveProperty(property.id)}
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedPropertyIds.includes(property.id) ? "Saved" : "Save Home"}
                  </Button>
                  <Link
                    href={`/messages?connectionId=${existingConnection.id}`}
                    onClick={onClose}
                  >
                    <Button>
                      <MessageSquare className="h-4 w-4" />
                      Open Chat
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleRequestSubmit}
                className="space-y-3 border-t border-[#E6E1D8] pt-4"
              >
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
                    onClick={() => toggleSaveProperty(property.id)}
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedPropertyIds.includes(property.id) ? "Saved" : "Save Home"}
                  </Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                      Close
                    </Button>
                    <Button type="submit">
                      <Send className="h-4 w-4" />
                      Connect with Host
                    </Button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <ReportBlockModal
        isOpen={safetyOpen}
        onClose={() => setSafetyOpen(false)}
        targetLabel={property.ownerName}
        reportedUserId={property.ownerId}
        propertyId={property.id}
        onBlocked={onClose}
      />
    </>
  );
}
