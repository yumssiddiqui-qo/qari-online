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
  LayoutDashboard,
  Users,
  Calendar,
  GraduationCap,
  CreditCard,
  BookMarked,
  Settings,
  Clock,
  Wallet,
  FileCheck,
  ShieldCheck,
  ClipboardList,
  Banknote,
  MessageSquare,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AuthenticatedUser } from "@/lib/auth/session";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const ROLE_NAV: Record<string, NavItem[]> = {
  STUDENT: [
    { href: "/app/student", label: "Dashboard", icon: LayoutDashboard },
    { href: "/app/student/teachers", label: "Find Teachers", icon: Users },
    { href: "/app/student/calendar", label: "Calendar & History", icon: Calendar },
    { href: "/app/student/progress", label: "Progress & Homework", icon: GraduationCap },
    { href: "/app/student/plans", label: "Plans & Billing", icon: CreditCard },
    { href: "/app/learn", label: "Learn Tajweed", icon: BookMarked },
    { href: "/app/notifications", label: "Notifications", icon: Bell },
    { href: "/app/settings", label: "Settings", icon: Settings },
  ],
  TEACHER: [
    { href: "/app/teacher", label: "Dashboard", icon: LayoutDashboard },
    { href: "/app/teacher/students", label: "Students & Checkpoints", icon: Users },
    { href: "/app/teacher/availability", label: "Availability", icon: Clock },
    { href: "/app/teacher/earnings", label: "Earnings", icon: Wallet },
    { href: "/app/teacher/onboarding", label: "Profile & Docs", icon: FileCheck },
    { href: "/app/teacher/kyc", label: "KYC Test", icon: ShieldCheck },
    { href: "/app/learn", label: "Tajweed Ref", icon: BookMarked },
    { href: "/app/notifications", label: "Notifications", icon: Bell },
    { href: "/app/settings", label: "Settings", icon: Settings },
  ],
  SUPER_ADMIN: [
    { href: "/app/admin", label: "Overview & KPIs", icon: LayoutDashboard },
    { href: "/app/admin/kyc", label: "KYC Queue", icon: ClipboardList },
    { href: "/app/admin/users", label: "Users & Bookings", icon: Users },
    { href: "/app/admin/plans", label: "Plans & Custom Quotes", icon: CreditCard },
    { href: "/app/admin/finance", label: "Payments & Payouts", icon: Banknote },
    { href: "/app/admin/support", label: "Support, Chats & Disputes", icon: MessageSquare },
    { href: "/app/admin/content", label: "FAQ, Broadcast & Audit", icon: Radio },
    { href: "/app/settings", label: "Settings", icon: Settings },
  ],
};

const ROLE_TITLE: Record<string, string> = {
  STUDENT: "Student Portal",
  TEACHER: "Teacher Portal",
  SUPER_ADMIN: "Admin Console",
};

function isNavActive(pathname: string, href: string) {
  const roots = ["/app/student", "/app/teacher", "/app/admin"];
  if (roots.includes(href)) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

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
  const isLiveRoom = pathname.startsWith("/app/room");
  const activeItem = navItems.find((item) => isNavActive(pathname, item.href));
  const pageTitle = activeItem?.label || ROLE_TITLE[user.role] || "Dashboard";

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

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

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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

  const banners = (
    <>
      {user.isImpersonating && (
        <div className="bg-[var(--warning)] px-4 py-2 text-xs font-semibold text-white flex items-center justify-between gap-3">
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
    </>
  );

  if (isLiveRoom) {
    return (
      <div className="min-h-screen flex flex-col bg-[var(--bg)]">
        {banners}
        <main className="flex-1 w-full">{children}</main>
      </div>
    );
  }

  const sidebarNav = (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4" aria-label="App navigation">
      {navItems.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMenuOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-[var(--primary)] text-white shadow-qari"
                : "text-[var(--muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
            {item.href === "/app/notifications" && unreadCount > 0 && (
              <span
                className={cn(
                  "ml-auto flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-bold",
                  active ? "bg-white/20 text-white" : "bg-[var(--danger)] text-white"
                )}
              >
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[var(--bg)]">
      {banners}

      <div className="lg:flex lg:min-h-screen">
        {/* Desktop left sidebar */}
        <aside className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-72 lg:flex-col border-r border-[var(--border)] bg-[var(--surface)]">
          <div className="flex h-16 items-center gap-3 border-b border-[var(--border)] px-5">
            <Link href="/app" className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-extrabold text-[var(--primary-dark)]">
                  Qari Online
                </span>
                <span className="block truncate text-[11px] font-medium text-[var(--muted)]">
                  {ROLE_TITLE[user.role]}
                </span>
              </span>
            </Link>
          </div>

          {sidebarNav}

          <div className="mt-auto border-t border-[var(--border)] p-4">
            <div className="mb-3 rounded-xl bg-[var(--surface-alt)] px-3 py-2.5">
              <p className="truncate text-sm font-bold text-[var(--text)]">{user.fullName}</p>
              <p className="truncate text-xs text-[var(--muted)]">{user.email}</p>
              <Badge variant="gold" className="mt-2">
                {user.role.replace("_", " ")}
              </Badge>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout} className="w-full">
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </aside>

        {/* Right column: header + children */}
        <div className="flex min-h-screen flex-1 flex-col lg:pl-72">
          <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] lg:hidden"
                  onClick={() => setMenuOpen(true)}
                  aria-label="Open navigation"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <p className="truncate text-base font-extrabold text-[var(--primary-dark)] sm:text-lg">
                    {pageTitle}
                  </p>
                  <p className="hidden truncate text-xs text-[var(--muted)] sm:block">
                    Welcome back, {user.fullName.split(" ")[0]}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant="gold" className="hidden sm:inline-flex lg:hidden">
                  {user.role.replace("_", " ")}
                </Badge>
                <Link
                  href="/app/notifications"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]"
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
                  className="hidden sm:inline-flex lg:hidden"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </Button>
              </div>
            </div>
          </header>

          <main className="flex-1 w-full px-4 py-6 sm:px-6 lg:px-8">{children}</main>
        </div>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-[var(--primary-dark)]/40"
            aria-label="Close navigation"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-[var(--surface)] shadow-qari">
            <div className="flex h-16 items-center justify-between border-b border-[var(--border)] px-4">
              <Link href="/app" className="flex items-center gap-2" onClick={() => setMenuOpen(false)}>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
                  <BookOpen className="h-4 w-4" />
                </span>
                <span className="font-extrabold text-[var(--primary-dark)]">Qari Online</span>
              </Link>
              <button
                type="button"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)]"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarNav}
            <div className="mt-auto border-t border-[var(--border)] p-4">
              <p className="truncate text-sm font-bold">{user.fullName}</p>
              <p className="mb-3 truncate text-xs text-[var(--muted)]">{user.email}</p>
              <Button variant="outline" size="sm" onClick={handleLogout} className="w-full">
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
