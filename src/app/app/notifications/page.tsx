import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  NotificationsClient,
  type NotificationItem,
  type NotificationPrefs,
} from "@/components/app/notifications-client";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let notifications: NotificationItem[] = [];
  let prefs: NotificationPrefs = {
    class_reminders: true,
    homework_updates: true,
    booking_updates: true,
    billing_alerts: true,
    marketing_updates: false,
    push_enabled: true,
    email_enabled: true,
  };

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [notifRes, prefRes] = await Promise.all([
      admin
        .from("notifications")
        .select("id, type, title, body, action_url, read_at, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(40),
      admin
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);
    notifications = (notifRes.data || []) as NotificationItem[];
    if (prefRes.data) prefs = prefRes.data as NotificationPrefs;
  }

  return <NotificationsClient notifications={notifications} initialPrefs={prefs} />;
}
