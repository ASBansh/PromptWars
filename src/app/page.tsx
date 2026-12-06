"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Home,
  Lock,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { JOURNEY_MODES } from "@/config/constants";
import { useRoomie } from "@/components/providers/roomie-provider";
import { PropertyCard } from "@/components/properties/property-card";
import { PropertyDetailModal } from "@/components/properties/property-detail-modal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Property } from "@/types";

export default function LandingPage() {
  const { properties, savedPropertyIds, toggleSaveProperty } = useRoomie();
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const featuredProperties = properties.filter((p) => p.status === "active").slice(0, 3);

  return (
    <div className="bg-[#FAF8F5]">
      {/* Hero Section */}
      <section className="border-b border-[#E6E1D8]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="accent" className="mb-5">
                Compatibility-first shared living in India
              </Badge>
              <h1 className="text-4xl font-semibold tracking-tight text-[#141C24] sm:text-5xl">
                Find your people. Find your place.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4A5562] sm:text-lg">
                Discover compatible flatmates and shared homes that fit your lifestyle, budget
                and way of living.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/flatmates">
                  <Button size="lg">
                    Find Your Flatmate
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/properties">
                  <Button variant="secondary" size="lg">
                    Explore Homes
                  </Button>
                </Link>
                <Link href="/assistant">
                  <Button variant="ghost" size="lg">
                    <Sparkles className="h-4 w-4 text-[#1B5E42]" />
                    Ask AI Assistant
                  </Button>
                </Link>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#6E7885]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E42]" />
                  Deterministic lifestyle matching
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E42]" />
                  18+ adult community
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E42]" />
                  Transparent INR rent & deposits
                </span>
              </div>
            </div>

            {/* Clean Architectural Compatibility Preview Card */}
            <div className="lg:col-span-5">
              <Card className="overflow-hidden border-[#D2CBC0]">
                <div className="border-b border-[#E6E1D8] bg-[#F3EFE9]/70 px-5 py-3.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#4A5562]">
                    Sample Compatibility Snapshot
                  </span>
                  <Badge variant="warning">Demo Preview</Badge>
                </div>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[#141C24]">Rohan Deshmukh</p>
                      <p className="text-xs text-[#4A5562]">
                        Software Engineer • Indiranagar, Bengaluru
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-2xl font-semibold text-[#1B5E42]">94%</span>
                      <p className="text-[11px] text-[#6E7885]">Est. fit</p>
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-[#E6E1D8] pt-3 text-xs">
                    <div className="flex items-center justify-between text-[#4A5562]">
                      <span>Budget overlap (25%)</span>
                      <span className="font-mono font-semibold text-[#141C24]">₹14k–₹19k</span>
                    </div>
                    <div className="flex items-center justify-between text-[#4A5562]">
                      <span>Lifestyle habits (25%)</span>
                      <span className="font-medium text-[#1B5E42]">Veg kitchen • Smoke-free</span>
                    </div>
                    <div className="flex items-center justify-between text-[#4A5562]">
                      <span>Cleanliness & routine (15%)</span>
                      <span className="font-medium text-[#1B5E42]">Structured • Hybrid</span>
                    </div>
                  </div>

                  <p className="rounded-lg bg-[#FAF8F5] p-2.5 text-[11px] text-[#6E7885]">
                    Estimated lifestyle compatibility indicator — zero protected attributes used.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Three User Journeys */}
      <section className="border-b border-[#E6E1D8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              Built around real Indian renting journeys
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
              Three ways to find your next shared home
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {JOURNEY_MODES.map((journey, index) => {
              const icons = [Building2, Home, Users];
              const Icon = icons[index];
              return (
                <Card key={journey.id} className="flex flex-col justify-between bg-[#FAF8F5]">
                  <CardContent className="flex flex-1 flex-col">
                    <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#C4DFD1] bg-[#EAF3EE] text-[#1B5E42]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-[#6E7885]">0{index + 1}</span>
                    <h3 className="mt-1 text-lg font-semibold text-[#141C24]">{journey.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-[#4A5562]">
                      {journey.description}
                    </p>
                    <Link
                      href={journey.href}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1B5E42] hover:underline"
                    >
                      Start this path
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How Roomie Works */}
      <section className="border-b border-[#E6E1D8]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
              How Roomie works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
              Structured preferences before awkward flat visits
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-[#E6E1D8] bg-white p-6">
              <SlidersHorizontal className="h-5 w-5 text-[#1B5E42]" />
              <h3 className="mt-4 text-base font-semibold text-[#141C24]">
                1. Set budget & daily habits
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">
                Complete a calm 3-step onboarding covering INR budget, locality, sleep rhythm,
                cleanliness, food, smoking, and guest preferences.
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E1D8] bg-white p-6">
              <Compass className="h-5 w-5 text-[#1B5E42]" />
              <h3 className="mt-4 text-base font-semibold text-[#141C24]">
                2. Review transparent fit scores
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">
                See both shared habits and potential differences up front—calculated deterministically
                from stated preferences, never guesswork.
              </p>
            </div>
            <div className="rounded-xl border border-[#E6E1D8] bg-white p-6">
              <UserCheck className="h-5 w-5 text-[#1B5E42]" />
              <h3 className="mt-4 text-base font-semibold text-[#141C24]">
                3. Send thoughtful introductions
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4A5562]">
                Connect directly with flatmates or hosts when there is genuine alignment, and manage
                all incoming and sent requests in one place.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Demo Accommodation */}
      <section className="border-b border-[#E6E1D8] bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="warning" className="mb-2">
                Clearly Labelled Demo Listings
              </Badge>
              <h2 className="text-2xl font-semibold tracking-tight text-[#141C24] sm:text-3xl">
                Featured shared homes across India
              </h2>
              <p className="mt-1.5 text-sm text-[#4A5562]">
                Representative sample listings showing Roomie&apos;s rent, deposit, occupancy, and house-rule format.
              </p>
            </div>
            <Link href="/properties">
              <Button variant="secondary">
                Browse all homes
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {featuredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={savedPropertyIds.includes(property.id)}
                onToggleSave={toggleSaveProperty}
                onSelect={setSelectedProperty}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Compatibility Engine & Trust Section */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2">
          <Card>
            <CardContent className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
                Transparent Compatibility Engine
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#141C24]">
                Weighted around what actually matters at home
              </h2>
              <p className="text-sm leading-relaxed text-[#4A5562]">
                Every score between 0 and 100 is computed deterministically across five practical
                dimensions—highlighting both common ground and friction points to discuss early.
              </p>
              <div className="grid grid-cols-2 gap-3 pt-2 text-xs sm:grid-cols-3">
                {[
                  ["Budget Alignment", "25%"],
                  ["Lifestyle Habits", "25%"],
                  ["Location Match", "20%"],
                  ["Cleanliness & Routine", "15%"],
                  ["Accommodation Fit", "15%"],
                ].map(([label, weight]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-[#E6E1D8] bg-[#FAF8F5] p-3"
                  >
                    <p className="font-mono text-base font-semibold text-[#1B5E42]">{weight}</p>
                    <p className="mt-0.5 font-medium text-[#141C24]">{label}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E42]">
                Trust, Safety & Fairness
              </p>
              <h2 className="text-2xl font-semibold tracking-tight text-[#141C24]">
                Built for safe, respectful co-living
              </h2>
              <ul className="space-y-3 text-sm text-[#4A5562]">
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E42]" />
                  <span>
                    <strong className="font-medium text-[#141C24]">18+ Adult Eligibility:</strong>{" "}
                    Confirmed during sign-up and onboarding before participating in discovery.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E42]" />
                  <span>
                    <strong className="font-medium text-[#141C24]">Privacy by Design:</strong>{" "}
                    Supabase Row Level Security isolates personal details and restricts edits to
                    each record&apos;s owner.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B5E42]" />
                  <span>
                    <strong className="font-medium text-[#141C24]">Fair Matching:</strong>{" "}
                    Compatibility excludes protected attributes such as caste, religion, or
                    ethnicity—focusing purely on housing and daily habits.
                  </span>
                </li>
              </ul>
              <div className="pt-2">
                <Link href="/onboarding">
                  <Button>Complete Your Profile</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <PropertyDetailModal
        property={selectedProperty}
        onClose={() => setSelectedProperty(null)}
      />
    </div>
  );
}
