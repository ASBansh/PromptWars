"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareHeart,
  Plus,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { useRoomie } from "@/components/providers/roomie-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import { getInitials } from "@/lib/utils/format";

export function RoomieLogo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1B5E42] text-white shadow-[0_1px_2px_rgba(20,28,36,0.12)] transition-transform group-hover:scale-[1.02]">
        <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.1">
          <path d="M3 10.5L12 3l9 7.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6.5 9.5V20h11V9.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10 20v-5.5a2 2 0 0 1 4 0V20" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-base font-semibold tracking-tight text-[#141C24]">Roomie</span>
        <span className="hidden text-[11px] font-medium text-[#6E7885] sm:inline">India</span>
      </div>
    </Link>
  );
}

const NAV_ITEMS = [
  { href: "/flatmates", label: "Flatmates", icon: Users },
  { href: "/properties", label: "Homes", icon: Home },
  { href: "/assistant", label: "AI Assistant", icon: Sparkles },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/matches", label: "Connections", icon: MessageSquareHeart },
  { href: "/messages", label: "Messages", icon: MessageSquare },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, isDemoMode, profile, connections, messages, logout } = useRoomie();

  const pendingIncomingCount = isAuthenticated && profile
    ? connections.filter((c) => c.receiverId === profile.id && c.status === "pending").length
    : 0;

  const acceptedIds = new Set(
    connections.filter((c) => c.status === "accepted").map((c) => c.id)
  );
  const unreadMessagesCount = isAuthenticated && profile
    ? messages.filter(
        (m) => acceptedIds.has(m.connectionId) && m.senderId !== profile.id && !m.readAt
      ).length
    : 0;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E1D8] bg-[#FAF8F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <RoomieLogo />
          {isDemoMode && (
            <Badge variant="warning" className="hidden lg:inline-flex">
              Demo Mode
            </Badge>
          )}
        </div>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href + "/"));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EAF3EE] text-[#1B5E42]"
                    : "text-[#4A5562] hover:bg-[#F3EFE9] hover:text-[#141C24]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
                {item.href === "/matches" && pendingIncomingCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1B5E42] px-1 text-[10px] font-semibold text-white">
                    {pendingIncomingCount}
                  </span>
                )}
                {item.href === "/messages" && unreadMessagesCount > 0 && (
                  <span className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1B5E42] px-1 text-[10px] font-semibold text-white">
                    {unreadMessagesCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          {isAuthenticated ? (
            <>
              <Link href="/properties/create">
                <Button variant="secondary" size="sm">
                  <Plus className="h-3.5 w-3.5" />
                  List a Room
                </Button>
              </Link>
              <Link
                href="/profile"
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-sm font-medium transition-colors",
                  pathname === "/profile"
                    ? "border-[#C4DFD1] bg-[#EAF3EE] text-[#1B5E42]"
                    : "border-[#E6E1D8] bg-white text-[#141C24] hover:bg-[#F3EFE9]"
                )}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#1B5E42] text-[11px] font-semibold text-white">
                  {getInitials(profile?.fullName || "RM")}
                </span>
                <span className="max-w-[110px] truncate">
                  {profile?.fullName?.split(" ")[0] || "Profile"}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4A5562] hover:bg-[#F3EFE9] hover:text-[#141C24] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Log in
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm">Get Started</Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E1D8] bg-white text-[#141C24] md:hidden cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#E6E1D8] bg-[#FAF8F5] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href + "/"));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-[#EAF3EE] text-[#1B5E42]"
                      : "text-[#4A5562] hover:bg-[#F3EFE9]"
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {item.href === "/matches" && pendingIncomingCount > 0 && (
                    <Badge variant="accent">{pendingIncomingCount} new</Badge>
                  )}
                  {item.href === "/messages" && unreadMessagesCount > 0 && (
                    <Badge variant="accent">{unreadMessagesCount} unread</Badge>
                  )}
                </Link>
              );
            })}
            <Link
              href="/onboarding"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-[#4A5562] hover:bg-[#F3EFE9]"
            >
              <Compass className="h-4 w-4" />
              Preferences & Onboarding
            </Link>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#E6E1D8] pt-4">
            {isAuthenticated ? (
              <>
                <Link href="/properties/create" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full justify-start">
                    <Plus className="h-4 w-4" />
                    List a Room
                  </Button>
                </Link>
                <Link href="/profile" onClick={() => setMobileOpen(false)}>
                  <Button variant="subtle" className="w-full justify-start">
                    <User className="h-4 w-4" />
                    {profile?.fullName || "My Profile"}
                  </Button>
                </Link>
                <Button variant="ghost" onClick={handleLogout} className="w-full justify-start text-[#B42318]">
                  <LogOut className="h-4 w-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full">
                    Log in
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full">Get Started</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
