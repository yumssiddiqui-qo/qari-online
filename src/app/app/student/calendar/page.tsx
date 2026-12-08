import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  StudentCalendarClient,
  type CalendarBookingItem,
} from "@/components/student/calendar-client";

export const dynamic = "force-dynamic";

export default async function StudentCalendarPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let bookings: CalendarBookingItem[] = [];
  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: stu } = await admin
      .from("students")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (stu) {
      const { data } = await admin
        .from("class_bookings")
        .select(
          "id, subject, start_time, end_time, status, is_trial, teachers(users!teachers_user_id_fkey(full_name)), reviews(id)"
        )
        .eq("student_id", stu.id)
        .order("start_time", { ascending: false })
        .limit(50);

      bookings = (data || []).map((b) => {
        const tch = Array.isArray(b.teachers) ? b.teachers[0] : b.teachers;
        const tchUser = tch && typeof tch === "object" && "users" in tch
          ? (Array.isArray((tch as { users: unknown }).users)
              ? (tch as { users: { full_name?: string }[] }).users[0]
              : (tch as { users: { full_name?: string } | null }).users)
          : null;
        const revs = Array.isArray(b.reviews) ? b.reviews : [];
        return {
          id: b.id,
          subject: b.subject,
          start_time: b.start_time,
          end_time: b.end_time,
          status: b.status,
          is_trial: b.is_trial,
          teacher_name: tchUser?.full_name || "Verified Qari",
          has_review: revs.length > 0,
        };
      });
    }
  }

  return <StudentCalendarClient timezone={user.timezone} bookings={bookings} />;
}
