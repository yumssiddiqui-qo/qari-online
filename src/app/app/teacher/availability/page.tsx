import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { AvailabilityClient } from "@/components/teacher/availability-client";

export const dynamic = "force-dynamic";

export default async function TeacherAvailabilityPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let slots: { day_of_week: number; start_minute: number; end_minute: number; is_active: boolean }[] = [];
  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: teacher } = await admin
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (teacher) {
      const { data } = await admin
        .from("availability")
        .select("day_of_week, start_minute, end_minute, is_active")
        .eq("teacher_id", teacher.id);
      slots = data || [];
    }
  }

  return <AvailabilityClient initialSlots={slots} />;
}
