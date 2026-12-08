import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  TeacherDashboardClient,
  type TeacherBookingItem,
} from "@/components/teacher/teacher-dashboard-client";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "TEACHER" && user.role !== "SUPER_ADMIN") redirect("/app");

  let teacherStatus = "PENDING_KYC";
  let rejectionReason: string | null = null;
  let ratingAvg = 5.0;
  let ratingCount = 0;
  let monthlyEarningsUsdCents = 0;
  let bookings: TeacherBookingItem[] = [];
  let recentReviews: { id: string; rating: number; comment: string | null; created_at: string }[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: teacher } = await admin
      .from("teachers")
      .select("id, status, kyc_rejection_reason, hourly_rate_usd_cents, rating_avg, rating_count")
      .eq("user_id", user.id)
      .maybeSingle();

    if (teacher) {
      teacherStatus = teacher.status;
      rejectionReason = teacher.kyc_rejection_reason;
      ratingAvg = Number(teacher.rating_avg || 5.0);
      ratingCount = teacher.rating_count || 0;

      // Safeguarding: select ONLY learner display_name / full_name — never email/phone
      const [bookRes, revRes] = await Promise.all([
        admin
          .from("class_bookings")
          .select(
            "id, student_id, child_id, subject, start_time, end_time, duration_minutes, status, is_trial, children(display_name), students(users!students_user_id_fkey(full_name))"
          )
          .eq("teacher_id", teacher.id)
          .order("start_time", { ascending: true })
          .limit(40),
        admin
          .from("reviews")
          .select("id, rating, comment, created_at")
          .eq("teacher_id", teacher.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);

      const rawBookings = bookRes.data || [];
      bookings = rawBookings.map((b) => {
        const ch = Array.isArray(b.children) ? b.children[0] : b.children;
        const st = Array.isArray(b.students) ? b.students[0] : b.students;
        const stUser =
          st && typeof st === "object" && "users" in st
            ? Array.isArray((st as { users: unknown }).users)
              ? (st as { users: { full_name?: string }[] }).users[0]
              : (st as { users: { full_name?: string } | null }).users
            : null;
        return {
          id: b.id,
          student_id: b.student_id,
          child_id: b.child_id,
          learner_name:
            (ch as { display_name?: string } | null)?.display_name ||
            stUser?.full_name ||
            "Student",
          subject: b.subject,
          start_time: b.start_time,
          end_time: b.end_time,
          status: b.status,
          is_trial: b.is_trial,
        };
      });

      const monthAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
      const completedThisMonth = rawBookings.filter(
        (b) => b.status === "COMPLETED" && new Date(b.start_time).getTime() >= monthAgo
      );
      monthlyEarningsUsdCents = completedThisMonth.reduce(
        (sum, b) =>
          sum + Math.round((teacher.hourly_rate_usd_cents * (b.duration_minutes || 30)) / 60),
        0
      );

      recentReviews = revRes.data || [];
    }
  }

  return (
    <TeacherDashboardClient
      fullName={user.fullName}
      teacherStatus={teacherStatus}
      rejectionReason={rejectionReason}
      timezone={user.timezone}
      ratingAvg={ratingAvg}
      ratingCount={ratingCount}
      monthlyEarningsUsdCents={monthlyEarningsUsdCents}
      bookings={bookings}
      recentReviews={recentReviews}
    />
  );
}
