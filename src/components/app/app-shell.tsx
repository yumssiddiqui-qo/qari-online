"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Bell,
  LogOut,
  WifiOff,
  Smartphone,
  Eye,
  Menu,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
}

const ROLE_NAV: Record<string, NavItem[]> = {
  STUDENT: [
    { href: "/app/student", label: "Dashboard" },
    { href: "/app/student/teachers", label: "Find Teachers" },
    { href: "/app/student/calendar", label: "Calendar & History" },
    { href: "/app/student/progress", label: "Progress & Homework" },
    { href: "/app/student/plans", label: "Plans & Billing" },
    { href: "/app/learn", label: "Learn Tajweed" },
    { href: "/app/notifications", label: "Notifications" },
    { href: "/app/settings", label: "Settings" },
  ],
  TEACHER: [
    { href: "/app/teacher", label: "Dashboard" },
    { href: "/app/teacher/students", label: "Students & Checkpoints" },
    { href: "/app/teacher/availability", label: "Availability" },
    { href: "/app/teacher/earnings", label: "Earnings" },
    { href: "/app/teacher/onboarding", label: "Profile & Docs" },
    { href: "/app/teacher/kyc", label: "KYC Test" },
    { href: "/app/learn", label: "Tajweed Ref" },
    { href: "/app/notifications", label: "Notifications" },
  ],
  SUPER_ADMIN: [
    { href: "/app/admin", label: "Overview & KPIs" },
    { href: "/app/admin/kyc", label: "KYC Queue" },
    { href: "/app/admin/users", label: "Users & Bookings" },
    { href: "/app/admin/plans", label: "Plans & Custom Quotes" },
    { href: "/app/admin/finance", label: "Payments & Payouts" },
    { href: "/app/admin/support", label: "Support, Chats & Disputes" },
    { href: "/app/admin/content", label: "FAQ, Broadcast & Audit" },
  ],
};

export function AppShell({
  user,
  unreadCount,
  children,
}: {
  user: AuthenticatedUser;
  unreadCount: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [showIosPrompt, setShowIosPrompt] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navItems = ROLE_NAV[user.role] || ROLE_NAV.STUDENT;

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    // Detect iOS Safari not yet installed to Home Screen (needed for iOS Web Push)
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone =
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true ||
      window.matchMedia("(display-mode: standalone)").matches;
    if (isIos && !isStandalone && !sessionStorage.getItem("qari_ios_prompt_dismissed")) {
      setShowIosPrompt(true);
    }

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  async function exitImpersonation() {
    await fetch("/api/admin/impersonate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetUserId: null }),
    });
    router.push("/app/admin");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)]">
      {user.isImpersonating && (
        <div className="bg-[var(--warning)] px-4 py-2 text-xs font-semibold text-white flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Read-only Impersonation Mode: viewing as {user.fullName} ({user.role})
          </span>
          <button
            type="button"
            onClick={exitImpersonation}
            className="rounded-lg bg-white/20 px-2.5 py-1 hover:bg-white/30"
          >
            Exit Impersonation
          </button>
        </div>
      )}

      {offline && (
        <div className="bg-[var(--primary-dark)] px-4 py-2 text-xs font-medium text-[var(--gold-soft)] flex items-center justify-center gap-2">
          <WifiOff className="h-3.5 w-3.5" />
          You are offline. Cached Quran pages &amp; Tajweed lessons remain available and sync automatically on reconnect.
        </div>
      )}

      {showIosPrompt && (
        <div className="bg-[var(--gold-soft)] border-b border-[var(--gold)]/40 px-4 py-2 text-xs text-[var(--text)] flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--gold-dark)] shrink-0" />
            On iPhone/iPad, tap <strong>Share → Add to Home Screen</strong> to install Qari Online and enable class reminder push alerts.
          </span>
          <button
            type="button"
            onClick={() => {
              sessionStorage.setItem("qari_ios_prompt_dismissed", "1");
              setShowIosPrompt(false);
            }}
            className="font-bold text-[var(--gold-dark)] shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link href="/app" className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="font-extrabold text-[var(--primary-dark)]">Qari Online</span>
            </Link>
            <Badge variant="gold" className="hidden sm:inline-flex">
              {user.role.replace("_", " ")}
            </Badge>
          </div>

          <nav className="hidden lg:flex items-center gap-1" aria-label="App navigation">
            {navItems.map((item) => {
              const active = pathname === item.href || (item.href !== "/app/student" && item.href !== "/app/teacher" && item.href !== "/app/admin" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                    active
                      ? "bg-[var(--primary-soft)] text-[var(--primary-dark)]"
                      : "text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/app/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4 text-[var(--text)]" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="hidden sm:inline-flex"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] lg:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle app menu"
            >
              {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 lg:hidden space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-alt)]"
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full rounded-xl px-3 py-2 text-left text-sm font-semibold text-[var(--danger)] hover:bg-[#FBEAEA]"
            >
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
