import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { dispatchNotification } from "@/lib/notifications/dispatch";

const hwSchema = z.object({
  studentId: z.string().uuid(),
  childId: z.string().uuid().nullable().optional(),
  bookingId: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  instructions: z.string().trim().min(5).max(1500),
  surahNumber: z.coerce.number().int().min(1).max(114).optional(),
  ayahRange: z.string().trim().max(40).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const parsed = hwSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid homework" }, { status: 400 });

  const d = parsed.data;
  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();
  if (!teacher) return NextResponse.json({ error: "Teacher missing" }, { status: 404 });

  const { data: hw, error } = await admin
    .from("homework")
    .insert({
      student_id: d.studentId,
      child_id: d.childId || null,
      teacher_id: teacher.id,
      booking_id: d.bookingId || null,
      title: d.title,
      instructions: d.instructions,
      surah_number: d.surahNumber || null,
      ayah_range: d.ayahRange || null,
      due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "Could not assign homework" }, { status: 500 });

  const { data: stu } = await admin.from("students").select("user_id").eq("id", d.studentId).single();
  if (stu) {
    await dispatchNotification({
      userId: stu.user_id,
      type: "HOMEWORK_ASSIGNED",
      title: `New Homework: ${d.title}`,
      body: d.instructions,
      actionUrl: "/app/student/progress",
    });
  }

  return NextResponse.json({ ok: true, homework: hw });
}
