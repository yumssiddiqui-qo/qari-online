import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { SettingsClient } from "@/components/app/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let childrenProfiles: { id: string; display_name: string; age: number; level: string; goal: string }[] = [];
  if (isSupabaseConfigured() && user.role === "STUDENT") {
    const admin = getSupabaseAdmin();
    const { data: stu } = await admin
      .from("students")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (stu) {
      const { data } = await admin
        .from("children")
        .select("id, display_name, age, level, goal")
        .eq("student_id", stu.id);
      childrenProfiles = data || [];
    }
  }

  return (
    <SettingsClient
      initialFullName={user.fullName}
      initialTimezone={user.timezone}
      initialCurrency={user.preferredCurrency}
      role={user.role}
      childrenProfiles={childrenProfiles}
    />
  );
}
