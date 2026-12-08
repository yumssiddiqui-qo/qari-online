import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase/server";
import {
  StudentProgressClient,
  type HomeworkItem,
  type ProgressEntry,
} from "@/components/student/progress-client";

export const dynamic = "force-dynamic";

export default async function StudentProgressPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  let checkpoints: ProgressEntry[] = [];
  let homeworkList: HomeworkItem[] = [];

  if (isSupabaseConfigured()) {
    const admin = getSupabaseAdmin();
    const { data: stu } = await admin
      .from("students")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (stu) {
      const [cpRes, hwRes] = await Promise.all([
        admin
          .from("student_progress")
          .select("id, surah_number, ayah_number, page_number, tajweed_topic, lesson_notes, rating_score, created_at")
          .eq("student_id", stu.id)
          .order("created_at", { ascending: false })
          .limit(30),
        admin
          .from("homework")
          .select("id, title, instructions, surah_number, ayah_range, due_date, completed_at, student_submission_notes")
          .eq("student_id", stu.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);
      checkpoints = (cpRes.data || []) as ProgressEntry[];
      homeworkList = (hwRes.data || []) as HomeworkItem[];
    }
  }

  return <StudentProgressClient checkpoints={checkpoints} homeworkList={homeworkList} />;
}
