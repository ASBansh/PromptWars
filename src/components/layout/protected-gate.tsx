"use client";

import React from "react";
import Link from "next/link";
import { Lock, PlayCircle } from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/states";

export function ProtectedGate({
  title = "Sign in to access your Roomie workspace",
  description = "Your profile, compatibility matches, listings, and connection requests require an active session.",
  children,
}: {
  title?: string;
  description?: string;
  children: React.ReactNode;
}) {
  const { isLoading, isAuthenticated, isDemoMode, enterDemoMode } = useRoomie();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingState label="Checking your Roomie session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <Card>
          <CardContent className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-[#E6E1D8] bg-[#FAF8F5] text-[#1B5E42]">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-[#141C24]">{title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">{description}</p>

            <div className="mt-6 flex flex-col gap-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/login">
                  <Button variant="secondary" className="w-full">
                    Log in
                  </Button>
                </Link>
                <Link href="/signup">
                  <Button className="w-full">Create account</Button>
                </Link>
              </div>

              {isDemoMode && (
                <div className="mt-3 rounded-lg border border-[#F4DFC1] bg-[#FEF6EB] p-3.5 text-left">
                  <p className="text-xs font-medium text-[#7A460D]">
                    Development / Demo Mode available
                  </p>
                  <p className="mt-1 text-xs text-[#7A460D]/90">
                    Supabase credentials are not configured yet. Explore the full application with
                    local demo data without creating a real account.
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => enterDemoMode()}
                    className="mt-3 w-full border-[#D2CBC0] bg-white"
                  >
                    <PlayCircle className="h-4 w-4 text-[#1B5E42]" />
                    Continue in Demo Mode
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
