"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Flag,
  Lock,
  MessageSquare,
  Send,
  ShieldCheck,
} from "lucide-react";
import { ProtectedGate } from "@/components/layout/protected-gate";
import { useRoomie } from "@/components/providers/roomie-provider";
import { ReportBlockModal } from "@/components/safety/report-block-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DemoModeBanner, EmptyState, ErrorBanner, LoadingState } from "@/components/ui/states";
import { cn } from "@/lib/utils/cn";
import { formatMessageTimestamp, getInitials } from "@/lib/utils/format";
import { messageSchema } from "@/lib/validations/schemas";

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10">
          <LoadingState label="Loading messages..." />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}

function MessagesContent() {
  const searchParams = useSearchParams();
  const initialConnectionId = searchParams.get("connectionId");

  const {
    profile,
    connections,
    messages,
    blockedUserIds,
    isLoading,
    isDemoMode,
    isSupabaseEnabled,
    sendMessage,
    markConversationRead,
  } = useRoomie();

  const [selectedConnectionId, setSelectedConnectionId] = useState<string | null>(
    initialConnectionId
  );
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialConnectionId));
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [safetyOpen, setSafetyOpen] = useState(false);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const acceptedConversations = useMemo(() => {
    return connections
      .filter((c) => {
        if (c.status !== "accepted") return false;
        if (!profile) return true;
        const peerId = c.senderId === profile.id ? c.receiverId : c.senderId;
        return !blockedUserIds.includes(peerId);
      })
      .map((conn) => {
        const isSelfSender = Boolean(profile && conn.senderId === profile.id);
        const peerId = isSelfSender ? conn.receiverId : conn.senderId;
        const peerName = isSelfSender ? conn.receiverName : conn.senderName;
        const peerOccupation = isSelfSender
          ? conn.receiverOccupation
          : conn.senderOccupation;
        const peerCity = isSelfSender ? conn.receiverCity : conn.senderCity;
        const threadMsgs = messages.filter((m) => m.connectionId === conn.id);
        const lastMsg = threadMsgs[threadMsgs.length - 1] ?? null;
        const unreadCount = profile
          ? threadMsgs.filter((m) => m.senderId !== profile.id && !m.readAt).length
          : 0;
        return {
          conn,
          peerId,
          peerName,
          peerOccupation,
          peerCity,
          lastMsg,
          unreadCount,
        };
      })
      .sort((a, b) => {
        const aTime = new Date(a.lastMsg?.createdAt ?? a.conn.updatedAt).getTime();
        const bTime = new Date(b.lastMsg?.createdAt ?? b.conn.updatedAt).getTime();
        return bTime - aTime;
      });
  }, [connections, profile, blockedUserIds, messages]);

  const activeConversation = useMemo(() => {
    if (acceptedConversations.length === 0) return null;
    if (selectedConnectionId) {
      const exact = acceptedConversations.find((c) => c.conn.id === selectedConnectionId);
      if (exact) return exact;
    }
    return acceptedConversations[0];
  }, [acceptedConversations, selectedConnectionId]);

  const activeMessages = useMemo(() => {
    if (!activeConversation) return [];
    return messages.filter((m) => m.connectionId === activeConversation.conn.id);
  }, [messages, activeConversation]);

  useEffect(() => {
    if (!activeConversation) return;
    if (activeConversation.unreadCount > 0) {
      void markConversationRead(activeConversation.conn.id);
    }
  }, [activeConversation, markConversationRead]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages.length, activeConversation?.conn.id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    setSendError(null);

    const parsed = messageSchema.safeParse({
      connectionId: activeConversation.conn.id,
      body: draft,
    });
    if (!parsed.success) {
      setSendError(parsed.error.issues[0]?.message ?? "Please enter a valid message.");
      return;
    }

    setSending(true);
    const res = await sendMessage(activeConversation.conn.id, parsed.data.body);
    setSending(false);
    if (!res.ok) {
      setSendError(res.error ?? "Unable to send message.");
      return;
    }
    setDraft("");
  };

  return (
    <ProtectedGate
      title="Sign in to access your Roomie messages"
      description="Only accepted flatmate and host connections can message each other here."
    >
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
        {isDemoMode && (
          <DemoModeBanner contextLabel="Direct Messaging (Local Demo Mode)" />
        )}

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              Accepted Connection Chat
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24]">
              Messages
            </h1>
            <p className="mt-1 text-sm text-[#4A5562]">
              {isSupabaseEnabled
                ? "Realtime conversation channel restricted strictly to accepted connections."
                : "Demo conversations persist locally in your browser. Connect Supabase for live Realtime messaging."}
            </p>
          </div>
          <Link href="/matches">
            <Button variant="secondary" size="sm">
              Manage Connections
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <LoadingState label="Loading conversations..." />
        ) : acceptedConversations.length === 0 ? (
          <EmptyState
            title="No active conversations yet"
            description="Only accepted connections can access messaging. Accept a pending request or connect with a compatible flatmate first."
            actionLabel="Go to Connections"
            actionHref="/matches"
          />
        ) : (
          <Card className="overflow-hidden">
            <div className="grid min-h-[540px] md:grid-cols-12">
              {/* Conversation List */}
              <aside
                className={cn(
                  "border-b border-[#E6E1D8] bg-[#FAF8F5] md:col-span-4 md:border-r md:border-b-0",
                  mobileShowThread ? "hidden md:block" : "block"
                )}
              >
                <div className="border-b border-[#E6E1D8] px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                    Conversations ({acceptedConversations.length})
                  </p>
                </div>
                <ul className="divide-y divide-[#E6E1D8]">
                  {acceptedConversations.map((conv) => {
                    const isSelected = activeConversation?.conn.id === conv.conn.id;
                    return (
                      <li key={conv.conn.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedConnectionId(conv.conn.id);
                            setMobileShowThread(true);
                            setSendError(null);
                          }}
                          className={cn(
                            "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer",
                            isSelected ? "bg-[#EAF3EE]/70" : "hover:bg-[#F3EFE9]/70"
                          )}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1B5E42] text-xs font-semibold text-white">
                            {getInitials(conv.peerName)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-[#141C24]">
                                {conv.peerName}
                              </p>
                              {conv.unreadCount > 0 && (
                                <Badge variant="accent">{conv.unreadCount}</Badge>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-[#6E7885]">
                              {conv.peerOccupation} • {conv.peerCity}
                            </p>
                            <p className="mt-1 truncate text-xs text-[#4A5562]">
                              {conv.lastMsg ? conv.lastMsg.body : conv.conn.message}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* Active Chat Thread */}
              {activeConversation && (
                <section
                  className={cn(
                    "flex flex-col md:col-span-8",
                    mobileShowThread ? "flex" : "hidden md:flex"
                  )}
                >
                  {/* Thread Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-[#E6E1D8] bg-white px-5 py-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileShowThread(false)}
                        aria-label="Back to conversations"
                        className="rounded-lg p-1.5 text-[#4A5562] hover:bg-[#F3EFE9] md:hidden cursor-pointer"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1B5E42] text-xs font-semibold text-white">
                        {getInitials(activeConversation.peerName)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="truncate text-sm font-semibold text-[#141C24]">
                            {activeConversation.peerName}
                          </h2>
                          <Badge variant="accent">Accepted</Badge>
                        </div>
                        <p className="truncate text-xs text-[#6E7885]">
                          {activeConversation.peerOccupation} • {activeConversation.peerCity}
                          {activeConversation.conn.propertyTitle
                            ? ` • Re: ${activeConversation.conn.propertyTitle}`
                            : ""}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setSafetyOpen(true)}
                      className="shrink-0 text-xs text-[#6E7885] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Report / Block</span>
                    </Button>
                  </div>

                  {/* Privacy Note */}
                  <div className="flex items-center gap-2 border-b border-[#E6E1D8] bg-[#FAF8F5] px-5 py-2 text-[11px] text-[#6E7885]">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-[#1B5E42]" />
                    <span>
                      Phone numbers and email addresses stay private unless you choose to share
                      them. Always inspect properties in person before paying deposits.
                    </span>
                  </div>

                  {/* Message History */}
                  <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAF8F5]/40 p-5 max-h-[420px]">
                    {/* Original accepted connection intro */}
                    <div className="rounded-xl border border-[#E6E1D8] bg-white p-3 text-xs text-[#4A5562]">
                      <p className="flex items-center gap-1.5 font-semibold text-[#1B5E42]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Connection accepted • Initial introduction
                      </p>
                      <p className="mt-1 leading-relaxed">{activeConversation.conn.message}</p>
                      <p className="mt-1 text-[10px] text-[#6E7885]">
                        {formatMessageTimestamp(activeConversation.conn.createdAt)}
                      </p>
                    </div>

                    {activeMessages.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-10 text-center">
                        <MessageSquare className="h-6 w-6 text-[#6E7885]" />
                        <p className="mt-2 text-sm font-medium text-[#141C24]">
                          Start the conversation
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-[#6E7885]">
                          Introduce your move-in timeline or suggest a daytime apartment visit.
                        </p>
                      </div>
                    ) : (
                      activeMessages.map((msg) => {
                        const isMine = profile ? msg.senderId === profile.id : false;
                        return (
                          <div
                            key={msg.id}
                            className={cn(
                              "flex flex-col",
                              isMine ? "items-end" : "items-start"
                            )}
                          >
                            <div
                              className={cn(
                                "max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs",
                                isMine
                                  ? "rounded-br-sm bg-[#1B5E42] text-white"
                                  : "rounded-bl-sm border border-[#E6E1D8] bg-white text-[#141C24]"
                              )}
                            >
                              {msg.body}
                            </div>
                            <span className="mt-1 px-1 text-[10px] text-[#6E7885]">
                              {formatMessageTimestamp(msg.createdAt)}
                              {isMine && msg.readAt ? " • Read" : ""}
                            </span>
                          </div>
                        );
                      })
                    )}
                    <div ref={threadEndRef} />
                  </div>

                  {/* Composer */}
                  <form
                    onSubmit={handleSend}
                    className="space-y-2 border-t border-[#E6E1D8] bg-white p-4"
                  >
                    {sendError && <ErrorBanner message={sendError} />}
                    <div className="flex items-center gap-2.5">
                      <Input
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={`Message ${activeConversation.peerName.split(" ")[0]}...`}
                        aria-label="Message text"
                        maxLength={1000}
                        disabled={sending}
                        className="flex-1"
                      />
                      <Button type="submit" disabled={sending || !draft.trim()}>
                        <Send className="h-4 w-4" />
                        Send
                      </Button>
                    </div>
                  </form>
                </section>
              )}
            </div>
          </Card>
        )}
      </div>

      {activeConversation && (
        <ReportBlockModal
          isOpen={safetyOpen}
          onClose={() => setSafetyOpen(false)}
          targetLabel={activeConversation.peerName}
          reportedUserId={activeConversation.peerId}
          propertyId={activeConversation.conn.propertyId ?? null}
          onBlocked={() => setSelectedConnectionId(null)}
        />
      )}
    </ProtectedGate>
  );
}
