import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth/guards";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { notifySuperAdmins } from "@/lib/notifications/dispatch";

const customPlanSchema = z.object({
  childrenCount: z.coerce.number().int().min(1).max(20),
  classesPerWeek: z.coerce.number().int().min(1).max(21),
  subjects: z.array(z.string()).min(1),
  monthlyBudgetUsd: z.coerce.number().int().min(10).max(5000).optional(),
  timezone: z.string().min(2).max(80),
  notes: z.string().max(1000).optional(),
});

export async function POST(req: Request) {
  const auth = await requireApiUser(["STUDENT"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const parsed = customPlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please check custom plan fields." }, { status: 400 });
  }

  const admin = getSupabaseAdmin();
  const { data: student } = await admin
    .from("students")
    .select("id")
    .eq("user_id", auth.user.id)
    .single();

  const { data: reqRow, error } = await admin
    .from("custom_plan_requests")
    .insert({
      student_id: student?.id || null,
      user_id: auth.user.id,
      contact_name: auth.user.fullName,
      contact_email: auth.user.email,
      children_count: parsed.data.childrenCount,
      classes_per_week: parsed.data.classesPerWeek,
      subjects: parsed.data.subjects,
      monthly_budget_usd: parsed.data.monthlyBudgetUsd || null,
      timezone: parsed.data.timezone,
      notes: parsed.data.notes || null,
      status: "PENDING",
    })
    .select("id")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not submit custom plan request." }, { status: 500 });
  }

  await notifySuperAdmins({
    type: "CUSTOM_PLAN_REQUEST",
    title: "New Custom Plan Request",
    body: `${auth.user.fullName} requested ${parsed.data.classesPerWeek} classes/wk for ${parsed.data.childrenCount} child(ren).`,
    actionUrl: "/app/admin/plans",
    metadata: { requestId: reqRow.id },
  });

  return NextResponse.json({ ok: true, id: reqRow.id });
}
