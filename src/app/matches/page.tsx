"use client";

import React, { useState } from "react";
import { Check, Clock, MessageSquareHeart, X } from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DemoModeBanner, EmptyState, ErrorBanner } from "@/components/ui/states";
import { formatDateShort, getInitials } from "@/lib/utils/format";

export default function MatchesPage() {
  const { profile, connections, isDemoMode, respondToConnection } = useRoomie();
  const [actionError, setActionError] = useState<string | null>(null);

  const incomingPending = connections.filter(
    (c) => profile && c.receiverId === profile.id && c.status === "pending"
  );
  const sentRequests = connections.filter((c) => profile && c.senderId === profile.id);
  const acceptedConnections = connections.filter((c) => c.status === "accepted");

  const handleRespond = async (id: string, status: "accepted" | "rejected") => {
    setActionError(null);
    const res = await respondToConnection(id, status);
    if (!res.ok) {
      setActionError(res.error ?? "Unable to update connection request.");
    }
  };

  return (
    <ProtectedGate
      title="Sign in to manage your connections"
      description="Review incoming introductions, track sent requests, and view your accepted flatmate connections."
    >
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {isDemoMode && <DemoModeBanner contextLabel="Connections (Demo Mode)" />}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              Connections
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24]">
              Flatmate & Host Introductions
            </h1>
            <p className="mt-1 text-sm text-[#4A5562]">
              Accept or decline incoming requests. Direct real-time messaging will be added in the
              next development phase.
            </p>
          </div>
        </div>

        {actionError && <ErrorBanner message={actionError} />}

        {/* Incoming Requests */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[#141C24]">
              Incoming Requests ({incomingPending.length})
            </h2>
          </div>

          {incomingPending.length === 0 ? (
            <EmptyState
              title="No pending incoming requests"
              description="When another Roomie member wants to team up or apply for your room, their introduction appears here."
              actionLabel="Browse flatmates"
              actionHref="/flatmates"
            />
          ) : (
            <div className="space-y-3">
              {incomingPending.map((req) => (
                <Card key={req.id}>
                  <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1B5E42] text-xs font-semibold text-white">
                        {getInitials(req.senderName)}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-[#141C24]">
                            {req.senderName}
                          </h3>
                          {req.compatibilityScore !== null && (
                            <Badge variant="accent" className="font-mono">
                              {req.compatibilityScore}% est. fit
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-[#6E7885]">
                          {req.senderOccupation} • {req.senderCity} • Sent{" "}
                          {formatDateShort(req.createdAt)}
                        </p>
                        <p className="text-sm text-[#4A5562]">{req.message}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => handleRespond(req.id, "rejected")}
                      >
                        <X className="h-3.5 w-3.5" />
                        Decline
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleRespond(req.id, "accepted")}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Accept
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Accepted Connections */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#141C24]">
            Accepted Connections ({acceptedConnections.length})
          </h2>

          {acceptedConnections.length === 0 ? (
            <EmptyState
              title="No accepted connections yet"
              description="Accept an incoming introduction or connect with compatible flatmates to build your shortlist."
              actionLabel="Explore flatmates"
              actionHref="/flatmates"
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {acceptedConnections.map((conn) => {
                const isSelfSender = profile && conn.senderId === profile.id;
                const peerName = isSelfSender ? conn.receiverName : conn.senderName;
                const peerOcc = isSelfSender ? conn.receiverOccupation : conn.senderOccupation;
                const peerCity = isSelfSender ? conn.receiverCity : conn.senderCity;

                return (
                  <Card key={conn.id} className="border-[#C4DFD1] bg-[#EAF3EE]/25">
                    <CardContent className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B5E42] text-xs font-semibold text-white">
                            {getInitials(peerName)}
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-[#141C24]">{peerName}</h3>
                            <p className="text-xs text-[#4A5562]">
                              {peerOcc} • {peerCity}
                            </p>
                          </div>
                        </div>
                        <Badge variant="accent">Connected</Badge>
                      </div>
                      {conn.propertyTitle && (
                        <p className="text-xs font-medium text-[#1B5E42]">
                          Listing: {conn.propertyTitle}
                        </p>
                      )}
                      <p className="text-xs leading-relaxed text-[#4A5562]">{conn.message}</p>
                      <p className="inline-flex items-center gap-1.5 text-[11px] text-[#6E7885]">
                        <MessageSquareHeart className="h-3.5 w-3.5 text-[#1B5E42]" />
                        In-app messaging arrives in Phase 2
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Sent Requests */}
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-[#141C24]">
            Sent Requests ({sentRequests.length})
          </h2>

          {sentRequests.length === 0 ? (
            <EmptyState
              title="No sent requests yet"
              description="Browse compatible flatmates or shared homes and send a thoughtful introduction."
              actionLabel="Explore homes"
              actionHref="/properties"
            />
          ) : (
            <div className="space-y-3">
              {sentRequests.map((req) => (
                <Card key={req.id}>
                  <CardContent className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#141C24]">
                          To: {req.receiverName}
                        </h3>
                        <Badge
                          variant={
                            req.status === "accepted"
                              ? "accent"
                              : req.status === "rejected"
                                ? "danger"
                                : "neutral"
                          }
                        >
                          {req.status === "pending" && <Clock className="h-3 w-3" />}
                          {req.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-[#6E7885]">
                        {req.receiverOccupation} • {req.receiverCity}
                        {req.propertyTitle ? ` • Re: ${req.propertyTitle}` : ""}
                      </p>
                      <p className="text-sm text-[#4A5562]">{req.message}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </ProtectedGate>
  );
}
