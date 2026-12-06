"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, PlayCircle, ShieldAlert } from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FieldLabel, Input } from "@/components/ui/input";
import { ErrorBanner } from "@/components/ui/states";
import { signupSchema } from "@/lib/validations/schemas";

export default function SignupPage() {
  const router = useRouter();
  const { isSupabaseEnabled, isDemoMode, signupWithSupabase, enterDemoMode } = useRoomie();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [confirm18Plus, setConfirm18Plus] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setConfirmationMessage(null);

    const parsed = signupSchema.safeParse({
      fullName,
      email,
      password,
      confirmPassword,
      confirm18Plus,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please review your details.");
      return;
    }

    if (!isSupabaseEnabled) {
      setError(
        "Supabase credentials are not configured, so a real user account cannot be created right now. Click 'Start Demo Session' below to test onboarding locally."
      );
      return;
    }

    setSubmitting(true);
    const res = await signupWithSupabase(
      parsed.data.email,
      parsed.data.password,
      parsed.data.fullName
    );
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? "Unable to create account.");
      return;
    }

    if (res.needsEmailConfirmation) {
      setConfirmationMessage(
        "Account created! Check your inbox for the verification link, then sign in to complete onboarding."
      );
      return;
    }

    router.push("/onboarding");
  };

  const handleDemoSignup = () => {
    enterDemoMode(fullName.trim() || undefined, email.trim() || undefined);
    router.push("/onboarding");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <Card>
        <CardContent className="space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              18+ Adult Community
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#141C24]">
              Create your Roomie account
            </h1>
            <p className="mt-1.5 text-sm text-[#4A5562]">
              Set up your lifestyle profile to match with compatible flatmates across India.
            </p>
          </div>

          {isDemoMode && (
            <div className="rounded-lg border border-[#F4DFC1] bg-[#FEF6EB] p-3.5 text-xs text-[#7A460D]">
              <div className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#9A5B13]" />
                <div>
                  <p className="font-semibold">Demo Mode Notice</p>
                  <p className="mt-1 leading-relaxed">
                    No Supabase backend is connected. We will not pretend to register a real
                    account—use Demo Mode to walk through onboarding and matching locally.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleDemoSignup}
                className="mt-3 w-full bg-white"
              >
                <PlayCircle className="h-4 w-4 text-[#1B5E42]" />
                Start Demo Session & Onboarding
              </Button>
            </div>
          )}

          {error && <ErrorBanner message={error} />}

          {confirmationMessage && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#C4DFD1] bg-[#EAF3EE] p-4 text-sm text-[#1B5E42]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{confirmationMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <FieldLabel htmlFor="signup-name">Full name</FieldLabel>
              <Input
                id="signup-name"
                type="text"
                placeholder="e.g. Priya Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>

            <div>
              <FieldLabel htmlFor="signup-email">Email address</FieldLabel>
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <FieldLabel htmlFor="signup-password">Password</FieldLabel>
              <div className="relative">
                <Input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="8+ chars with letters & numbers"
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

            <div>
              <FieldLabel htmlFor="signup-confirm">Confirm password</FieldLabel>
              <Input
                id="signup-confirm"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] p-3 text-xs text-[#4A5562] cursor-pointer">
              <input
                type="checkbox"
                checked={confirm18Plus}
                onChange={(e) => setConfirm18Plus(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D2CBC0] accent-[#1B5E42]"
              />
              <span>
                I confirm that I am <strong className="text-[#141C24]">18 years or older</strong> and
                agree to Roomie&apos;s{" "}
                <Link href="/terms" className="text-[#1B5E42] underline">
                  Terms & Safety Charter
                </Link>
                .
              </span>
            </label>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-[#4A5562]">
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-[#1B5E42] hover:underline">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
