import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AdminUsersClient } from "@/components/admin/admin-users-client";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") redirect("/app");

  let users: { id: string; full_name: string; email: string; role: string; status: string; created_at: string }[] = [];
  let bookings: { id: string; subject: string; start_time: string; status: string; is_trial: boolean }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const [uRes, bRes] = await Promise.all([
      admin
        .from("users")
        .select("id, full_name, email, role, status, created_at")
        .order("created_at", { ascending: false })
        .limit(60),
      admin
        .from("class_bookings")
        .select("id, subject, start_time, status, is_trial")
        .order("start_time", { ascending: false })
        .limit(40),
    ]);
    users = uRes.data || [];
    bookings = bRes.data || [];
  }

  return <AdminUsersClient users={users} bookings={bookings} />;
}
