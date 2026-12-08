"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCheck, BellRing } from "lucide-react";
import { Card, NoticeBox } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requestAndRegisterFcmToken } from "@/lib/notifications/fcm-client";

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  action_url: string | null;
  read_at: string | null;
  created_at: string;
}

export interface NotificationPrefs {
  class_reminders: boolean;
  homework_updates: boolean;
  booking_updates: boolean;
  billing_alerts: boolean;
  marketing_updates: boolean;
  push_enabled: boolean;
  email_enabled: boolean;
}

export function NotificationsClient({
  notifications,
  initialPrefs,
}: {
  notifications: NotificationItem[];
  initialPrefs: NotificationPrefs;
}) {
  const router = useRouter();
  const [prefs, setPrefs] = useState(initialPrefs);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "MARK_READ" }),
    });
    router.refresh();
  }

  async function savePrefs(next: NotificationPrefs) {
    setPrefs(next);
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_PREFS", prefs: next }),
    });
    setMsg("Notification preferences updated.");
  }

  async function enablePush() {
    setErr("");
    setMsg("");
    const res = await requestAndRegisterFcmToken();
    if (!res.ok) {
      setErr(res.reason || "Could not enable push notifications.");
    } else {
      setMsg("Web push notifications enabled for this device!");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-8 space-y-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold text-[var(--primary-dark)]">Notifications</h1>
          <Button size="sm" variant="outline" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </Button>
        </div>

        {msg && <NoticeBox variant="success">{msg}</NoticeBox>}
        {err && <NoticeBox variant="warning">{err}</NoticeBox>}

        {notifications.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">
            <Bell className="mx-auto mb-2 h-7 w-7 text-[var(--primary)]" />
            You have no notifications yet.
          </Card>
        ) : (
          notifications.map((n) => (
            <Card
              key={n.id}
              className={`p-4 space-y-1.5 ${!n.read_at ? "border-l-4 border-l-[var(--primary)]" : ""}`}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant={n.read_at ? "gray" : "green"}>{n.type}</Badge>
                <span className="text-xs text-[var(--muted)]">
                  {new Date(n.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm font-bold text-[var(--text)]">{n.title}</p>
              <p className="text-xs text-[var(--muted)]">{n.body}</p>
              {n.action_url && (
                <Link href={n.action_url} className="inline-block text-xs font-semibold text-[var(--primary)] underline">
                  View details →
                </Link>
              )}
            </Card>
          ))
        )}
      </div>

      <div className="lg:col-span-4 space-y-4">
        <Card className="p-5 space-y-4">
          <h2 className="text-base font-bold text-[var(--primary-dark)]">Alert Preferences</h2>
          <Button size="sm" variant="gold" className="w-full" onClick={enablePush}>
            <BellRing className="h-4 w-4" />
            Enable Web Push Alerts (FCM)
          </Button>
          <div className="space-y-2.5 text-sm">
            {(
              [
                ["class_reminders", "Class Reminders (24h, 1h, 10m)"],
                ["booking_updates", "Booking & Cancellation Alerts"],
                ["homework_updates", "Homework & Progress Reports"],
                ["billing_alerts", "Billing & Payment Alerts"],
                ["push_enabled", "Web Push Channel"],
                ["email_enabled", "Email Fallback Channel"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between gap-2 cursor-pointer">
                <span className="text-xs font-medium">{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={(e) => savePrefs({ ...prefs, [key]: e.target.checked })}
                />
              </label>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
