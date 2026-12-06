import Link from "next/link";
import { AlertCircle, Inbox, Loader2, ShieldAlert } from "lucide-react";
import { Button } from "./button";
import { Card, CardContent } from "./card";

export function LoadingState({ label = "Loading Roomie..." }: { label?: string }) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-[#E6E1D8] bg-white/70 p-8 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-[#1B5E42]" />
      <p className="text-sm font-medium text-[#4A5562]">{label}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="border-dashed bg-[#FAF8F5]">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#E6E1D8] bg-white text-[#4A5562]">
          <Inbox className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold text-[#141C24]">{title}</h3>
        <p className="mt-1.5 max-w-md text-sm text-[#4A5562]">{description}</p>
        {actionLabel && actionHref && (
          <Link href={actionHref} className="mt-5">
            <Button variant="secondary" size="sm">
              {actionLabel}
            </Button>
          </Link>
        )}
        {actionLabel && onAction && !actionHref && (
          <Button variant="secondary" size="sm" onClick={onAction} className="mt-5">
            {actionLabel}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl border border-[#F7D4D1] bg-[#FEF3F2] p-4 text-sm text-[#B42318]">
      <div className="flex items-start gap-2.5">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 text-xs font-semibold underline hover:no-underline cursor-pointer"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export function DemoModeBanner({
  contextLabel = "Development / Demo Mode",
}: {
  contextLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F4DFC1] bg-[#FEF6EB] px-3.5 py-2 text-xs text-[#7A460D]">
      <div className="flex items-center gap-2">
        <ShieldAlert className="h-4 w-4 shrink-0 text-[#9A5B13]" />
        <span>
          <strong className="font-semibold">{contextLabel}:</strong> Supabase credentials are not configured.
          Listings and profiles shown here are clearly labelled sample data stored locally in your browser.
        </span>
      </div>
      <Link href="/assistant" className="font-semibold text-[#1B5E42] underline underline-offset-2">
        Try AI Search
      </Link>
    </div>
  );
}
