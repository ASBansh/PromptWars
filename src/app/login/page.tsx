"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, PlayCircle, ShieldAlert } from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/states";
import { loginSchema } from "@/lib/validations/schemas";

export default function LoginPage() {
  const router = useRouter();
  const { isSupabaseEnabled, isDemoMode, loginWithSupabase, enterDemoMode } = useRoomie();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please check your credentials.");
      return;
    }

    if (!isSupabaseEnabled) {
      setError(
        "Supabase credentials are not configured, so real email/password sign-in is unavailable. Use Demo Mode below or configure NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
      return;
    }

    setSubmitting(true);
    const res = await loginWithSupabase(parsed.data.email, parsed.data.password);
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Unable to sign in.");
      return;
    }
    router.push("/dashboard");
  };

  const handleDemoEnter = () => {
    enterDemoMode(undefined, email.trim() || undefined);
    router.push("/dashboard");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card>
        <CardContent className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              Welcome back
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24]">
              Log in to Roomie
            </h1>
            <p className="mt-1.5 text-sm text-[#4A5562]">
              Access your compatibility matches, saved homes, and connection requests.
            </p>
          </div>

          {isDemoMode && (
            <div className="rounded-lg border border-[#F4DFC1] bg-[#FEF6EB] p-3.5 text-xs text-[#7A460D]">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B13]" />
                <div>
                  <p className="font-semibold">Development / Demo Mode Active</p>
                  <p className="mt-1 leading-relaxed">
                    Supabase is not connected yet. Real account sign-in is disabled; you can preview
                    the full product safely in local Demo Mode.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDemoEnter}
                className="mt-3 w-full bg-white"
              >
                <PlayCircle className="h-4 w-4 text-[#1B5E42]" />
                Continue in Demo Mode
              </Button>
            </div>
          )}

          {error && <ErrorBanner message={error} />}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <FieldLabel htmlFor="login-email">Email address</FieldLabel>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Minimum 8 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#6E7885] hover:text-[#141C24] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Log in with Email
            </Button>
          </form>

          <p className="text-center text-sm text-[#4A5562]">
            New to Roomie?{" "}
            <Link href="/signup" className="font-semibold text-[#1B5E42] hover:underline">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
