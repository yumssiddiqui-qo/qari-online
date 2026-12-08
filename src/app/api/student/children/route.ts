import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const childSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  age: z.coerce.number().int().min(3).max(18),
  level: z.enum(["Beginner", "Nazra", "Tajweed", "Hifz", "Arabic"]),
  goal: z.string().trim().min(2).max(200),
  parentalConsentAccepted: z.boolean().optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const parsed = childSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid child profile" }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: student } = await admin
    .from("students")
    .select("id, parental_consent_accepted")
    .eq("user_id", auth.user.id)
    .single();

  if (!student) {
    return NextResponse.json({ error: "Student profile missing" }, { status: 404 });
  }

  if (!student.parental_consent_accepted && !parsed.data.parentalConsentAccepted) {
    return NextResponse.json(
      { error: "Parental consent confirmation is required to add a child profile." },
      { status: 400 }
    );
  }

  if (!student.parental_consent_accepted && parsed.data.parentalConsentAccepted) {
    await admin
      .from("students")
      .update({
        account_type: "PARENT",
        parental_consent_accepted: true,
        parental_consent_at: new Date().toISOString(),
      })
      .eq("id", student.id);
  }

  const { data: child, error } = await admin
    .from("children")
    .insert({
      student_id: student.id,
      display_name: parsed.data.displayName,
      age: parsed.data.age,
      level: parsed.data.level,
      goal: parsed.data.goal,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: "Could not add child" }, { status: 500 });
  return NextResponse.json({ ok: true, child });
}
