import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const hwSchema = z.object({
  homeworkId: z.string().uuid(),
  submissionNotes: z.string().trim().min(2).max(1000),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const parsed = hwSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid homework submission" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: student } = await admin
    .from("students")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  if (!student) return NextResponse.json({ error: "Student missing" }, { status: 404 });

  const { error } = await admin
    .from("homework")
    .update({
      completed_at: new Date().toISOString(),
      student_submission_notes: parsed.data.submissionNotes,
    })
    .eq("id", parsed.data.homeworkId)
    .eq("student_id", student.id);

  if (error) return NextResponse.json({ error: "Failed to submit homework" }, { status: 500 });
  return NextResponse.json({ ok: true });
}
