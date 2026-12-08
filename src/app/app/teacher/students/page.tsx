import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  TeacherStudentsClient,
  type TeacherStudentEntry,
} from "@/components/teacher/teacher-students-client";

export const dynamic = "force-dynamic";

export default async function TeacherStudentsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const entriesMap = new Map<string, TeacherStudentEntry>();

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: teacher } = await admin
      .from("teachers")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (teacher) {
      const { data: bookings } = await admin
        .from("class_bookings")
        .select(
          "student_id, child_id, children(display_name, age, level), students(users!students_user_id_fkey(full_name))"
        )
        .eq("teacher_id", teacher.id)
        .limit(100);

      for (const b of bookings || []) {
        const key = `${b.student_id}:${b.child_id || "adult"}`;
        if (entriesMap.has(key)) continue;

        const ch = Array.isArray(b.children) ? b.children[0] : b.children;
        const st = Array.isArray(b.students) ? b.students[0] : b.students;
        const stUser =
          st && typeof st === "object" && "users" in st
            ? Array.isArray((st as { users: unknown }).users)
              ? (st as { users: { full_name?: string }[] }).users[0]
              : (st as { users: { full_name?: string } | null }).users
            : null;

        const childObj = ch as { display_name?: string; age?: number; level?: string } | null;

        // Fetch latest checkpoint for this learner
        let cpQuery = admin
          .from("student_progress")
          .select("surah_number, ayah_number, page_number, tajweed_topic, lesson_notes")
          .eq("student_id", b.student_id)
          .order("created_at", { ascending: false })
          .limit(1);
        if (b.child_id) cpQuery = cpQuery.eq("child_id", b.child_id);
        const { data: cpRows } = await cpQuery;
        const cp = cpRows?.[0];

        entriesMap.set(key, {
          key,
          studentId: b.student_id,
          childId: b.child_id,
          learnerName: childObj?.display_name || stUser?.full_name || "Student",
          levelOrAge: childObj
            ? `Child • Age ${childObj.age} • ${childObj.level}`
            : "Adult Learner",
          latestSurah: cp?.surah_number || 1,
          latestAyah: cp?.ayah_number || 1,
          latestPage: cp?.page_number || 1,
          latestTopic: cp?.tajweed_topic || "Nazra & Makharij",
          latestNotes: cp?.lesson_notes || "",
        });
      }
    }
  }

  return <TeacherStudentsClient students={Array.from(entriesMap.values())} />;
}
