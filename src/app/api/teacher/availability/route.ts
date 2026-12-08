import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const availSchema = z.object({
  slots: z.array(
    z.object({
      dayOfWeek: z.coerce.number().int().min(0).max(6),
      startMinute: z.coerce.number().int().min(0).max(1439),
      endMinute: z.coerce.number().int().min(1).max(1440),
      isActive: z.boolean().default(true),
    })
  ),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const parsed = availSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid availability" }, { status: 400 });

  const admin = getSupabaseAdmin();
  const { data: teacher } = await admin
    .from("teachers")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();
  if (!teacher) return NextResponse.json({ error: "Teacher missing" }, { status: 404 });

  await admin.from("availability").delete().eq("teacher_id", teacher.id);
  const valid = parsed.data.slots.filter((s) => s.endMinute > s.startMinute);
  if (valid.length > 0) {
    await admin.from("availability").insert(
      valid.map((s) => ({
        teacher_id: teacher.id,
        day_of_week: s.dayOfWeek,
        start_minute: s.startMinute,
        end_minute: s.endMinute,
        is_active: s.isActive,
      }))
    );
  }

  return NextResponse.json({ ok: true });
}
