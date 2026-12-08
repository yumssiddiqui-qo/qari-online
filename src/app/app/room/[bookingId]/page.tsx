import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import { LiveClassroomClient } from "@/components/classroom/live-classroom-client";

export const dynamic = "force-dynamic";

export default async function LiveRoomPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isSupabaseConfigured()) redirect("/app");

  const { bookingId } = await params;
  const admin = getSupabaseAdmin();

  const { data: booking } = await admin
    .from("class_bookings")
    .select(
      "id, student_id, child_id, teacher_id, subject, status, children(display_name), students(user_id, users!students_user_id_fkey(full_name)), teachers(user_id, users!teachers_user_id_fkey(full_name))"
    )
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) notFound();

  const stuObj = Array.isArray(booking.students) ? booking.students[0] : booking.students;
  const tchObj = Array.isArray(booking.teachers) ? booking.teachers[0] : booking.teachers;
  const childObj = Array.isArray(booking.children) ? booking.children[0] : booking.children;

  const studentUserId = (stuObj as { user_id?: string } | null)?.user_id;
  const teacherUserId = (tchObj as { user_id?: string } | null)?.user_id;

  if (user.id !== studentUserId && user.id !== teacherUserId) {
    redirect("/app");
  }

  const isTeacher = user.id === teacherUserId;

  const stuUser =
    stuObj && typeof stuObj === "object" && "users" in stuObj
      ? Array.isArray((stuObj as { users: unknown }).users)
        ? (stuObj as { users: { full_name?: string }[] }).users[0]
        : (stuObj as { users: { full_name?: string } | null }).users
      : null;

  const tchUser =
    tchObj && typeof tchObj === "object" && "users" in tchObj
      ? Array.isArray((tchObj as { users: unknown }).users)
        ? (tchObj as { users: { full_name?: string }[] }).users[0]
        : (tchObj as { users: { full_name?: string } | null }).users
      : null;

  const learnerName =
    (childObj as { display_name?: string } | null)?.display_name ||
    stuUser?.full_name ||
    "Student";
  const teacherName = tchUser?.full_name || "Verified Qari";

  // Load latest saved checkpoint for this student/child
  let cpQuery = admin
    .from("student_progress")
    .select("surah_number, ayah_number, page_number, tajweed_topic")
    .eq("student_id", booking.student_id)
    .order("created_at", { ascending: false })
    .limit(1);
  if (booking.child_id) cpQuery = cpQuery.eq("child_id", booking.child_id);
  const { data: cpRows } = await cpQuery;
  const latestCp = cpRows?.[0];

  return (
    <LiveClassroomClient
      bookingId={booking.id}
      studentId={booking.student_id}
      childId={booking.child_id}
      learnerName={learnerName}
      teacherName={teacherName}
      subject={booking.subject}
      isTeacher={isTeacher}
      initialCheckpoint={{
        surah: latestCp?.surah_number || 1,
        ayah: latestCp?.ayah_number || 1,
        page: latestCp?.page_number || 1,
        topic: latestCp?.tajweed_topic || booking.subject,
      }}
    />
  );
}
