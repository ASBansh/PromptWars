"use client";

import React, { useEffect, useState } from "react";
import { Ban, Flag, Loader2, ShieldAlert, X } from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { FieldLabel, Select, Textarea } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/states";
import { REPORT_REASONS } from "@/config/constants";
import { reportSchema } from "@/lib/validations/schemas";
import type { ReportReason } from "@/types";

export function ReportBlockModal({
  isOpen,
  onClose,
  targetLabel,
  reportedUserId,
  propertyId,
  onBlocked,
}: {
  isOpen: boolean;
  onClose: () => void;
  targetLabel: string;
  reportedUserId?: string | null;
  propertyId?: string | null;
  onBlocked?: () => void;
}) {
  const { isAuthenticated, isDemoMode, enterDemoMode, submitReport, blockUser } = useRoomie();

  const [reason, setReason] = useState<ReportReason>("spam_or_broker");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [blocking, setBlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ensureAuth = () => {
    if (isAuthenticated) return true;
    if (isDemoMode) {
      enterDemoMode();
      return true;
    }
    setError("Please sign in to submit a safety report or block a member.");
    return false;
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    if (!ensureAuth()) return;

    const parsed = reportSchema.safeParse({
      reportedUserId: reportedUserId ?? null,
      propertyId: propertyId ?? null,
      reason,
      details,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review your report details.");
      return;
    }

    setSubmitting(true);
    const res = await submitReport(parsed.data);
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Unable to submit report.");
      return;
    }

    setSuccess(
      isDemoMode
        ? "Safety report recorded locally in Demo Mode."
        : "Report submitted. Thank you for helping keep Roomie respectful and 18+ safe."
    );
    setDetails("");
  };

  const handleBlock = async () => {
    if (!reportedUserId) return;
    setError(null);
    setSuccess(null);
    if (!ensureAuth()) return;

    setBlocking(true);
    const res = await blockUser(reportedUserId);
    setBlocking(false);
    if (!res.ok) {
      setError(res.error ?? "Unable to block user.");
      return;
    }
    onBlocked?.();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#141C24]/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Safety options for ${targetLabel}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E6E1D8] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#E6E1D8] pb-3.5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9A5B13]">
              <ShieldAlert className="h-3.5 w-3.5" />
              Trust & Safety
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#141C24]">
              Report or Block {targetLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close safety dialog"
            className="rounded-lg p-1.5 text-[#6E7885] hover:bg-[#F3EFE9] hover:text-[#141C24] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {error && <ErrorBanner message={error} />}
          {success && (
            <div className="rounded-lg border border-[#C4DFD1] bg-[#EAF3EE] p-3 text-xs font-medium text-[#1B5E42]">
              {success}
            </div>
          )}

          <form onSubmit={handleReport} className="space-y-3">
            <div>
              <FieldLabel htmlFor="safety-reason">Reason</FieldLabel>
              <Select
                id="safety-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value as ReportReason)}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </Select>
            </div>

            <div>
              <FieldLabel htmlFor="safety-details">Details</FieldLabel>
              <Textarea
                id="safety-details"
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Share what happened or what seems inaccurate (at least 10 characters)..."
              />
            </div>

            <Button type="submit" variant="secondary" className="w-full" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Flag className="h-4 w-4 text-[#9A5B13]" />
              )}
              Submit Report
            </Button>
          </form>

          {reportedUserId && (
            <div className="border-t border-[#E6E1D8] pt-4">
              <p className="text-xs leading-relaxed text-[#4A5562]">
                Blocking hides this member&apos;s profile and listings from your discovery feed and
                prevents direct messages.
              </p>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleBlock}
                disabled={blocking}
                className="mt-2.5 w-full"
              >
                {blocking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                Block {targetLabel}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
