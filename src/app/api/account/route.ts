import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser, recordAuditLog } from "@/lib/auth/guards";
import { clearAuthCookies } from "@/lib/auth/cookies";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const settingsSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  timezone: z.string().min(2).max(80),
  preferredCurrency: z.enum(["USD", "GBP", "CAD", "AUD", "AED"]),
});

export async function PATCH(req: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;

  const parsed = settingsSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Invalid settings" }, { status: 400 });

  const admin = getSupabaseAdmin();
  await admin
    .from("users")
    .update({
      full_name: parsed.data.fullName,
      timezone: parsed.data.timezone,
      preferred_currency: parsed.data.preferredCurrency,
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.user.id);

  return NextResponse.json({ ok: true });
}

export async function GET() {
  const auth = await requireApiUser(undefined, { allowDuringImpersonation: true });
  if ("error" in auth) return auth.error;

  const admin = getSupabaseAdmin();
  const { data: userRow } = await admin
    .from("users")
    .select("id, email, full_name, role, timezone, preferred_currency, created_at")
    .eq("id", auth.user.id)
    .single();

  const { data: student } = await admin
    .from("students")
    .select("*, children(*)")
    .eq("user_id", auth.user.id)
    .maybeSingle();

  const { data: notifications } = await admin
    .from("notifications")
    .select("id, type, title, body, created_at")
    .eq("user_id", auth.user.id)
    .limit(200);

  return new NextResponse(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        user: userRow,
        student,
        notifications,
      },
      null,
      2
    ),
    {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="qari-online-data-export.json"',
      },
    }
  );
}

export async function DELETE() {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;

  const admin = getSupabaseAdmin();
  await admin
    .from("users")
    .update({
      status: "DELETED",
      email: `deleted-${auth.user.id}@deleted.qarionline.local`,
      full_name: "Deleted User",
      updated_at: new Date().toISOString(),
    })
    .eq("id", auth.user.id);

  await admin
    .from("sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", auth.user.id);

  await recordAuditLog({
    actorUserId: auth.user.id,
    action: "ACCOUNT_SELF_DELETED",
    targetTable: "users",
    targetId: auth.user.id,
  });

  const res = NextResponse.json({ ok: true });
  clearAuthCookies(res);
  return res;
}
