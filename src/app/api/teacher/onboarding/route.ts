import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const onboardingSchema = z.object({
  gender: z.enum(["MALE", "FEMALE"]),
  headline: z.string().trim().min(10).max(160),
  bio: z.string().trim().min(20).max(2000),
  languages: z.array(z.string().min(1)).min(1).max(8),
  specialties: z.array(z.string().min(1)).min(1).max(6),
  qualifications: z.array(z.string().min(1)).max(8),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  timezone: z.string().min(2).max(80),
  teachesKids: z.boolean().default(true),
  teachesAdults: z.boolean().default(true),
  availability: z
    .array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        startMinute: z.coerce.number().int().min(0).max(1439),
        endMinute: z.coerce.number().int().min(1).max(1440),
      })
    )
    .max(21),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["TEACHER"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid profile fields", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const admin = getSupabaseAdmin();

  await admin.from("users").update({ timezone: d.timezone }).eq("id", auth.user.id);

  const { data: teacher, error } = await admin
    .from("teachers")
    .update({
      gender: d.gender,
      headline: d.headline,
      bio: d.bio,
      languages: d.languages,
      specialties: d.specialties,
      qualifications: d.qualifications,
      years_experience: d.yearsExperience,
      teaches_kids: d.teachesKids,
      teaches_adults: d.teachesAdults,
    })
    .eq("user_id", auth.user.id)
    .select("id, status")
    .single();

  if (error || !teacher) {
    return NextResponse.json({ error: "Could not update teacher profile." }, { status: 500 });
  }

  if (d.availability.length > 0) {
    await admin.from("availability").delete().eq("teacher_id", teacher.id);
    const validSlots = d.availability.filter((s) => s.endMinute > s.startMinute);
    if (validSlots.length > 0) {
      await admin.from("availability").insert(
        validSlots.map((s) => ({
          teacher_id: teacher.id,
          day_of_week: s.dayOfWeek,
          start_minute: s.startMinute,
          end_minute: s.endMinute,
          is_active: true,
        }))
      );
    }
  }

  return NextResponse.json({ ok: true, teacherId: teacher.id, status: teacher.status });
}
