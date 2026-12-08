import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  StudentDashboardClient,
  type StudentBookingRow,
  type StudentCheckpointRow,
  type StudentChildRow,
} from "@/components/student/student-dashboard-client";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "STUDENT" && user.role !== "SUPER_ADMIN") redirect("/app");

  let accountType = "ADULT";
  let trialUsed = false;
  let classesRemaining = 0;
  let activePlanName: string | null = null;
  let childrenProfiles: StudentChildRow[] = [];
  let bookings: StudentBookingRow[] = [];
  let checkpoints: StudentCheckpointRow[] = [];
  let pendingHomeworkCount = 0;

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: student } = await admin
      .from("students")
      .select("id, account_type, trial_used")
      .eq("user_id", user.id)
      .maybeSingle();

    if (student) {
      accountType = student.account_type;
      trialUsed = student.trial_used;

      const [childRes, subRes, bookRes, cpRes, hwRes] = await Promise.all([
        admin
          .from("children")
          .select("id, display_name, age, level, goal")
          .eq("student_id", student.id)
          .order("created_at", { ascending: true }),
        admin
          .from("subscriptions")
          .select("classes_remaining, plans(name)")
          .eq("student_id", student.id)
          .eq("status", "ACTIVE")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        admin
          .from("class_bookings")
          .select("id, child_id, subject, start_time, end_time, duration_minutes, status, is_trial, teachers(users!teachers_user_id_fkey(full_name))")
          .eq("student_id", student.id)
          .order("start_time", { ascending: true })
          .limit(30),
        admin
          .from("student_progress")
          .select("id, child_id, surah_number, ayah_number, page_number, tajweed_topic, lesson_notes, created_at")
          .eq("student_id", student.id)
          .order("created_at", { ascending: false })
          .limit(10),
        admin
          .from("homework")
          .select("*", { count: "exact", head: true })
          .eq("student_id", student.id)
          .is("completed_at", null),
      ]);

      childrenProfiles = (childRes.data || []) as StudentChildRow[];
      if (subRes.data) {
        classesRemaining = subRes.data.classes_remaining || 0;
        const planObj = Array.isArray(subRes.data.plans)
          ? subRes.data.plans[0]
          : subRes.data.plans;
        activePlanName = (planObj as { name?: string } | null)?.name || null;
      }

      bookings = (bookRes.data || []).map((b) => {
        const tch = Array.isArray(b.teachers) ? b.teachers[0] : b.teachers;
        const tchUser = tch && typeof tch === "object" && "users" in tch
          ? (Array.isArray((tch as { users: unknown }).users)
              ? (tch as { users: { full_name?: string }[] }).users[0]
              : (tch as { users: { full_name?: string } | null }).users)
          : null;
        return {
          id: b.id,
          child_id: b.child_id,
          subject: b.subject,
          start_time: b.start_time,
          end_time: b.end_time,
          duration_minutes: b.duration_minutes,
          status: b.status,
          is_trial: b.is_trial,
          teacher_name: tchUser?.full_name || "Verified Qari",
        };
      });

      checkpoints = (cpRes.data || []) as StudentCheckpointRow[];
      pendingHomeworkCount = hwRes.count || 0;
    }
  }

  return (
    <StudentDashboardClient
      fullName={user.fullName}
      timezone={user.timezone}
      accountType={accountType}
      trialUsed={trialUsed}
      classesRemaining={classesRemaining}
      activePlanName={activePlanName}
      childrenProfiles={childrenProfiles}
      bookings={bookings}
      checkpoints={checkpoints}
      pendingHomeworkCount={pendingHomeworkCount}
    />
  );
}
